import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import session from 'express-session';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { generateFullDprInNode, validateAdvisorRequest } from './server/dprPipeline.ts';

declare module 'express-session' {
  interface SessionData {
    oauthState?: string;
    userId?: string;
  }
}

dotenv.config();

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const genAI = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const SUPPORT_INQUIRY_EMAIL = 'aparajithag123@gmail.com';

const FIREBASE_APPLET_CONFIG_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'firebase-applet-config.json'
);
let firebaseProjectId = 'athletic-dreamer-5q7xb';
try {
  if (fs.existsSync(FIREBASE_APPLET_CONFIG_PATH)) {
    const rawCfg = JSON.parse(fs.readFileSync(FIREBASE_APPLET_CONFIG_PATH, 'utf8')) as {
      projectId?: string;
    };
    if (rawCfg.projectId) {
      firebaseProjectId = rawCfg.projectId.trim();
    }
  }
} catch {
  // Use default project ID fallback
}

let cachedFirebaseCerts: Record<string, string> = {};
let cachedFirebaseCertsExp = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedFirebaseCertsExp > Date.now() && Object.keys(cachedFirebaseCerts).length > 0) {
    return cachedFirebaseCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(8000) }
  );
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public keys (HTTP ${resp.status}).`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 3600) : 1800;
  cachedFirebaseCerts = certs;
  cachedFirebaseCertsExp = Date.now() + maxAgeSec * 1000;
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  name: string;
} | null> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== firebaseProjectId ||
    payload.iss !== `https://securetoken.google.com/${firebaseProjectId}` ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    !payload.email ||
    payload.email_verified === false
  ) {
    return null;
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const signatureValid = crypto
    .createVerify('RSA-SHA256')
    .update(`${headerB64}.${payloadB64}`)
    .verify(certPem, Buffer.from(sigB64, 'base64url'));

  if (!signatureValid) return null;

  const cleanEmail = payload.email.trim().toLowerCase();
  return {
    uid: payload.sub,
    email: cleanEmail,
    name: (payload.name || cleanEmail.split('@')[0] || 'Gram One Operator').trim(),
  };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE_NAME = 'graminartha_sid';
const OAUTH_STATE_COOKIE_NAME = 'graminartha_oauth_state';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const OAUTH_STATE_TTL_MS = 1000 * 60 * 10; // 10 minutes
const OAUTH_TICKET_TTL_MS = 1000 * 60 * 2; // 2 minutes

function resolveSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured) return configured;

  // Derive a stable per-deployment secret from configured environment secrets or a persisted tmp key
  const entropyParts = [
    process.env.GEMINI_API_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GROQ_API_KEY,
    firebaseProjectId,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean);

  if (entropyParts.length >= 2) {
    return crypto
      .createHmac('sha256', 'graminartha-session-key-v1')
      .update(entropyParts.join('|'))
      .digest('hex');
  }

  const tmpSecretPath = path.join(os.tmpdir(), '.graminartha_session_secret');
  try {
    if (fs.existsSync(tmpSecretPath)) {
      const saved = fs.readFileSync(tmpSecretPath, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(tmpSecretPath, generated, { mode: 0o600 });
    return generated;
  } catch {
    return process.env.NODE_ENV === 'production'
      ? crypto
          .createHmac('sha256', 'graminartha-ephemeral-v1')
          .update(`${firebaseProjectId}|${__dirname}`)
          .digest('hex')
      : 'graminartha-dev-session-secret';
  }
}

const SESSION_SECRET = resolveSessionSecret();

function normalizeSupabaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.replace(/\/+$/, '');
  }
  return `https://${trimmed}.supabase.co`;
}

const supabaseUrl = normalizeSupabaseUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
);
const supabasePublishableKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ''
).trim();
const supabaseSecretKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();

const rawGoogleClientIds = [
  (process.env.GOOGLE_CLIENT_ID || '').trim(),
  (process.env.CLIENT_ID || '').trim(),
].filter(Boolean);
const googleClientId =
  rawGoogleClientIds.find((id) => id.includes('.apps.googleusercontent.com')) ||
  rawGoogleClientIds[0] ||
  '';

const rawGoogleClientSecrets = [
  (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  (process.env.CLIENT_SECRET || '').trim(),
].filter(Boolean);
const googleClientSecret = rawGoogleClientSecrets[0] || '';

const supabaseAdmin: SupabaseClient | null =
  supabaseUrl && supabaseSecretKey
    ? createClient(supabaseUrl, supabaseSecretKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

const supabasePublic: SupabaseClient | null =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

export interface ServerSessionPayload {
  userId: string;
  role: 'guest' | 'csc_operator';
  authMethod: 'guest' | 'google' | 'email';
  identifier: string;
  operatorName?: string;
  operatorEmail?: string;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  exp: number;
}

export interface LoginRecord {
  id: string;
  user_id: string;
  auth_method: 'guest' | 'google' | 'email';
  identifier: string;
  role: 'guest' | 'csc_operator';
  user_agent: string;
  logged_in_at: string;
  persisted_to_supabase: boolean;
}

interface SupabaseAuthSettingsSummary {
  google: boolean;
  email: boolean;
  anonymous: boolean;
}

interface DirectGoogleTicketPayload {
  userId: string;
  email: string;
  fullName: string;
  expiresAt: number;
}

// In-memory fallback mirror when login_records table is unavailable
const memoryLoginRecords: LoginRecord[] = [];
// Short-lived one-time tickets for completing direct Google OAuth inside iframe cookie partition
const pendingGoogleTickets = new Map<string, DirectGoogleTicketPayload>();
// Short-lived single-use OAuth state nonces for cross-origin iframe -> popup CSRF verification
const pendingOAuthNonces = new Map<string, number>();

interface AuditSealInput {
  district: string;
  business_type: string;
  total_budget: number;
  subsidy_amount: number;
  net_loan: number;
  dscr: number;
  scheme_name: string;
  audit_status?: string;
  base_verify_url?: string;
}

interface AuditSealRecord {
  audit_id: string;
  sha256_fingerprint: string;
  timestamp: string;
  timestamp_utc?: string;
  canonical_payload?: string;
  district: string;
  business_type: string;
  total_budget: number;
  subsidy_amount: number;
  net_loan_required: number;
  dscr: number;
  matched_scheme: string;
  audit_status: string;
  verify_url: string;
  qr_image_data_uri: string;
}

interface UserConsentRecord {
  user_id: string;
  identifier: string;
  auth_method: 'guest' | 'google' | 'email';
  role: 'guest' | 'csc_operator';
  accepted: boolean;
  accepted_at: string;
}

interface ReportHistoryRecord {
  id: string;
  sequence_number: number;
  user_id: string;
  user_identifier: string;
  auth_method: 'guest' | 'google' | 'email';
  role: 'guest' | 'csc_operator';
  audit_id: string;
  business_type: string;
  user_query: string;
  district: string;
  scheme_name: string;
  total_cost: string;
  subsidy_amount: string;
  bank_loan: string;
  dscr: string | null;
  pdf_url: string;
  pdf_download_count: number;
  previous_audit_id: string | null;
  created_at: string;
  full_report?: Record<string, unknown>;
}

const GENERATED_PDFS_DIR = path.resolve(__dirname, 'backend', 'generated_pdfs');
const TMP_PDFS_DIR = path.join(os.tmpdir(), 'graminartha_pdfs');
const VERIFIED_SEALS_JSON_PATH = path.join(GENERATED_PDFS_DIR, 'verified_seals.json');
const TMP_VERIFIED_SEALS_JSON_PATH = path.join(TMP_PDFS_DIR, 'verified_seals.json');
const USER_CONSENTS_JSON_PATH = path.join(GENERATED_PDFS_DIR, 'user_consents.json');
const TMP_USER_CONSENTS_JSON_PATH = path.join(TMP_PDFS_DIR, 'user_consents.json');
const REPORT_HISTORY_JSON_PATH = path.join(GENERATED_PDFS_DIR, 'report_history.json');
const TMP_REPORT_HISTORY_JSON_PATH = path.join(TMP_PDFS_DIR, 'report_history.json');
const VERIFIED_REPORTS_STORE = new Map<string, AuditSealRecord>();
const USER_CONSENTS_STORE = new Map<string, UserConsentRecord>();
const REPORT_HISTORY_LIST: ReportHistoryRecord[] = [];

function writeJsonWithFallback(primaryPath: string, fallbackPath: string, payload: unknown): void {
  const serialized = JSON.stringify(payload, null, 2);
  for (const target of [primaryPath, fallbackPath]) {
    try {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, serialized, 'utf8');
      return;
    } catch {
      // Try next writable directory
    }
  }
}

function loadUserConsentsFromDisk(): void {
  for (const target of [USER_CONSENTS_JSON_PATH, TMP_USER_CONSENTS_JSON_PATH]) {
    if (!fs.existsSync(target)) continue;
    try {
      const raw = fs.readFileSync(target, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, UserConsentRecord>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      for (const [uid, rec] of Object.entries(parsed)) {
        if (rec && typeof rec === 'object' && rec.accepted) {
          USER_CONSENTS_STORE.set(uid, rec);
        }
      }
    } catch (err) {
      console.warn('[UserConsents load warning]:', err instanceof Error ? err.message : err);
    }
  }
}

function saveUserConsentsToDisk(): void {
  const obj: Record<string, UserConsentRecord> = {};
  for (const [k, v] of USER_CONSENTS_STORE.entries()) {
    obj[k] = v;
  }
  writeJsonWithFallback(USER_CONSENTS_JSON_PATH, TMP_USER_CONSENTS_JSON_PATH, obj);
}

function loadReportHistoryFromDisk(): void {
  const seenAuditIds = new Set<string>();
  for (const target of [REPORT_HISTORY_JSON_PATH, TMP_REPORT_HISTORY_JSON_PATH]) {
    if (!fs.existsSync(target)) continue;
    try {
      const raw = fs.readFileSync(target, 'utf8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof item.audit_id === 'string' &&
          !seenAuditIds.has(item.audit_id)
        ) {
          seenAuditIds.add(item.audit_id);
          REPORT_HISTORY_LIST.push(item as ReportHistoryRecord);
        }
      }
    } catch (err) {
      console.warn('[ReportHistory load warning]:', err instanceof Error ? err.message : err);
    }
  }
}

function saveReportHistoryToDisk(): void {
  // Keep full_report payloads on the latest 150 records so disk JSON stays fast and compact
  const fullPayloadThreshold = Math.max(0, REPORT_HISTORY_LIST.length - 150);
  const compactList = REPORT_HISTORY_LIST.map((item, idx) => {
    if (idx < fullPayloadThreshold && item.full_report) {
      const { full_report: _trimmed, ...metaOnly } = item;
      return metaOnly;
    }
    return item;
  });
  writeJsonWithFallback(REPORT_HISTORY_JSON_PATH, TMP_REPORT_HISTORY_JSON_PATH, compactList);
}

loadUserConsentsFromDisk();
loadReportHistoryFromDisk();

function hasAcceptedTerms(session: ServerSessionPayload | null): boolean {
  if (!session) return false;
  if (session.termsAccepted) return true;
  return Boolean(USER_CONSENTS_STORE.get(session.userId)?.accepted);
}

function recordUserConsent(session: ServerSessionPayload, acceptedAt?: string): UserConsentRecord {
  const rec: UserConsentRecord = {
    user_id: session.userId,
    identifier: session.identifier,
    auth_method: session.authMethod,
    role: session.role,
    accepted: true,
    accepted_at: acceptedAt || new Date().toISOString(),
  };
  USER_CONSENTS_STORE.set(session.userId, rec);
  saveUserConsentsToDisk();
  return rec;
}

function maskIdentifier(
  identifier: string,
  authMethod: 'guest' | 'google' | 'email',
  userId: string,
  revealFull: boolean
): string {
  if (revealFull) {
    return authMethod === 'guest' ? `Guest (${userId.slice(-6)})` : identifier;
  }
  if (authMethod === 'guest') {
    return `Rural Entrepreneur (Guest #${userId.slice(-4)})`;
  }
  const atIdx = identifier.indexOf('@');
  if (atIdx > 1) {
    const local = identifier.slice(0, atIdx);
    const domain = identifier.slice(atIdx);
    return `${local.slice(0, 2)}***${domain}`;
  }
  return `${identifier.slice(0, 2)}***`;
}

async function recordGeneratedReport(
  session: ServerSessionPayload,
  userQuery: string,
  payload: Record<string, unknown>
): Promise<ReportHistoryRecord | null> {
  const seal = payload.audit_seal as Record<string, unknown> | undefined;
  const scheme = payload.scheme_match as Record<string, unknown> | undefined;
  const fin = payload.financial_analysis as Record<string, unknown> | undefined;
  const cashflow = fin?.cashflow as Record<string, unknown> | undefined;
  const cost = cashflow?.cost as Record<string, unknown> | undefined;
  const dscrObj = fin?.dscr as Record<string, unknown> | undefined;
  const profile = payload.extracted_profile as Record<string, unknown> | undefined;

  const auditId = typeof seal?.audit_id === 'string' ? seal.audit_id.trim().toUpperCase() : '';
  if (!auditId) return null;

  const userReports = REPORT_HISTORY_LIST.filter((r) => r.user_id === session.userId);
  const sequenceNumber = userReports.length + 1;
  const previousAuditId =
    userReports.length > 0 ? userReports[userReports.length - 1].audit_id : null;

  const record: ReportHistoryRecord = {
    id: crypto.randomUUID(),
    sequence_number: sequenceNumber,
    user_id: session.userId,
    user_identifier: session.identifier,
    auth_method: session.authMethod,
    role: session.role,
    audit_id: auditId,
    business_type: String(profile?.business_type || seal?.business_type || 'Rural Micro-Enterprise'),
    user_query: userQuery.slice(0, 200),
    district: String(profile?.district || seal?.district || 'Davangere'),
    scheme_name: String(scheme?.scheme_name || seal?.scheme_name || 'PM Mudra Yojana'),
    total_cost: String(cost?.total_cost || seal?.total_cost || '0.00'),
    subsidy_amount: String(cost?.subsidy_amount || seal?.subsidy_amount || '0.00'),
    bank_loan: String(cost?.bank_loan || seal?.bank_loan || '0.00'),
    dscr: dscrObj?.dscr !== undefined && dscrObj?.dscr !== null ? String(dscrObj.dscr) : null,
    pdf_url: String(payload.pdf_url || `/static/DPR_${auditId}.pdf`),
    pdf_download_count: 0,
    previous_audit_id: previousAuditId,
    created_at: new Date().toISOString(),
    full_report: payload,
  };

  if (REPORT_HISTORY_LIST.length >= 2000) {
    REPORT_HISTORY_LIST.shift();
  }
  REPORT_HISTORY_LIST.push(record);
  saveReportHistoryToDisk();

  if (supabaseAdmin) {
    try {
      const insertPromise = Promise.resolve(
        supabaseAdmin.from('report_history').insert({
          id: record.id,
          sequence_number: record.sequence_number,
          user_id: record.user_id,
          user_identifier: record.user_identifier,
          auth_method: record.auth_method,
          audit_id: record.audit_id,
          business_type: record.business_type,
          district: record.district,
          scheme_name: record.scheme_name,
          total_cost: record.total_cost,
          subsidy_amount: record.subsidy_amount,
          bank_loan: record.bank_loan,
          dscr: record.dscr,
          pdf_url: record.pdf_url,
          previous_audit_id: record.previous_audit_id,
          created_at: record.created_at,
        })
      ).catch(() => undefined);
      await Promise.race([
        insertPromise,
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    } catch {
      // Optional Supabase table may not exist; disk JSON remains authoritative fallback
    }
  }

  return record;
}

function normalizeAuditSealRecord(raw: Record<string, unknown>): AuditSealRecord | null {
  const auditId = typeof raw.audit_id === 'string' ? raw.audit_id.trim().toUpperCase() : '';
  const sha = typeof raw.sha256_fingerprint === 'string' ? raw.sha256_fingerprint.trim() : '';
  if (!auditId || !sha) return null;

  const timestampUtc =
    typeof raw.timestamp_utc === 'string' ? raw.timestamp_utc.trim() : undefined;
  const timestamp =
    typeof raw.timestamp === 'string' && raw.timestamp.trim()
      ? raw.timestamp.trim()
      : timestampUtc || formatUtcTimestamp();

  const totalBudget = Number(raw.total_budget ?? raw.total_cost ?? 0);
  const subsidyAmount = Number(raw.subsidy_amount ?? 0);
  const netLoan = Number(raw.net_loan_required ?? raw.bank_loan ?? 0);
  const dscrVal = Number(raw.dscr ?? 0);
  const matchedScheme = String(raw.matched_scheme ?? raw.scheme_name ?? 'PM Mudra Yojana').trim();

  return {
    audit_id: auditId,
    sha256_fingerprint: sha,
    timestamp,
    timestamp_utc: timestampUtc,
    canonical_payload:
      typeof raw.canonical_payload === 'string' ? raw.canonical_payload : undefined,
    district: String(raw.district ?? 'Davangere').trim(),
    business_type: String(raw.business_type ?? 'Rural Micro-Enterprise').trim(),
    total_budget: Number.isFinite(totalBudget) ? totalBudget : 0,
    subsidy_amount: Number.isFinite(subsidyAmount) ? subsidyAmount : 0,
    net_loan_required: Number.isFinite(netLoan) ? netLoan : 0,
    dscr: Number.isFinite(dscrVal) ? dscrVal : 0,
    matched_scheme: matchedScheme,
    audit_status: String(raw.audit_status ?? '3/3 PASS').trim(),
    verify_url: String(raw.verify_url ?? `/api/v1/verify/${auditId}`).trim(),
    qr_image_data_uri: String(raw.qr_image_data_uri ?? '').trim(),
  };
}

function loadVerifiedSealsFromDisk(): void {
  for (const sealsPath of [VERIFIED_SEALS_JSON_PATH, TMP_VERIFIED_SEALS_JSON_PATH]) {
    if (!fs.existsSync(sealsPath)) continue;
    try {
      const raw = fs.readFileSync(sealsPath, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object' && !Array.isArray(val)) {
          const normalized = normalizeAuditSealRecord(val as Record<string, unknown>);
          if (normalized) {
            VERIFIED_REPORTS_STORE.set(key.trim().toUpperCase(), normalized);
          }
        }
      }
    } catch (err) {
      console.warn('[VerifiedSeals load warning]:', err instanceof Error ? err.message : err);
    }
  }
}

loadVerifiedSealsFromDisk();

function getVerifiedSealRecord(auditId: string): AuditSealRecord | undefined {
  const key = auditId.trim().toUpperCase();
  const cached = VERIFIED_REPORTS_STORE.get(key);
  if (cached) return cached;
  loadVerifiedSealsFromDisk();
  return VERIFIED_REPORTS_STORE.get(key);
}

function formatUtcTimestamp(date: Date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

function buildCanonicalPayload(params: {
  district: string;
  business_type: string;
  total_budget: number;
  subsidy_amount: number;
  net_loan: number;
  dscr: number;
  scheme_name: string;
  timestamp: string;
}): string {
  return [
    params.district.trim(),
    params.business_type.trim(),
    Number(params.total_budget).toFixed(2),
    Number(params.subsidy_amount).toFixed(2),
    Number(params.net_loan).toFixed(2),
    Number(params.dscr).toFixed(2),
    params.scheme_name.trim(),
    params.timestamp,
  ].join('|');
}

function computeSha256(canonicalPayload: string): string {
  return crypto.createHash('sha256').update(canonicalPayload, 'utf8').digest('hex');
}

async function createAuditSeal(input: AuditSealInput): Promise<AuditSealRecord> {
  const timestamp = formatUtcTimestamp();
  const district = input.district.trim() || 'Davangere';
  const businessType = input.business_type.trim() || 'Rural Micro-Enterprise';
  const totalBudget = Number(input.total_budget) || 0;
  const subsidyAmount = Number(input.subsidy_amount) || 0;
  const netLoan = Number(input.net_loan) || 0;
  const dscr = Number(input.dscr) || 0;
  const schemeName = input.scheme_name.trim() || 'PM Mudra Yojana';
  const auditStatus = (input.audit_status || '3/3 BANKING CONSENSUS PASS').trim();
  const baseVerifyUrl = (input.base_verify_url || 'http://localhost:3000/api/v1/verify').replace(/\/+$/, '');

  const canonicalPayload = buildCanonicalPayload({
    district,
    business_type: businessType,
    total_budget: totalBudget,
    subsidy_amount: subsidyAmount,
    net_loan: netLoan,
    dscr,
    scheme_name: schemeName,
    timestamp,
  });

  const fullSha256 = computeSha256(canonicalPayload);
  const shortId = `GA-26091-${fullSha256.slice(0, 8).toUpperCase()}`;
  const verifyUrl = `${baseVerifyUrl}/${shortId}`;

  const qrImageDataUri = await QRCode.toDataURL(verifyUrl, {
    width: 180,
    margin: 2,
    color: {
      dark: '#4d6839',
      light: '#ffffff',
    },
  });

  const record: AuditSealRecord = {
    audit_id: shortId,
    sha256_fingerprint: fullSha256,
    timestamp,
    district,
    business_type: businessType,
    total_budget: totalBudget,
    subsidy_amount: subsidyAmount,
    net_loan_required: netLoan,
    dscr,
    matched_scheme: schemeName,
    audit_status: auditStatus,
    verify_url: verifyUrl,
    qr_image_data_uri: qrImageDataUri,
  };

  if (VERIFIED_REPORTS_STORE.size >= 1000) {
    const oldestKey = VERIFIED_REPORTS_STORE.keys().next().value;
    if (oldestKey) VERIFIED_REPORTS_STORE.delete(oldestKey);
  }
  VERIFIED_REPORTS_STORE.set(shortId, record);

  return record;
}

function verifyRecordIntegrity(
  auditId: string,
  candidateFigures: {
    district: string;
    business_type: string;
    total_budget: number;
    subsidy_amount: number;
    net_loan: number;
    dscr: number;
    scheme_name: string;
  }
): {
  found: boolean;
  authentic: boolean;
  expectedHash?: string;
  recomputedHash?: string;
  record?: AuditSealRecord;
} {
  const record = getVerifiedSealRecord(auditId);
  if (!record) {
    return { found: false, authentic: false };
  }

  const expressCanonical = buildCanonicalPayload({
    district: candidateFigures.district,
    business_type: candidateFigures.business_type,
    total_budget: candidateFigures.total_budget,
    subsidy_amount: candidateFigures.subsidy_amount,
    net_loan: candidateFigures.net_loan,
    dscr: candidateFigures.dscr,
    scheme_name: candidateFigures.scheme_name,
    timestamp: record.timestamp,
  });
  const expressHash = computeSha256(expressCanonical);

  const pythonCanonical = [
    candidateFigures.district.trim(),
    candidateFigures.business_type.trim(),
    Number(candidateFigures.total_budget).toFixed(2),
    Number(candidateFigures.subsidy_amount).toFixed(2),
    Number(candidateFigures.net_loan).toFixed(2),
    Number(candidateFigures.dscr).toFixed(2),
    candidateFigures.scheme_name.trim(),
    record.audit_status.trim(),
    record.timestamp_utc || record.timestamp,
  ].join('|');
  const pythonHash = computeSha256(pythonCanonical);

  const isAuthentic =
    expressHash === record.sha256_fingerprint || pythonHash === record.sha256_fingerprint;

  return {
    found: true,
    authentic: isAuthentic,
    expectedHash: record.sha256_fingerprint,
    recomputedHash: record.timestamp_utc ? pythonHash : expressHash,
    record,
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function signData(rawJson: unknown): string {
  const encoded = Buffer.from(JSON.stringify(rawJson), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedData<T extends { exp?: number }>(token: string): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (!parsed || (typeof parsed.exp === 'number' && Date.now() > parsed.exp)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function signSessionToken(payload: ServerSessionPayload): string {
  return signData(payload);
}

function verifySessionToken(token: string): ServerSessionPayload | null {
  const parsed = verifySignedData<ServerSessionPayload>(token);
  if (!parsed || typeof parsed.exp !== 'number') return null;
  return parsed;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(_req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    secure: true,
    sameSite: 'none',
    httpOnly: true,
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

function clearSessionCookie(_req: Request, res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    secure: true,
    sameSite: 'none',
    httpOnly: true,
    path: '/',
  });
}

function verifyMutationOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  const hasCustomHeader = req.headers['x-requested-with'] === 'GraminArthaApp';

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // Fall through to custom header check
    }
  }

  if (hasCustomHeader || !origin) {
    next();
    return;
  }

  res.status(403).json({ error: 'Forbidden origin' });
}

function isAllowedCallbackUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    if (
      parsed.hostname !== 'localhost' &&
      parsed.hostname !== '127.0.0.1' &&
      !parsed.hostname.endsWith('.run.app')
    ) {
      return false;
    }
    return parsed.pathname === '/auth/callback' || parsed.pathname === '/auth/callback/';
  } catch {
    return false;
  }
}

function hasValidDirectGoogleCredentials(): { valid: boolean; reason?: string } {
  if (!googleClientId && !googleClientSecret) {
    return { valid: false };
  }
  if (!googleClientId || !googleClientSecret) {
    return {
      valid: false,
      reason:
        'Both CLIENT_ID (GOOGLE_CLIENT_ID) and CLIENT_SECRET (GOOGLE_CLIENT_SECRET) must be set in AI Studio Settings -> Secrets.',
    };
  }
  if (googleClientId.startsWith('GOCSPX-') || !googleClientId.includes('.apps.googleusercontent.com')) {
    return {
      valid: false,
      reason:
        'CLIENT_ID in Settings -> Secrets currently holds a Client Secret (GOCSPX-...) instead of a Google Client ID ending in .apps.googleusercontent.com.',
    };
  }
  if (googleClientSecret.indexOf('GOCSPX-', 7) !== -1) {
    return {
      valid: false,
      reason:
        'CLIENT_SECRET in Settings -> Secrets appears to be pasted twice (contains GOCSPX- twice). Keep only a single Client Secret value.',
    };
  }
  return { valid: true };
}

async function resolveOrCreateEmailUser(email: string, fullName: string): Promise<string> {
  const fallbackId = `google_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 24)}`;
  if (!supabaseAdmin) return fallbackId;

  try {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name: fullName, provider: 'google', role: 'csc_operator' },
    });
    if (data?.user?.id) {
      return data.user.id;
    }
    if (error) {
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const existing = listData?.users?.find(
        (u) => (u.email || '').toLowerCase() === email.toLowerCase()
      );
      if (existing?.id) {
        return existing.id;
      }
    }
  } catch (err) {
    console.error('[Supabase resolveOrCreateEmailUser error]:', err);
  }
  return fallbackId;
}

async function getSupabaseAuthSettings(): Promise<SupabaseAuthSettingsSummary> {
  const defaults: SupabaseAuthSettingsSummary = {
    google: false,
    email: false,
    anonymous: false,
  };
  if (!supabaseUrl || !supabasePublishableKey) return defaults;

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabasePublishableKey },
    });
    if (!response.ok) return defaults;
    const data = (await response.json()) as {
      external?: Record<string, boolean>;
    };
    return {
      google: Boolean(data?.external?.google),
      email: Boolean(data?.external?.email),
      anonymous: Boolean(data?.external?.anonymous_users),
    };
  } catch {
    return defaults;
  }
}

async function trackLoginRecord(
  req: Request,
  session: ServerSessionPayload
): Promise<LoginRecord> {
  const userAgent = String(req.headers['user-agent'] || 'Unknown').slice(0, 180);
  const loggedInAt = new Date().toISOString();
  let persistedToSupabase = false;

  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from('login_records').insert({
        user_id: session.userId,
        auth_method: session.authMethod,
        identifier: session.identifier,
        role: session.role,
        user_agent: userAgent,
        logged_in_at: loggedInAt,
      });
      if (!error) {
        persistedToSupabase = true;
      } else {
        console.error('[Supabase login_records insert error]:', error.message);
      }
    } catch (err) {
      console.error('[Supabase login_records insert exception]:', err);
    }
  }

  const record: LoginRecord = {
    id: crypto.randomUUID(),
    user_id: session.userId,
    auth_method: session.authMethod,
    identifier: session.identifier,
    role: session.role,
    user_agent: userAgent,
    logged_in_at: loggedInAt,
    persisted_to_supabase: persistedToSupabase,
  };

  memoryLoginRecords.unshift(record);
  if (memoryLoginRecords.length > 100) {
    memoryLoginRecords.length = 100;
  }

  return record;
}

function sendCallbackHtml(
  res: Response,
  messagePayload: Record<string, unknown>,
  statusText: string
): void {
  const safeJson = JSON.stringify(messagePayload).replace(/</g, '\\u003c');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Completing Sign-In</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f3f7f4; color: #1e293b; }
      .box { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px 28px; max-width: 360px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.06); }
      p { margin: 8px 0 0; font-size: 14px; color: #475569; }
    </style>
  </head>
  <body>
    <div class="box">
      <strong>GraminArtha AI</strong>
      <p>${statusText}</p>
    </div>
    <script>
      (function () {
        var payload = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(payload, '*');
          setTimeout(function () { window.close(); }, 150);
        } else {
          setTimeout(function () { window.location.href = '/login'; }, 1200);
        }
      })();
    </script>
  </body>
</html>`);
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Baseline HTTP security headers (iframe-compatible for AI Studio preview, mic allowed for voice input)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'microphone=(self), geolocation=(), camera=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    if (req.secure || forwardedProto === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // In-memory sliding-window rate limiter to protect compute/API routes from bursts
  function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
    const buckets = new Map<string, { count: number; resetAt: number }>();
    return (req: Request, res: Response, next: NextFunction) => {
      const now = Date.now();
      if (buckets.size > 2000) {
        for (const [key, entry] of buckets.entries()) {
          if (entry.resetAt <= now) buckets.delete(key);
        }
      }
      const forwardedIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const clientKey = `${bucketName}:${forwardedIp || req.ip || 'unknown'}`;
      const existing = buckets.get(clientKey);
      if (!existing || existing.resetAt <= now) {
        buckets.set(clientKey, { count: 1, resetAt: now + windowMs });
        next();
        return;
      }
      existing.count += 1;
      if (existing.count > maxRequests) {
        const retrySecs = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retrySecs));
        res.status(429).json({
          error: 'Too many requests. Please wait a moment before trying again.',
        });
        return;
      }
      next();
    };
  }

  const dprRateLimit = createRateLimiter('dpr', 25, 60_000);
  const ttsRateLimit = createRateLimiter('tts', 45, 60_000);
  const authRateLimit = createRateLimiter('auth', 30, 60_000);
  const verifyRateLimit = createRateLimiter('verify', 40, 60_000);
  const contactRateLimit = createRateLimiter('contact', 10, 60_000);
  const chatRateLimit = createRateLimiter('chat', 30, 60_000);

  function resolveAppOrigin(req: Request): string {
    const hostHeader =
      (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
    const host = hostHeader.split(',')[0].trim();
    const envOrigin = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envOrigin) {
      try {
        const envHost = new URL(envOrigin).host;
        if (!host || host === envHost || host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
          return envOrigin;
        }
      } catch {
        return envOrigin;
      }
    }
    const protoHeader = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    let proto = protoHeader.split(',')[0].trim();
    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (
      reqOrigin.startsWith('https://') ||
      host.endsWith('.run.app') ||
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com')
    ) {
      proto = 'https';
    }
    return `${proto}://${host}`;
  }

  app.use(
    session({
      name: 'graminartha.sid',
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      proxy: true,
      cookie: {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
        maxAge: SESSION_TTL_MS,
      },
    })
  );
  app.use(express.json({ limit: '128kb' }));

  const configuredPythonUrl = (
    process.env.PYTHON_BACKEND_URL ||
    process.env.BACKEND_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  let pythonProbeUnavailableUntil = 0;

  async function resolveActivePythonBackend(): Promise<string | null> {
    if (!configuredPythonUrl && Date.now() < pythonProbeUnavailableUntil) {
      return null;
    }
    const candidate = configuredPythonUrl || 'http://127.0.0.1:8000';
    try {
      const probe = await fetch(`${candidate}/health`, {
        signal: AbortSignal.timeout(configuredPythonUrl ? 1200 : 300),
      });
      if (!probe.ok) {
        if (!configuredPythonUrl) pythonProbeUnavailableUntil = Date.now() + 60_000;
        return null;
      }
      const body = (await probe.json()) as { status?: string; service?: string };
      if (body?.status === 'ok' && body?.service === 'GraminArtha AI') {
        return candidate;
      }
    } catch {
      // FastAPI service not running locally; Node DPR pipeline handles request directly
    }
    if (!configuredPythonUrl) {
      pythonProbeUnavailableUntil = Date.now() + 60_000;
    }
    return null;
  }

  // CORS support for local frontend/backend splits and active request origin (never wildcard '*')
  app.use(['/api', '/static'], (req, res, next) => {
    const origin = req.headers.origin;
    const requestOrigin = resolveAppOrigin(req);
    const forwardedHost = ((req.headers['x-forwarded-host'] as string) || req.get('host') || '')
      .split(',')[0]
      .trim();
    const allowedOrigins = new Set([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:8080',
      'http://127.0.0.1:8080',
      requestOrigin,
      forwardedHost ? `https://${forwardedHost}` : '',
      forwardedHost ? `http://${forwardedHost}` : '',
      (process.env.APP_URL || '').replace(/\/+$/, ''),
    ]);
    if (origin && allowedOrigins.has(origin.replace(/\/+$/, ''))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Public health check & technical SEO endpoints (robots.txt + dynamic sitemap.xml)
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'GraminArtha AI',
      geminiConfigured: Boolean(geminiApiKey),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/robots.txt', (req, res) => {
    const base = resolveAppOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /auth/',
        'Disallow: /static/',
        'Disallow: /login',
        '',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = resolveAppOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const publicRoutes: Array<{ path: string; priority: string; freq: string }> = [
      { path: '/overview', priority: '1.0', freq: 'weekly' },
      { path: '/yojanas', priority: '0.9', freq: 'daily' },
      { path: '/advisor', priority: '0.9', freq: 'weekly' },
      { path: '/report/sample', priority: '0.8', freq: 'monthly' },
      { path: '/verify', priority: '0.7', freq: 'weekly' },
      { path: '/about', priority: '0.7', freq: 'monthly' },
      { path: '/contact', priority: '0.6', freq: 'monthly' },
      { path: '/privacy', priority: '0.5', freq: 'yearly' },
      { path: '/terms', priority: '0.5', freq: 'yearly' },
    ];
    const urlEntries = publicRoutes
      .map(
        (r) =>
          `  <url>\n    <loc>${escapeHtml(`${base}${r.path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.freq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
      )
      .join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>`
    );
  });

  app.use('/api/auth', authRateLimit);

  // Serve generated bank DPR PDFs from /backend/generated_pdfs with strict path confinement
  app.get('/static/:filename', async (req, res) => {
    const rawName = String(req.params.filename || '').trim();
    if (!/^[A-Za-z0-9._-]+\.pdf$/i.test(rawName)) {
      res.status(400).json({ detail: 'Invalid PDF filename.' });
      return;
    }

    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (session && !hasAcceptedTerms(session)) {
      res.status(403).json({
        detail: 'Please agree to Terms & Conditions and Privacy Policy before downloading PDFs.',
      });
      return;
    }

    const safePath = path.resolve(GENERATED_PDFS_DIR, rawName);
    const safeTmpPath = path.resolve(TMP_PDFS_DIR, rawName);
    if (
      !safePath.startsWith(`${GENERATED_PDFS_DIR}${path.sep}`) ||
      !safeTmpPath.startsWith(`${TMP_PDFS_DIR}${path.sep}`)
    ) {
      res.status(403).json({ detail: 'Access denied.' });
      return;
    }

    const markPdfDownloaded = () => {
      const match = rawName.match(/^DPR_(GA-[A-Za-z0-9-]+)\.pdf$/i);
      if (!match) return;
      const auditId = match[1].toUpperCase();
      const target =
        (session
          ? REPORT_HISTORY_LIST.find(
              (r) => r.audit_id === auditId && r.user_id === session.userId
            )
          : undefined) || REPORT_HISTORY_LIST.find((r) => r.audit_id === auditId);
      if (target) {
        target.pdf_download_count += 1;
        saveReportHistoryToDisk();
      }
    };

    const existingPdfPath = fs.existsSync(safePath)
      ? safePath
      : fs.existsSync(safeTmpPath)
        ? safeTmpPath
        : null;
    if (existingPdfPath) {
      markPdfDownloaded();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
      res.sendFile(existingPdfPath);
      return;
    }

    const pythonUrl = await resolveActivePythonBackend();
    if (pythonUrl) {
      try {
        const upstream = await fetch(`${pythonUrl}/static/${encodeURIComponent(rawName)}`, {
          signal: AbortSignal.timeout(10000),
        });
        if (upstream.ok) {
          markPdfDownloaded();
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
          res.send(buf);
          return;
        }
      } catch {
        // Fall through to 404
      }
    }

    res.status(404).json({ detail: 'Compiled DPR PDF not found.' });
  });

  // Primary Full-Stack DPR Generation Endpoint (strict 8-field contract, Zero PII)
  app.post('/api/v1/generate-dpr', dprRateLimit, async (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (session && !hasAcceptedTerms(session)) {
      res.status(403).json({
        detail:
          'Please agree to the Terms & Conditions and Privacy Policy before generating your report or PDF.',
      });
      return;
    }

    const validation = validateAdvisorRequest(req.body);
    if (!validation.ok) {
      res.status(422).json({ detail: validation.errors });
      return;
    }

    const appOrigin = resolveAppOrigin(req);

    const attachHistoryMeta = async (payload: Record<string, unknown>) => {
      if (!session) return payload;
      try {
        const recorded = await recordGeneratedReport(session, validation.data.user_query, payload);
        if (!recorded) return payload;
        return {
          ...payload,
          history_meta: {
            sequence_number: recorded.sequence_number,
            previous_audit_id: recorded.previous_audit_id,
            created_at: recorded.created_at,
          },
        };
      } catch (histErr) {
        console.warn('[History attach warning]:', histErr instanceof Error ? histErr.message : histErr);
        return payload;
      }
    };

    const pythonUrl = await resolveActivePythonBackend();
    if (pythonUrl) {
      try {
        const upstream = await fetch(`${pythonUrl}/api/v1/generate-dpr`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validation.data),
          signal: AbortSignal.timeout(35000),
        });
        const text = await upstream.text();
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsed = null;
        }
        if (upstream.ok && parsed) {
          if (parsed.audit_seal && typeof parsed.audit_seal === 'object') {
            const normalized = normalizeAuditSealRecord(
              parsed.audit_seal as Record<string, unknown>
            );
            if (normalized) {
              VERIFIED_REPORTS_STORE.set(normalized.audit_id, normalized);
            }
          }
          const enriched = await attachHistoryMeta(parsed);
          res.status(200).json(enriched);
          return;
        }
        if (upstream.status === 422 && parsed) {
          res.status(422).json(parsed);
          return;
        }
      } catch (err) {
        console.warn('[FastAPI proxy fallback]:', err instanceof Error ? err.message : err);
      }
    }

    try {
      const responsePayload = await generateFullDprInNode({
        rootDir: __dirname,
        reqData: validation.data,
        appOrigin,
        onSealCreated: (sealRecord) => {
          const normalized = normalizeAuditSealRecord(sealRecord);
          if (normalized) {
            VERIFIED_REPORTS_STORE.set(normalized.audit_id, normalized);
          }
        },
      });
      const enriched = await attachHistoryMeta(responsePayload as unknown as Record<string, unknown>);
      res.status(200).json(enriched);
    } catch (err) {
      console.error('[generate-dpr error]:', err);
      res.status(500).json({
        detail: 'Unable to compile Detailed Project Report right now. Please try again.',
      });
    }
  });

  // OAuth popup callback handler (supports both Direct Google OAuth ?code=&state= and Supabase #access_token=)
  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const oauthErr =
      typeof req.query.error_description === 'string'
        ? req.query.error_description
        : typeof req.query.error === 'string'
          ? req.query.error
          : '';

    if (oauthErr) {
      sendCallbackHtml(
        res,
        { type: 'SUPABASE_OAUTH_ERROR', error: oauthErr },
        'Google sign-in could not be completed.'
      );
      return;
    }

    // Handle Direct Google OAuth authorization code when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are active
    if (code && state) {
      res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
        path: '/',
      });
      if (req.session) {
        delete req.session.oauthState;
      }

      const parsedState = verifySignedData<{ nonce: string; redirectUri: string; exp: number }>(state);
      const directCreds = hasValidDirectGoogleCredentials();

      let nonceValid = false;
      if (parsedState?.nonce) {
        const exp = pendingOAuthNonces.get(parsedState.nonce);
        if (typeof exp === 'number') {
          pendingOAuthNonces.delete(parsedState.nonce);
          nonceValid = Date.now() <= exp;
        }
      }

      if (!parsedState || !nonceValid || !directCreds.valid) {
        sendCallbackHtml(
          res,
          {
            type: 'SUPABASE_OAUTH_ERROR',
            error: directCreds.reason || 'Invalid or expired Google OAuth state.',
          },
          'Sign-in session expired. Please try again.'
        );
        return;
      }

      try {
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: googleClientId,
            client_secret: googleClientSecret,
            redirect_uri: parsedState.redirectUri,
            grant_type: 'authorization_code',
          }).toString(),
        });

        const tokenData = (await tokenRes.json()) as {
          access_token?: string;
          error?: string;
          error_description?: string;
        };

        if (!tokenRes.ok || !tokenData.access_token) {
          sendCallbackHtml(
            res,
            {
              type: 'SUPABASE_OAUTH_ERROR',
              error: tokenData.error_description || tokenData.error || 'Google token exchange failed.',
            },
            'Could not verify Google sign-in.'
          );
          return;
        }

        const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const profile = (await userInfoRes.json()) as {
          email?: string;
          email_verified?: boolean;
          name?: string;
        };

        if (!userInfoRes.ok || !profile.email || profile.email_verified === false) {
          sendCallbackHtml(
            res,
            {
              type: 'SUPABASE_OAUTH_ERROR',
              error: 'A verified Gmail / Google email is required to sign in.',
            },
            'Verified email required.'
          );
          return;
        }

        const email = profile.email.toLowerCase();
        const fullName = profile.name || email.split('@')[0];
        const userId = await resolveOrCreateEmailUser(email, fullName);

        const ticket = crypto.randomBytes(24).toString('base64url');
        pendingGoogleTickets.set(ticket, {
          userId,
          email,
          fullName,
          expiresAt: Date.now() + OAUTH_TICKET_TTL_MS,
        });

        sendCallbackHtml(
          res,
          { type: 'SUPABASE_OAUTH_SUCCESS', ticket },
          'Sign-in complete! Returning to GraminArtha AI...'
        );
        return;
      } catch {
        sendCallbackHtml(
          res,
          { type: 'SUPABASE_OAUTH_ERROR', error: 'Unexpected error communicating with Google.' },
          'Could not complete Google sign-in.'
        );
        return;
      }
    }

    // Fallback for Supabase OAuth fragment tokens (#access_token=...)
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Completing Sign-In</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f3f7f4; color: #1e293b; }
      .box { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px 28px; max-width: 360px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.06); }
      p { margin: 8px 0 0; font-size: 14px; color: #475569; }
    </style>
  </head>
  <body>
    <div class="box">
      <strong>Completing Google Sign-In...</strong>
      <p id="status">Returning safely to GraminArtha AI.</p>
    </div>
    <script>
      (function () {
        var hashParams = new URLSearchParams(window.location.hash ? window.location.hash.slice(1) : '');
        var searchParams = new URLSearchParams(window.location.search || '');
        var accessToken = hashParams.get('access_token') || searchParams.get('access_token');
        var err = hashParams.get('error_description') || hashParams.get('error') || searchParams.get('error_description') || searchParams.get('error');

        if (window.opener) {
          if (err) {
            window.opener.postMessage({ type: 'SUPABASE_OAUTH_ERROR', error: err }, '*');
          } else if (accessToken) {
            window.opener.postMessage({ type: 'SUPABASE_OAUTH_SUCCESS', access_token: accessToken }, '*');
          } else {
            window.opener.postMessage({ type: 'SUPABASE_OAUTH_ERROR', error: 'No sign-in token returned from Google.' }, '*');
          }
          setTimeout(function () { window.close(); }, 150);
        } else {
          document.getElementById('status').textContent = err || 'Sign-in finished. You may close this tab and return to the app.';
          setTimeout(function () { window.location.href = '/login'; }, 1200);
        }
      })();
    </script>
  </body>
</html>`);
  });

  // Public client auth config & provider readiness (never returns secret keys)
  app.get('/api/auth/config', async (_req, res) => {
    const settings = await getSupabaseAuthSettings();
    const directCreds = hasValidDirectGoogleCredentials();
    const firebaseReady = Boolean(firebaseProjectId && fs.existsSync(FIREBASE_APPLET_CONFIG_PATH));
    res.json({
      supabaseConfigured: Boolean(supabaseUrl && supabasePublishableKey),
      supabaseUrl: supabaseUrl || null,
      supabasePublishableKey: supabasePublishableKey || null,
      firebaseConfigured: firebaseReady,
      googleEnabled: firebaseReady || directCreds.valid || settings.google,
      googleMode: firebaseReady
        ? 'firebase'
        : directCreds.valid
          ? 'direct'
          : settings.google
            ? 'supabase'
            : 'disabled',
      emailEnabled: settings.email,
    });
  });

  // Sanitized server health & integration diagnostics (booleans & public status only)
  app.get('/api/auth/health', async (_req, res) => {
    const settings = await getSupabaseAuthSettings();
    const directCreds = hasValidDirectGoogleCredentials();
    let tableReachable = false;
    let tableCount: number | null = null;
    let tableError: string | null = null;

    if (supabaseAdmin) {
      try {
        const { count, error } = await supabaseAdmin
          .from('login_records')
          .select('id', { count: 'exact', head: true });
        if (error) {
          tableError = error.message;
        } else {
          tableReachable = true;
          tableCount = count ?? 0;
        }
      } catch (err) {
        tableError = err instanceof Error ? err.message : 'Query failed';
      }
    } else {
      tableError = 'SUPABASE_SECRET_KEY is not configured.';
    }

    res.json({
      supabase: {
        urlConfigured: Boolean(supabaseUrl),
        publishableKeyConfigured: Boolean(supabasePublishableKey),
        secretKeyConfigured: Boolean(supabaseSecretKey),
      },
      database: {
        table: 'login_records',
        reachable: tableReachable,
        recordCount: tableCount,
        error: tableError,
      },
      directGoogleOAuth: directCreds,
      providers: settings,
    });
  });

  // Construct Google OAuth URL (supports Direct Google OAuth via Secrets OR Supabase Google Provider)
  app.get('/api/auth/google/url', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const requestedRedirect =
      typeof req.query.redirectTo === 'string' ? req.query.redirectTo.trim() : '';
    const appOrigin = (process.env.APP_URL || '').replace(/\/+$/, '');
    const callbackUrl = isAllowedCallbackUrl(requestedRedirect)
      ? requestedRedirect
      : `${appOrigin || `http://localhost:${PORT}`}/auth/callback`;

    const directCreds = hasValidDirectGoogleCredentials();
    if (directCreds.reason) {
      res.status(400).json({ code: 'invalid_google_credentials', error: directCreds.reason });
      return;
    }

    if (directCreds.valid) {
      const nonce = crypto.randomBytes(16).toString('hex');
      const exp = Date.now() + OAUTH_STATE_TTL_MS;
      const now = Date.now();
      for (const [k, v] of pendingOAuthNonces.entries()) {
        if (v < now || pendingOAuthNonces.size > 500) {
          pendingOAuthNonces.delete(k);
        }
      }
      pendingOAuthNonces.set(nonce, exp);

      const state = signData({
        nonce,
        redirectUri: callbackUrl,
        exp,
      });
      if (req.session) {
        req.session.oauthState = state;
      }
      res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
        path: '/',
        maxAge: OAUTH_STATE_TTL_MS,
      });
      const params = new URLSearchParams({
        client_id: googleClientId,
        redirect_uri: callbackUrl,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'offline',
        prompt: 'select_account',
        state,
      });
      res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
      return;
    }

    if (!supabaseUrl || !supabasePublishableKey) {
      res.status(503).json({
        error: 'Supabase URL and Publishable Key are not configured in Settings -> Secrets.',
      });
      return;
    }

    const settings = await getSupabaseAuthSettings();
    if (!settings.google) {
      res.status(400).json({
        code: 'google_provider_disabled',
        error:
          'Google Sign-In is not enabled yet. Either enable Google under Supabase Authentication -> Providers -> Google, or add your Google Client ID (ending in .apps.googleusercontent.com) and Client Secret as GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Settings -> Secrets.',
      });
      return;
    }

    const authUrl = `${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(
      callbackUrl
    )}`;
    res.json({ url: authUrl });
  });

  // Complete Direct Google OAuth from one-time popup ticket inside the iframe session
  app.post('/api/auth/google/complete', verifyMutationOrigin, async (req, res) => {
    const ticket = typeof req.body?.ticket === 'string' ? req.body.ticket.trim() : '';
    const termsAcceptedReq = req.body?.termsAccepted === true;
    const entry = ticket ? pendingGoogleTickets.get(ticket) : undefined;
    if (!entry) {
      res.status(401).json({ error: 'Invalid or expired Google sign-in ticket.' });
      return;
    }
    pendingGoogleTickets.delete(ticket);
    if (Date.now() > entry.expiresAt) {
      res.status(401).json({ error: 'Google sign-in ticket expired. Please try again.' });
      return;
    }

    const priorConsent = USER_CONSENTS_STORE.get(entry.userId);
    const accepted = termsAcceptedReq || Boolean(priorConsent?.accepted);
    const acceptedAt = termsAcceptedReq
      ? new Date().toISOString()
      : priorConsent?.accepted_at;

    const session: ServerSessionPayload = {
      userId: entry.userId,
      role: 'csc_operator',
      authMethod: 'google',
      identifier: entry.email,
      operatorName: entry.fullName,
      operatorEmail: entry.email,
      termsAccepted: accepted,
      termsAcceptedAt: acceptedAt,
      exp: Date.now() + SESSION_TTL_MS,
    };

    if (termsAcceptedReq) {
      recordUserConsent(session, acceptedAt);
    }

    const token = signSessionToken(session);
    const loginRecord = await trackLoginRecord(req, session);
    setSessionCookie(req, res, token);
    res.json({ token, session, loginRecord });
  });

  // Verify active session
  app.get('/api/auth/me', (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    const storedConsent = USER_CONSENTS_STORE.get(session.userId);
    const hydratedSession: ServerSessionPayload = {
      ...session,
      termsAccepted: Boolean(session.termsAccepted || storedConsent?.accepted),
      termsAcceptedAt: session.termsAcceptedAt || storedConsent?.accepted_at,
    };
    res.json({ authenticated: true, session: hydratedSession, token });
  });

  // Record explicit Terms & Conditions + Privacy Policy consent for active session
  app.post('/api/auth/accept-terms', verifyMutationOrigin, (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.body?.accepted !== true) {
      res.status(400).json({ error: 'Explicit agreement to Terms & Conditions and Privacy Policy is required.' });
      return;
    }

    const acceptedAt = new Date().toISOString();
    const updatedSession: ServerSessionPayload = {
      ...session,
      termsAccepted: true,
      termsAcceptedAt: acceptedAt,
    };
    recordUserConsent(updatedSession, acceptedAt);
    const refreshedToken = signSessionToken(updatedSession);
    setSessionCookie(req, res, refreshedToken);
    res.json({ ok: true, token: refreshedToken, session: updatedSession });
  });

  // Path A: Instant Rural Entrepreneur Guest Access (recorded in Supabase)
  app.post('/api/auth/guest', verifyMutationOrigin, async (req, res) => {
    const termsAcceptedReq = req.body?.termsAccepted === true;
    let userId = `guest_${crypto.randomUUID()}`;

    if (supabasePublic) {
      try {
        const { data } = await supabasePublic.auth.signInAnonymously();
        if (data?.user?.id) {
          userId = data.user.id;
        }
      } catch {
        // Anonymous auth may be disabled in Supabase settings; proceed with guest UUID
      }
    }

    const acceptedAt = termsAcceptedReq ? new Date().toISOString() : undefined;
    const session: ServerSessionPayload = {
      userId,
      role: 'guest',
      authMethod: 'guest',
      identifier: 'Rural Entrepreneur (Guest)',
      termsAccepted: termsAcceptedReq,
      termsAcceptedAt: acceptedAt,
      exp: Date.now() + SESSION_TTL_MS,
    };

    if (termsAcceptedReq) {
      recordUserConsent(session, acceptedAt);
    }

    const token = signSessionToken(session);
    const loginRecord = await trackLoginRecord(req, session);
    setSessionCookie(req, res, token);
    res.json({ token, session, loginRecord });
  });

  // Verify Firebase Auth Google ID Token (avoids server-side /auth/callback redirect_uri_mismatch)
  app.post('/api/auth/firebase-session', verifyMutationOrigin, async (req, res) => {
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    const termsAcceptedReq = req.body?.termsAccepted === true;
    if (!idToken || idToken.length > 8192) {
      res.status(400).json({ error: 'Valid Firebase ID token is required.' });
      return;
    }

    try {
      const verified = await verifyFirebaseIdToken(idToken);
      if (!verified) {
        res.status(401).json({ error: 'Invalid or expired Google/Firebase sign-in token.' });
        return;
      }

      const userId = await resolveOrCreateEmailUser(verified.email, verified.name);
      const priorConsent = USER_CONSENTS_STORE.get(userId);
      const accepted = termsAcceptedReq || Boolean(priorConsent?.accepted);
      const acceptedAt = termsAcceptedReq
        ? new Date().toISOString()
        : priorConsent?.accepted_at;

      const session: ServerSessionPayload = {
        userId,
        role: 'csc_operator',
        authMethod: 'google',
        identifier: verified.email,
        operatorName: verified.name,
        operatorEmail: verified.email,
        termsAccepted: accepted,
        termsAcceptedAt: acceptedAt,
        exp: Date.now() + SESSION_TTL_MS,
      };

      if (termsAcceptedReq) {
        recordUserConsent(session, acceptedAt);
      }

      const token = signSessionToken(session);
      const loginRecord = await trackLoginRecord(req, session);
      setSessionCookie(req, res, token);
      res.json({ token, session, loginRecord });
    } catch (err) {
      console.error('[Firebase session verify error]:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Unable to verify Google sign-in right now. Please try again.' });
    }
  });

  // Path B1: Verify Supabase Google OAuth Access Token
  app.post('/api/auth/supabase-session', verifyMutationOrigin, async (req, res) => {
    const accessToken =
      typeof req.body?.access_token === 'string' ? req.body.access_token.trim() : '';
    const termsAcceptedReq = req.body?.termsAccepted === true;
    const verifier = supabaseAdmin || supabasePublic;

    if (!accessToken || !verifier) {
      res.status(400).json({ error: 'Valid Supabase access token required.' });
      return;
    }

    const { data, error } = await verifier.auth.getUser(accessToken);
    if (error || !data?.user) {
      res.status(401).json({
        error: error?.message || 'Unable to verify Google/Supabase user session.',
      });
      return;
    }

    const user = data.user;
    const priorConsent = USER_CONSENTS_STORE.get(user.id);
    const accepted = termsAcceptedReq || Boolean(priorConsent?.accepted);
    const acceptedAt = termsAcceptedReq
      ? new Date().toISOString()
      : priorConsent?.accepted_at;

    const session: ServerSessionPayload = {
      userId: user.id,
      role: 'csc_operator',
      authMethod: 'google',
      identifier: user.email || user.id,
      operatorName:
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        'Gram One CSC Operator',
      operatorEmail: user.email || undefined,
      termsAccepted: accepted,
      termsAcceptedAt: acceptedAt,
      exp: Date.now() + SESSION_TTL_MS,
    };

    if (termsAcceptedReq) {
      recordUserConsent(session, acceptedAt);
    }

    const token = signSessionToken(session);
    const loginRecord = await trackLoginRecord(req, session);
    setSessionCookie(req, res, token);
    res.json({ token, session, loginRecord });
  });

  // Path B2: Gmail / Email & Password Sign-In / Sign-Up via Supabase Auth
  app.post('/api/auth/email', verifyMutationOrigin, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const mode = req.body?.mode === 'signup' ? 'signup' : 'signin';
    const termsAcceptedReq = req.body?.termsAccepted === true;

    if (!email || !email.includes('@') || password.length < 6) {
      res
        .status(400)
        .json({ error: 'Please enter a valid Gmail / email address and password (min 6 characters).' });
      return;
    }

    if (!supabasePublic) {
      res.status(503).json({
        error: 'Supabase credentials are not configured on the server yet.',
      });
      return;
    }

    const appOrigin = (process.env.APP_URL || '').replace(/\/+$/, '');
    const emailRedirectTo = appOrigin ? `${appOrigin}/login` : undefined;

    const authResult =
      mode === 'signup'
        ? await supabasePublic.auth.signUp({
            email,
            password,
            options: emailRedirectTo ? { emailRedirectTo } : undefined,
          })
        : await supabasePublic.auth.signInWithPassword({ email, password });

    if (authResult.error || !authResult.data?.user) {
      res.status(401).json({
        error: authResult.error?.message || 'Authentication failed.',
      });
      return;
    }

    if (mode === 'signup' && !authResult.data.session) {
      res.json({
        confirmationRequired: true,
        message: `Confirmation email sent to ${email}. Open your Gmail inbox, confirm your email, and then sign in.`,
      });
      return;
    }

    const user = authResult.data.user;
    const priorConsent = USER_CONSENTS_STORE.get(user.id);
    const accepted = termsAcceptedReq || Boolean(priorConsent?.accepted);
    const acceptedAt = termsAcceptedReq
      ? new Date().toISOString()
      : priorConsent?.accepted_at;

    const session: ServerSessionPayload = {
      userId: user.id,
      role: 'csc_operator',
      authMethod: 'email',
      identifier: user.email || email,
      operatorName: email.split('@')[0],
      operatorEmail: user.email || email,
      termsAccepted: accepted,
      termsAcceptedAt: acceptedAt,
      exp: Date.now() + SESSION_TTL_MS,
    };

    if (termsAcceptedReq) {
      recordUserConsent(session, acceptedAt);
    }

    const token = signSessionToken(session);
    const loginRecord = await trackLoginRecord(req, session);
    setSessionCookie(req, res, token);
    res.json({ token, session, loginRecord });
  });

  // Protected: Fetch authenticated user's login tracking records
  app.get('/api/auth/login-history', async (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (supabaseAdmin) {
      try {
        const { data, error } = await supabaseAdmin
          .from('login_records')
          .select('id, user_id, auth_method, identifier, role, user_agent, logged_in_at')
          .eq('user_id', session.userId)
          .order('logged_in_at', { ascending: false })
          .limit(10);

        if (!error && Array.isArray(data)) {
          res.json({ records: data, source: 'supabase' });
          return;
        }
        if (error) {
          console.error('[Supabase login_records select error]:', error.message);
        }
      } catch (err) {
        console.error('[Supabase login_records select exception]:', err);
      }
    }

    const filtered = memoryLoginRecords
      .filter((r) => r.user_id === session.userId)
      .slice(0, 10);
    res.json({ records: filtered, source: 'memory' });
  });

  app.post('/api/auth/logout', verifyMutationOrigin, (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Protected: User & Platform-wide Report/PDF Generation History (tracks Before -> After & counts)
  app.get('/api/v1/reports/history', (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const stripFullReport = (r: ReportHistoryRecord) => {
      const { full_report: _omit, role: _role, ...publicMeta } = r;
      return publicMeta;
    };

    const userChronological = REPORT_HISTORY_LIST.filter((r) => r.user_id === session.userId);
    const myHistory = [...userChronological].reverse().map(stripFullReport);
    const latestReport = myHistory.length > 0 ? myHistory[0] : null;
    const previousReport = myHistory.length > 1 ? myHistory[1] : null;
    const myTotalDownloads = userChronological.reduce((sum, r) => sum + r.pdf_download_count, 0);

    // Aggregate per-user tracker across every tracked user
    const userMap = new Map<
      string,
      {
        user_id: string;
        user_identifier: string;
        auth_method: 'guest' | 'google' | 'email';
        role: 'guest' | 'csc_operator';
        records: ReportHistoryRecord[];
      }
    >();

    for (const rec of REPORT_HISTORY_LIST) {
      const existing = userMap.get(rec.user_id);
      if (existing) {
        existing.records.push(rec);
      } else {
        userMap.set(rec.user_id, {
          user_id: rec.user_id,
          user_identifier: rec.user_identifier,
          auth_method: rec.auth_method,
          role: rec.role,
          records: [rec],
        });
      }
    }

    const isCscOperator = session.role === 'csc_operator';
    const allUsersTracker = Array.from(userMap.values())
      .map((entry) => {
        const isOwn = entry.user_id === session.userId;
        const consent = USER_CONSENTS_STORE.get(entry.user_id);
        const totalDownloads = entry.records.reduce((s, r) => s + r.pdf_download_count, 0);
        const sortedAsc = [...entry.records].sort((a, b) => a.sequence_number - b.sequence_number);
        const recentDesc = [...sortedAsc].reverse().slice(0, 6);
        return {
          user_id: isOwn || isCscOperator ? entry.user_id : `user_${entry.user_id.slice(-6)}`,
          user_identifier: maskIdentifier(
            entry.user_identifier,
            entry.auth_method,
            entry.user_id,
            isOwn || isCscOperator
          ),
          auth_method: entry.auth_method,
          role: entry.role,
          total_generated: sortedAsc.length,
          total_pdf_downloads: totalDownloads,
          first_generated_at: sortedAsc[0]?.created_at || '',
          latest_generated_at: sortedAsc[sortedAsc.length - 1]?.created_at || '',
          terms_accepted: Boolean(consent?.accepted),
          terms_accepted_at: consent?.accepted_at || null,
          recent_reports: recentDesc.map((r) => ({
            sequence_number: r.sequence_number,
            audit_id: r.audit_id,
            business_type: r.business_type,
            district: r.district,
            total_cost: r.total_cost,
            pdf_url: r.pdf_url,
            pdf_download_count: r.pdf_download_count,
            created_at: r.created_at,
          })),
        };
      })
      .sort((a, b) => Date.parse(b.latest_generated_at) - Date.parse(a.latest_generated_at));

    res.json({
      myHistory,
      myTotalGenerated: userChronological.length,
      myTotalDownloads,
      previousReport,
      latestReport,
      allUsersTracker,
      totalPlatformReports: REPORT_HISTORY_LIST.length,
      totalTrackedUsers: userMap.size,
    });
  });

  // Protected: Fetch a specific historical report payload so users can open previous ("before") reports
  app.get('/api/v1/reports/:auditId', (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!hasAcceptedTerms(session)) {
      res.status(403).json({
        error: 'Please agree to Terms & Conditions and Privacy Policy before viewing or downloading reports.',
      });
      return;
    }

    const auditId = String(req.params.auditId || '').trim().toUpperCase();
    const record =
      REPORT_HISTORY_LIST.find(
        (r) => r.audit_id === auditId && r.user_id === session.userId
      ) ||
      (session.role === 'csc_operator'
        ? REPORT_HISTORY_LIST.find((r) => r.audit_id === auditId)
        : undefined);

    if (!record || !record.full_report) {
      res.status(404).json({ error: 'Report not found in your history.' });
      return;
    }

    const { full_report: fullReport, ...meta } = record;
    res.json({ record: meta, report: fullReport });
  });

  // Protected: Increment PDF download counter explicitly (e.g. client-side sample PDF export)
  app.post('/api/v1/reports/:auditId/downloaded', verifyMutationOrigin, (req, res) => {
    const token = extractToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!hasAcceptedTerms(session)) {
      res.status(403).json({ error: 'Terms & Conditions and Privacy Policy consent required.' });
      return;
    }

    const auditId = String(req.params.auditId || '').trim().toUpperCase();
    const record = REPORT_HISTORY_LIST.find(
      (r) => r.audit_id === auditId && (r.user_id === session.userId || session.role === 'csc_operator')
    );
    if (record) {
      record.pdf_download_count += 1;
      saveReportHistoryToDisk();
      res.json({ ok: true, pdf_download_count: record.pdf_download_count });
      return;
    }
    res.json({ ok: true, pdf_download_count: 0 });
  });

  // Create SHA-256 Audit Seal + QR Code Data URI for deterministic DPR figures (Zero PII)
  app.post('/api/v1/audit-seal', verifyRateLimit, verifyMutationOrigin, async (req, res) => {
    const body = req.body ?? {};
    const district = typeof body.district === 'string' ? body.district.trim() : '';
    const businessType = typeof body.business_type === 'string' ? body.business_type.trim() : '';
    const schemeName = typeof body.scheme_name === 'string' ? body.scheme_name.trim() : '';
    const totalBudget = Number(body.total_budget);
    const subsidyAmount = Number(body.subsidy_amount);
    const netLoan = Number(body.net_loan);
    const dscr = Number(body.dscr);

    if (
      !district ||
      !businessType ||
      !schemeName ||
      !Number.isFinite(totalBudget) ||
      !Number.isFinite(subsidyAmount) ||
      !Number.isFinite(netLoan) ||
      !Number.isFinite(dscr)
    ) {
      res.status(400).json({ error: 'Missing or invalid deterministic DPR figures for audit seal.' });
      return;
    }

    const appOrigin = resolveAppOrigin(req);

    try {
      const record = await createAuditSeal({
        district,
        business_type: businessType,
        total_budget: totalBudget,
        subsidy_amount: subsidyAmount,
        net_loan: netLoan,
        dscr,
        scheme_name: schemeName,
        audit_status:
          typeof body.audit_status === 'string' && body.audit_status.trim()
            ? body.audit_status.trim()
            : '3/3 BANKING CONSENSUS PASS',
        base_verify_url: `${appOrigin}/api/v1/verify`,
      });
      res.json(record);
    } catch (err) {
      console.error('[AuditSeal create error]:', err);
      res.status(500).json({ error: 'Unable to generate DPR audit seal.' });
    }
  });

  // Verify whether candidate financial figures still match the SHA-256 audit seal (tamper detection)
  app.post('/api/v1/verify/check', verifyRateLimit, (req, res) => {
    const body = req.body ?? {};
    const auditId = typeof body.audit_id === 'string' ? body.audit_id.trim().toUpperCase() : '';
    if (!auditId) {
      res.status(400).json({ error: 'Audit ID is required.' });
      return;
    }

    const result = verifyRecordIntegrity(auditId, {
      district: String(body.district ?? ''),
      business_type: String(body.business_type ?? ''),
      total_budget: Number(body.total_budget ?? 0),
      subsidy_amount: Number(body.subsidy_amount ?? 0),
      net_loan: Number(body.net_loan ?? 0),
      dscr: Number(body.dscr ?? 0),
      scheme_name: String(body.scheme_name ?? ''),
    });

    if (!result.found) {
      res.status(404).json({
        found: false,
        authentic: false,
        error: 'Invalid or unregistered DPR Audit ID',
      });
      return;
    }

    res.json(result);
  });

  // Live QR verification endpoint: returns JSON (?format=json) or crisp HTML confirmation card
  app.get('/api/v1/verify/:auditId', (req, res) => {
    const auditId = String(req.params.auditId || '').trim().toUpperCase();
    const record = getVerifiedSealRecord(auditId);
    const wantsJson = req.query.format === 'json';

    if (!record) {
      if (wantsJson) {
        res.status(404).json({
          verified: false,
          error: 'Invalid or Tampered DPR Audit ID',
        });
        return;
      }

      res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Verification Failed — GraminArtha AI</title>
  </head>
  <body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background: #fdfdfd; padding: 24px; color: #141414; margin: 0;">
    <div style="max-width: 540px; margin: 28px auto; background: #ffffff; border: 2px solid #b91c1c; border-radius: 20px; padding: 28px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06);">
      <h2 style="color: #b91c1c; margin-top: 0; font-size: 20px;">✕ Invalid or Unverified DPR Audit ID</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.55;">
        Audit ID <strong>${escapeHtml(auditId)}</strong> was not found in the active verification registry or may have been altered.
      </p>
      <p style="font-size: 12px; color: #64748b; margin-top: 20px;">GraminArtha AI (SIH26091) · Integrity Check</p>
    </div>
  </body>
</html>`);
      return;
    }

    if (wantsJson) {
      res.json({ verified: true, record });
      return;
    }

    const fmtInr = (val: number) =>
      `Rs. ${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Verified Bankable DPR — ${escapeHtml(record.audit_id)}</title>
  </head>
  <body style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background: linear-gradient(180deg, #dcecf5 0%, #fdfdfd 42%); min-height: 100vh; padding: 24px; color: #141414; margin: 0;">
    <div style="max-width: 560px; margin: 20px auto; background: #ffffff; border: 2px solid #627e4a; border-radius: 24px; padding: 28px; box-shadow: 0 18px 40px rgba(77, 104, 57, 0.12);">
      <div style="display: inline-block; background: rgba(98, 126, 74, 0.12); color: #4d6839; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; padding: 5px 10px; border-radius: 999px; margin-bottom: 12px;">
        GRAMINARTHA AI (SIH26091) · CRYPTOGRAPHIC SEAL
      </div>
      <h2 style="color: #4d6839; margin: 0 0 18px; font-size: 22px;">✓ Authentic Bankable DPR Verified</h2>
      <div style="background: #fafafa; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; font-size: 14px; line-height: 1.7;">
        <p style="margin: 0 0 6px;"><strong>Audit ID:</strong> <span style="font-family: monospace;">${escapeHtml(record.audit_id)}</span></p>
        <p style="margin: 0 0 6px;"><strong>Status:</strong> <span style="color: #4d6839; font-weight: 700;">${escapeHtml(record.audit_status)}</span></p>
        <p style="margin: 0 0 6px;"><strong>District &amp; Unit:</strong> ${escapeHtml(record.district)} — ${escapeHtml(record.business_type)}</p>
        <p style="margin: 0 0 6px;"><strong>Matched Scheme:</strong> ${escapeHtml(record.matched_scheme)}</p>
        <p style="margin: 0 0 6px;"><strong>Total Project Cost:</strong> ${escapeHtml(fmtInr(record.total_budget))} (Subsidy: ${escapeHtml(fmtInr(record.subsidy_amount))})</p>
        <p style="margin: 0;"><strong>Net Bank Loan &amp; DSCR:</strong> ${escapeHtml(fmtInr(record.net_loan_required))} | DSCR: ${escapeHtml(record.dscr.toFixed(2))}x</p>
      </div>
      <div style="margin-top: 16px; padding: 12px 14px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0;">
        <p style="font-size: 11px; color: #64748b; word-break: break-all; margin: 0; font-family: monospace;">
          <strong>SHA-256:</strong> ${escapeHtml(record.sha256_fingerprint)}
        </p>
      </div>
      <div style="margin-top: 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
        <span style="font-size: 12px; color: #475569;">Issued: ${escapeHtml(record.timestamp)}</span>
        <a href="/verify/${encodeURIComponent(record.audit_id)}" style="display: inline-block; background: #1e1e1e; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600; padding: 8px 14px; border-radius: 999px;">
          Open Interactive Integrity Checker →
        </a>
      </div>
    </div>
  </body>
</html>`);
  });

  // Live Govt Yojanas & Private Loans Feed (fetches current schemes & announcements every call)
  function decodeXmlEntities(raw: string): string {
    return raw
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractXmlTag(block: string, tag: string): string {
    const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return match ? decodeXmlEntities(match[1]) : '';
  }

  function parseRssItems(
    xml: string,
    category: 'govt_yojana' | 'private_loan',
    defaultSource: string,
    options?: { officialOnly?: boolean; filterKeywords?: string[] }
  ) {
    const items: {
      id: string;
      title: string;
      source: string;
      publishedAt: string;
      url: string;
      category: 'govt_yojana' | 'private_loan';
      isOfficial?: boolean;
    }[] = [];
    const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const block = match[1];
      const rawTitle = extractXmlTag(block, 'title');
      const link = extractXmlTag(block, 'link');
      const pubDate = extractXmlTag(block, 'pubDate');
      const sourceTag = extractXmlTag(block, 'source');

      if (!rawTitle || !link || (!link.startsWith('https://') && !link.startsWith('http://'))) {
        continue;
      }

      if (options?.filterKeywords && options.filterKeywords.length > 0) {
        const lower = rawTitle.toLowerCase();
        if (!options.filterKeywords.some((kw) => lower.includes(kw))) {
          continue;
        }
      }

      let title = rawTitle;
      let source = sourceTag || defaultSource;
      const dashIdx = rawTitle.lastIndexOf(' - ');
      if (!sourceTag && dashIdx > 20) {
        title = rawTitle.slice(0, dashIdx).trim();
        source = rawTitle.slice(dashIdx + 3).trim() || defaultSource;
      }

      const id = crypto.createHash('sha256').update(`${category}|${title}`).digest('hex').slice(0, 16);
      items.push({
        id,
        title,
        source,
        publishedAt: pubDate || new Date().toUTCString(),
        url: link,
        category,
        ...(options?.officialOnly ? { isOfficial: true } : {}),
      });
    }
    return items;
  }

  app.get('/api/v1/yojanas/live', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const stateFilter = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const stateTerm = stateFilter && stateFilter !== 'All' ? `+${encodeURIComponent(stateFilter)}` : '';

    const sources: {
      name: string;
      url: string;
      category: 'govt_yojana' | 'private_loan';
      officialOnly?: boolean;
      filterKeywords?: string[];
    }[] = [
      {
        name: 'PIB Govt of India',
        url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Reg=3',
        category: 'govt_yojana',
        officialOnly: true,
        filterKeywords: [
          'yojana',
          'scheme',
          'msme',
          'mudra',
          'pmegp',
          'loan',
          'credit',
          'subsidy',
          'vishwakarma',
          'artisan',
          'entrepreneur',
          'lakhpati',
          'shg',
          'rural',
          'dairy',
          'kvics',
          'kvic',
          'bank',
        ],
      },
      {
        name: 'Govt Yojana Updates (IN)',
        url: `https://news.google.com/rss/search?q=India+government+yojana+MSME+Mudra+PMEGP+loan+scheme${stateTerm}&hl=en-IN&gl=IN&ceid=IN:en`,
        category: 'govt_yojana',
      },
      {
        name: 'Private & Bank MSME Loans (IN)',
        url: `https://news.google.com/rss/search?q=India+private+bank+NBFC+MSME+micro+business+loan+interest+rate${stateTerm}&hl=en-IN&gl=IN&ceid=IN:en`,
        category: 'private_loan',
      },
    ];

    const settled = await Promise.allSettled(
      sources.map(async (src) => {
        const response = await fetch(src.url, {
          headers: { 'User-Agent': 'GraminArthaAI/1.0' },
          signal: AbortSignal.timeout(5500),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const xml = await response.text();
        return {
          name: src.name,
          items: parseRssItems(xml, src.category, src.name, {
            officialOnly: src.officialOnly,
            filterKeywords: src.filterKeywords,
          }),
        };
      })
    );

    const sourcesChecked: string[] = [];
    const seenIds = new Set<string>();
    const govtItems: ReturnType<typeof parseRssItems> = [];
    const privateItems: ReturnType<typeof parseRssItems> = [];

    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        sourcesChecked.push(outcome.value.name);
        for (const item of outcome.value.items) {
          if (seenIds.has(item.id)) continue;
          seenIds.add(item.id);
          if (item.category === 'govt_yojana' && govtItems.length < 8) {
            govtItems.push(item);
          } else if (item.category === 'private_loan' && privateItems.length < 8) {
            privateItems.push(item);
          }
        }
      }
    }

    const liveUpdates = [...govtItems, ...privateItems].sort((a, b) => {
      const ta = Date.parse(a.publishedAt) || 0;
      const tb = Date.parse(b.publishedAt) || 0;
      return tb - ta;
    });

    const fingerprint = crypto
      .createHash('sha256')
      .update(liveUpdates.map((u) => u.id).join('|'))
      .digest('hex')
      .slice(0, 16);

    res.json({
      fetchedAt: new Date().toISOString(),
      fingerprint,
      liveUpdates,
      sourcesChecked,
    });
  });

  // Multilingual Guide TTS Audio (guarantees Kannada, Hindi, & English voice playback even when browser lacks OS voices)
  const ttsCache = new Map<string, Buffer>();

  function splitTtsChunks(text: string, maxLen = 160): string[] {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const sentences = clean.split(/(?<=[.!?।,;:])\s+/);
    const chunks: string[] = [];

    for (const sentence of sentences) {
      const s = sentence.trim();
      if (!s) continue;
      if (s.length <= maxLen) {
        chunks.push(s);
        continue;
      }
      const words = s.split(' ');
      let current = '';
      for (const word of words) {
        if (!current) {
          current = word.slice(0, maxLen);
        } else if (current.length + 1 + word.length <= maxLen) {
          current = `${current} ${word}`;
        } else {
          chunks.push(current);
          current = word.slice(0, maxLen);
        }
      }
      if (current) chunks.push(current);
    }

    return chunks;
  }

  app.get('/api/v1/tts', ttsRateLimit, async (req, res) => {
    const rawLang = typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : 'en';
    const langMap: Record<string, string> = { en: 'en', kn: 'kn', hi: 'hi' };
    const tl = langMap[rawLang];
    if (!tl) {
      res.status(400).json({ error: "Unsupported language. Use 'en', 'kn', or 'hi'." });
      return;
    }

    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    if (!rawText || rawText.length > 800) {
      res.status(400).json({ error: 'Text must be between 1 and 800 characters.' });
      return;
    }

    const cacheKey = `${tl}:${rawText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(cached);
      return;
    }

    const chunks = splitTtsChunks(rawText, 160);
    if (chunks.length === 0) {
      res.status(400).json({ error: 'Empty text.' });
      return;
    }

    try {
      const audioParts = await Promise.all(
        chunks.map(async (chunk) => {
          const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
            tl
          )}&q=${encodeURIComponent(chunk)}`;
          const upstream = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0',
              Accept: 'audio/mpeg,*/*',
            },
            signal: AbortSignal.timeout(8000),
          });
          if (!upstream.ok) {
            throw new Error(`TTS upstream HTTP ${upstream.status}`);
          }
          return Buffer.from(await upstream.arrayBuffer());
        })
      );

      const combined = Buffer.concat(audioParts);
      if (combined.length === 0) {
        throw new Error('Empty TTS audio response');
      }

      if (ttsCache.size >= 30) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, combined);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(combined);
    } catch (err) {
      console.error('[TTS error]:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Audio synthesis temporarily unavailable.' });
    }
  });

  // Gramin AI Chatbot Endpoint (server-side Gemini 4 Hydrogen assistant)
  app.post('/api/v1/chat', chatRateLimit, verifyMutationOrigin, async (req, res) => {
    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'en';
    const language = rawLang === 'kn' || rawLang === 'hi' ? rawLang : 'en';
    const pageContext =
      typeof body.pageContext === 'string' ? body.pageContext.trim().slice(0, 100) : '';

    if (!message || message.length > 1500) {
      res.status(400).json({ error: 'Please enter a question between 1 and 1500 characters.' });
      return;
    }

    if (!genAI) {
      res.status(503).json({
        error: 'Gramin AI chat is currently unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const validatedHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of rawHistory.slice(-12)) {
      if (!item || typeof item !== 'object') continue;
      const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, 2000) : '';
      if (role && text) {
        validatedHistory.push({ role, parts: [{ text }] });
      }
    }

    const languageLabel =
      language === 'kn' ? 'Kannada (ಕನ್ನಡ)' : language === 'hi' ? 'Hindi (हिंदी)' : 'English';

    const systemInstruction = [
      'You are Gramin AI, the friendly and clear inquiry assistant inside GraminArtha AI — a bank-ready Detailed Project Report (DPR) and micro-enterprise loan advisor for rural Indian entrepreneurs and Gram One / CSC operators.',
      `The user currently has the app set to ${languageLabel}. Respond primarily in ${languageLabel}, unless the user clearly writes in a different language (English, Kannada, or Hindi), in which case reply in that language using simple everyday words.`,
      pageContext ? `Current user screen: ${pageContext}.` : '',
      'Core areas you explain clearly without jargon:',
      '1. Government & Credit Schemes: PM Mudra Yojana (Shishu up to ₹50k, Kishor ₹50k–₹5L, Tarun ₹5L–₹20L, collateral-free), PMEGP (15%–35% margin money subsidy; up to 35% in rural areas for women/SC/ST/OBC/special categories), Karnataka Udyogini (up to ₹3L for women entrepreneurs with 30%–50% subsidy), PM Vishwakarma (tool kit + 5% low-interest credit for artisans), PMFME (35% subsidy up to ₹10L for food processing), and Lakhpati Didi / SHG linkages.',
      '2. Financial Terms in Simple Language: DSCR (Debt Service Coverage Ratio — above 1.25x shows your monthly cash easily covers bank EMI), Working Capital vs Machinery/Equipment CapEx, Promoter Margin / Own Cash Contribution, Safe Monthly EMI, Break-even month, and SHA-256 QR Audit Seal verification at /verify.',
      '3. Using GraminArtha AI: How instant guest access or CSC operator sign-in works; accepting Terms & Conditions and Privacy Policy before generating reports or PDFs; viewing before-and-after PDF history at /history; and privacy protection (applicant name and mobile number stay on the user device for PDF printing only).',
      `4. Human Support & Gmail Inquiries: If the user needs custom review, CSC onboarding, or human follow-up, tell them they can click "Send Inquiry to Mail" right in this chat or visit /contact to send an email directly to ${SUPPORT_INQUIRY_EMAIL}.`,
      'Keep replies concise (usually 3–6 crisp sentences or short bullets), practical, honest about bank eligibility, and never invent personal details or promise guaranteed loan sanction.',
    ]
      .filter(Boolean)
      .join('\n');

    const callChatModel = async (modelName: string) => {
      const chatPromise = genAI.models.generateContent({
        model: modelName,
        contents: [...validatedHistory, { role: 'user', parts: [{ text: message }] }],
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      chatPromise.catch(() => undefined);
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          chatPromise,
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), 18000);
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    try {
      let activeModel = 'gemini-4-hydrogen';
      let response;
      try {
        response = await callChatModel(activeModel);
      } catch (primaryErr) {
        const primaryDetail = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (/404|NOT_FOUND|503|UNAVAILABLE|500/i.test(primaryDetail)) {
          activeModel = 'gemini-3.1-flash-lite';
          response = await callChatModel(activeModel);
        } else {
          throw primaryErr;
        }
      }

      const reply = (response.text || '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gramin AI returned an empty response. Please try again.' });
        return;
      }

      res.json({
        ok: true,
        reply,
        model: activeModel,
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Upstream Gemini request failed.';
      console.error('[Gramin AI Chat Error]:', detail);
      if (detail === 'UPSTREAM_TIMEOUT') {
        res.status(504).json({
          error: 'Gramin AI took too long to respond. Please try a shorter question or try again.',
        });
        return;
      }
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(detail)) {
        res.status(502).json({
          error:
            'Gramin AI API key is missing or unauthorized. Please check GEMINI_API_KEY in Settings -> Secrets.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429|quota/i.test(detail)) {
        res.status(429).json({
          error: 'Gramin AI is busy right now (rate limit reached). Please wait a moment and try again.',
        });
        return;
      }
      const safeReason = detail
        .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted]')
        .slice(0, 140);
      res.status(502).json({
        error: 'Unable to reach Gramin AI right now. Please try again in a moment.',
        reason: safeReason,
      });
    }
  });

  // Contact & Support Inquiry Endpoint (strict input validation + origin check + rate limit)
  const contactSubmissions: Array<{
    id: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    deliveryMethod: 'gmail_direct' | 'support_ticket';
    gmailMessageId?: string;
    receivedAt: string;
  }> = [];

  app.post('/api/v1/contact', contactRateLimit, verifyMutationOrigin, (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'General Support';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const deliveryMethod =
      body.deliveryMethod === 'gmail_direct' ? 'gmail_direct' : 'support_ticket';
    const gmailMessageId =
      typeof body.gmailMessageId === 'string' ? body.gmailMessageId.trim().slice(0, 80) : undefined;

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please provide your name (2–80 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message between 10 and 2000 characters.' });
      return;
    }

    const ticketId = `GA-SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (contactSubmissions.length >= 200) {
      contactSubmissions.shift();
    }
    contactSubmissions.push({
      id: ticketId,
      name,
      email,
      topic: topic.slice(0, 60) || 'General Support',
      message,
      deliveryMethod,
      gmailMessageId,
      receivedAt: new Date().toISOString(),
    });

    res.status(201).json({
      ok: true,
      ticketId,
      supportEmail: SUPPORT_INQUIRY_EMAIL,
      deliveryMethod,
      message:
        deliveryMethod === 'gmail_direct'
          ? `Inquiry emailed to ${SUPPORT_INQUIRY_EMAIL} and logged with reference ${ticketId}.`
          : `Inquiry logged for ${SUPPORT_INQUIRY_EMAIL} with reference ${ticketId}.`,
    });
  });

  // Ensure /api/* and /static/* middleware errors return JSON rather than HTML error pages
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api/') || req.path.startsWith('/static/')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        err instanceof Error && err.message
          ? err.message.slice(0, 180)
          : 'Unexpected server error while processing request.';
      console.error('[API Middleware Error]:', req.method, req.path, message);
      res.status(status).json({ detail: message, error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const isHmrDisabled =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE || process.env.APPLET_ID);
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
        ws: isHmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });

    if (isHmrDisabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code.replace(
            /^transport\.connect\([^;\n]*\);?/gm,
            '/* HMR WebSocket disabled in hosted preview */'
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.send(patched);
        } catch {
          next();
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '7d',
        immutable: true,
      })
    );
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  // Keep alive longer than nginx worker connections to avoid mid-POST socket reset (502/ECONNRESET)
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`GraminArtha AI server listening on port ${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error(
    '[UnhandledRejection guarded]:',
    reason instanceof Error ? reason.message : String(reason)
  );
});

process.on('uncaughtException', (err) => {
  console.error('[UncaughtException guarded]:', err.message);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

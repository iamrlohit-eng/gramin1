import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SUPPORT_INQUIRY_EMAIL = 'aparajithag123@gmail.com';

export const GMAIL_SCOPES = [
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
] as const;

let cachedFirebaseApp: FirebaseApp | null = null;
let cachedFirebaseAuth: Auth | null = null;

// Strictly in-memory OAuth access token (never persisted to localStorage or sessionStorage)
let inMemoryGmailAccessToken: string | null = null;

function getFirebaseAuth(): Auth {
  if (!cachedFirebaseApp) {
    cachedFirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedFirebaseAuth) {
    cachedFirebaseAuth = getAuth(cachedFirebaseApp);
  }
  return cachedFirebaseAuth;
}

export function subscribeGmailAuthState(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      inMemoryGmailAccessToken = null;
    }
    callback(user);
  });
}

export function getInMemoryGmailToken(): string | null {
  return inMemoryGmailAccessToken;
}

export function getCurrentGmailUser(): User | null {
  return getFirebaseAuth().currentUser;
}

// Basic Firebase Google Sign-In for app login (only standard identity; does NOT request restricted Gmail scopes)
export async function signInBasicWithGoogle(): Promise<{
  user: User;
  idToken: string;
}> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  return {
    user: result.user,
    idToken,
  };
}

export async function connectGmailWithGoogle(): Promise<{
  user: User;
  accessToken: string | null;
  idToken: string;
}> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of GMAIL_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'consent select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  inMemoryGmailAccessToken = credential?.accessToken || null;
  const idToken = await result.user.getIdToken();
  return {
    user: result.user,
    accessToken: inMemoryGmailAccessToken,
    idToken,
  };
}

export function buildGmailWebComposeUrl(input: SendGmailInquiryInput): string {
  const preview = buildInquiryEmailPreview(input);
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: SUPPORT_INQUIRY_EMAIL,
    su: preview.subject,
    body: preview.body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export async function disconnectGmailGoogle(): Promise<void> {
  inMemoryGmailAccessToken = null;
  await signOut(getFirebaseAuth());
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\u0000-\u001F\u007F]+/g, ' ').trim();
}

function encodeMimeHeaderUtf8(text: string): string {
  const clean = sanitizeHeaderValue(text);
  const bytes = new TextEncoder().encode(clean);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function toBase64UrlUtf8(raw: string): string {
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export interface SendGmailInquiryInput {
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
  source?: string;
}

export interface SendGmailInquiryResult {
  id: string;
  threadId?: string;
  recipient: string;
  subject: string;
}

export function buildInquiryEmailPreview(input: SendGmailInquiryInput): {
  recipient: string;
  subject: string;
  body: string;
} {
  const cleanName = sanitizeHeaderValue(input.senderName).slice(0, 80) || 'GraminArtha User';
  const cleanEmail = sanitizeHeaderValue(input.senderEmail).slice(0, 120);
  const cleanTopic = sanitizeHeaderValue(input.topic).slice(0, 80) || 'General Inquiry';
  const cleanSource = sanitizeHeaderValue(input.source || 'Contact Desk').slice(0, 40);
  const subject = `[GraminArtha Inquiry] ${cleanTopic} — ${cleanName}`;

  const body = [
    `GraminArtha AI User Inquiry (${cleanSource})`,
    `--------------------------------------------------`,
    `Sender Name: ${cleanName}`,
    `Reply Email: ${cleanEmail || 'Not provided'}`,
    `Topic: ${cleanTopic}`,
    `Submitted At: ${new Date().toISOString()}`,
    ``,
    `Message:`,
    input.message.trim(),
  ].join('\n');

  return {
    recipient: SUPPORT_INQUIRY_EMAIL,
    subject,
    body,
  };
}

export async function sendInquiryViaGmail(
  input: SendGmailInquiryInput
): Promise<SendGmailInquiryResult> {
  const token = inMemoryGmailAccessToken;
  if (!token) {
    throw new Error('GMAIL_REAUTH_REQUIRED');
  }

  const preview = buildInquiryEmailPreview(input);
  const cleanReplyTo = sanitizeHeaderValue(input.senderEmail);
  const headers: string[] = [
    `To: ${SUPPORT_INQUIRY_EMAIL}`,
    ...(cleanReplyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanReplyTo)
      ? [`Reply-To: ${cleanReplyTo}`]
      : []),
    `Subject: ${encodeMimeHeaderUtf8(preview.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
  ];

  const rawMime = `${headers.join('\r\n')}\r\n\r\n${preview.body}`;
  const encodedRaw = toBase64UrlUtf8(rawMime);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: encodedRaw }),
  });

  if (response.status === 401 || response.status === 403) {
    inMemoryGmailAccessToken = null;
    throw new Error('GMAIL_REAUTH_REQUIRED');
  }

  const data = (await response.json()) as {
    id?: string;
    threadId?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.id) {
    throw new Error(data.error?.message || `Gmail send failed (HTTP ${response.status}).`);
  }

  return {
    id: data.id,
    threadId: data.threadId,
    recipient: SUPPORT_INQUIRY_EMAIL,
    subject: preview.subject,
  };
}

export interface GmailInquirySummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
}

export async function listRecentGmailInquiries(maxResults = 5): Promise<GmailInquirySummary[]> {
  const token = inMemoryGmailAccessToken;
  if (!token) {
    throw new Error('GMAIL_REAUTH_REQUIRED');
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${encodeURIComponent(
      'GraminArtha'
    )}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (listRes.status === 401 || listRes.status === 403) {
    inMemoryGmailAccessToken = null;
    throw new Error('GMAIL_REAUTH_REQUIRED');
  }

  if (!listRes.ok) {
    const errBody = (await listRes.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(errBody.error?.message || `Unable to read Gmail messages (HTTP ${listRes.status}).`);
  }

  const listData = (await listRes.json()) as {
    messages?: Array<{ id: string; threadId: string }>;
  };

  const refs = listData.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.slice(0, maxResults).map(async (ref) => {
      const detailRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
          ref.id
        )}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!detailRes.ok) return null;
      const msg = (await detailRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      };
      const hdrs = msg.payload?.headers || [];
      const findHdr = (name: string) =>
        hdrs.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: findHdr('Subject') || 'GraminArtha Inquiry',
        from: findHdr('From'),
        to: findHdr('To'),
        date: findHdr('Date'),
        snippet: msg.snippet || '',
      } satisfies GmailInquirySummary;
    })
  );

  return details.filter((item): item is GmailInquirySummary => Boolean(item));
}

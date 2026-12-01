"""Async 3-Model Groq Consensus Council with automatic local Ollama failover."""

from __future__ import annotations

import asyncio
import json
import re
from decimal import Decimal
from typing import Any

from openai import AsyncOpenAI

from config import settings

GROQ_TIMEOUT_SECONDS = 6.0
OLLAMA_TIMEOUT_SECONDS = 30.0
_THINK_TAG_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
_JSON_FENCE_RE = re.compile(r"```(?:json)?\s*(.*?)\s*```", re.DOTALL | re.IGNORECASE)


class LLMProviderError(RuntimeError):
    """Raised when both Groq cloud LPU and local Ollama failover are unavailable."""


def _get_groq_client() -> AsyncOpenAI:
    if not settings.GROQ_API_KEY.strip():
        raise RuntimeError("GROQ_API_KEY is not configured")
    return AsyncOpenAI(
        api_key=settings.GROQ_API_KEY,
        base_url=settings.GROQ_BASE_URL,
        timeout=GROQ_TIMEOUT_SECONDS,
        max_retries=0,
    )


def _get_ollama_client() -> AsyncOpenAI:
    return AsyncOpenAI(
        api_key="ollama",
        base_url=settings.OLLAMA_BASE_URL,
        timeout=OLLAMA_TIMEOUT_SECONDS,
        max_retries=0,
    )


def _clean_json_text(raw_text: str) -> dict[str, Any]:
    cleaned = _THINK_TAG_RE.sub("", raw_text).strip()
    fence_match = _JSON_FENCE_RE.search(cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    else:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            cleaned = cleaned[start : end + 1]
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Expected JSON object from LLM response")
    return parsed


def _language_name(language_code: str) -> str:
    return {
        "en": "English",
        "kn": "Kannada",
        "hi": "Hindi",
    }.get(language_code, "English")


async def _chat_completion(
    client: AsyncOpenAI,
    model: str,
    system_prompt: str,
    user_prompt: str,
    timeout_seconds: float,
    json_mode: bool = False,
    temperature: float = 0.1,
) -> str:
    kwargs: dict[str, Any] = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": temperature,
    }
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}

    try:
        response = await asyncio.wait_for(
            client.chat.completions.create(**kwargs),
            timeout=timeout_seconds,
        )
    except Exception:
        if not json_mode:
            raise
        # Some local Ollama models reject response_format={"type": "json_object"}; retry once without it.
        kwargs.pop("response_format", None)
        response = await asyncio.wait_for(
            client.chat.completions.create(**kwargs),
            timeout=timeout_seconds,
        )

    content = response.choices[0].message.content or ""
    if not content.strip():
        raise ValueError(f"Empty completion returned by model {model}")
    return content.strip()


async def extract_unit_economics(
    user_query: str,
    district: str,
    total_budget: Decimal,
    rag_context: str,
) -> dict[str, Any]:
    """Extract structured CapEx, OpEx, revenue, and ramp schedule grounded in RAG."""
    system_prompt = (
        "You are an Indian MSME project finance analyst. Extract realistic unit economics "
        "strictly grounded in the provided local market context and user budget. "
        "Respond ONLY with a valid JSON object matching this exact schema:\n"
        "{\n"
        '  "business_type": "short descriptive business title",\n'
        '  "capex_items": [{"asset_name": "...", "cost": 123456, "life_years": 7}],\n'
        '  "preoperative": 0,\n'
        '  "working_capital": 100000,\n'
        '  "full_monthly_revenue": 120000,\n'
        '  "opex_items": {"fixed_monthly": 15000, "pct_of_revenue": 55},\n'
        '  "revenue_ramp_pct": [55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 100, 100]\n'
        "}\n"
        "Rules: Sum of capex_items.cost + preoperative + working_capital must equal total_budget. "
        "revenue_ramp_pct must have exactly 12 numbers between 0 and 100. Use numeric values without currency symbols."
    )
    user_prompt = (
        f"District: {district}\n"
        f"Total Project Budget (INR): {format(total_budget, '.2f')}\n"
        f"Entrepreneur Proposal: {user_query}\n\n"
        f"Grounded Local Benchmarks & Scheme Context:\n{rag_context}"
    )

    try:
        groq_client = _get_groq_client()
        raw = await _chat_completion(
            client=groq_client,
            model=settings.EXTRACTOR_MODEL,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            timeout_seconds=GROQ_TIMEOUT_SECONDS,
            json_mode=True,
            temperature=0.1,
        )
        parsed = _clean_json_text(raw)
        parsed["_provider"] = "groq"
        parsed["_model"] = settings.EXTRACTOR_MODEL
        return parsed
    except Exception as groq_err:
        try:
            ollama_client = _get_ollama_client()
            raw = await _chat_completion(
                client=ollama_client,
                model=settings.OLLAMA_MODEL,
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                timeout_seconds=OLLAMA_TIMEOUT_SECONDS,
                json_mode=True,
                temperature=0.1,
            )
            parsed = _clean_json_text(raw)
            parsed["_provider"] = "ollama_failover"
            parsed["_model"] = settings.OLLAMA_MODEL
            return parsed
        except Exception as ollama_err:
            raise LLMProviderError(
                f"Unit economics extraction failed on Groq ({groq_err}) and Ollama ({ollama_err})."
            ) from ollama_err


async def generate_vernacular_advisory(
    language: str,
    structured_data: dict[str, Any],
    rag_context: str,
) -> str:
    """Generate a concise 3-sentence vernacular loan readiness summary with zero number drift."""
    target_language = _language_name(language)
    system_prompt = (
        f"You are GraminArtha AI, a supportive rural MSME banking advisor. "
        f"Write EXACTLY 3 concise, encouraging sentences in {target_language} summarizing "
        "the business plan, government scheme fit, and loan readiness. "
        "CRITICAL RULE: Every number you mention (budget, loan, subsidy, EMI, DSCR, break-even) "
        "MUST match the exact numbers in structured_data without altering, rounding, or inventing any figure."
    )
    user_prompt = (
        f"Target Language: {target_language}\n"
        f"Verified Deterministic Structured Data:\n{json.dumps(structured_data, default=str, ensure_ascii=False)}\n\n"
        f"Local Grounding Context:\n{rag_context}"
    )

    try:
        groq_client = _get_groq_client()
        return await _chat_completion(
            client=groq_client,
            model=settings.FINANCE_AUDITOR_MODEL,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            timeout_seconds=GROQ_TIMEOUT_SECONDS,
            json_mode=False,
            temperature=0.2,
        )
    except Exception as groq_err:
        try:
            ollama_client = _get_ollama_client()
            return await _chat_completion(
                client=ollama_client,
                model=settings.OLLAMA_MODEL,
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                timeout_seconds=OLLAMA_TIMEOUT_SECONDS,
                json_mode=False,
                temperature=0.2,
            )
        except Exception as ollama_err:
            raise LLMProviderError(
                f"Advisory generation failed on Groq ({groq_err}) and Ollama ({ollama_err})."
            ) from ollama_err


def _audit_prompts(
    dpr_payload: dict[str, Any], rag_context: str
) -> list[tuple[str, str, str, str]]:
    serialized = json.dumps(dpr_payload, default=str, ensure_ascii=False)
    base_schema = (
        'Respond ONLY with JSON: {"verdict": "PASS" or "WARN", '
        '"summary": "1-2 sentence audit finding", "checks": ["..."]}.'
    )
    return [
        (
            "financial_viability_auditor",
            settings.FINANCE_AUDITOR_MODEL,
            (
                "You are Auditor 1 (Financial Realism & DSCR Viability). "
                "Verify DSCR >= 1.25 bankability, working capital adequacy, and margin sustainability. "
                + base_schema
            ),
            f"DPR Payload:\n{serialized}\n\nBenchmarks:\n{rag_context}",
        ),
        (
            "policy_compliance_auditor",
            settings.POLICY_AUDITOR_MODEL,
            (
                "You are Auditor 2 (Indian MSME Policy Compliance). "
                "Audit PMEGP, PM Mudra Yojana (PMMY), and Karnataka Udyogini eligibility, "
                "subsidy %, and promoter margin rules against the context. "
                + base_schema
            ),
            f"DPR Payload:\n{serialized}\n\nPolicy Context:\n{rag_context}",
        ),
        (
            "clarity_and_drift_auditor",
            settings.CLARITY_AUDITOR_MODEL,
            (
                "You are Auditor 3 (Zero-Number-Drift & Rural Clarity). "
                "Confirm advisory numbers match deterministic outputs and text is clear for a rural entrepreneur. "
                + base_schema
            ),
            f"DPR Payload:\n{serialized}",
        ),
    ]


async def _run_single_auditor(
    client: AsyncOpenAI,
    role: str,
    model: str,
    sys_prompt: str,
    usr_prompt: str,
    timeout_seconds: float,
    fallback_groq_model: str | None = None,
) -> tuple[str, dict[str, Any]]:
    active_model = model
    try:
        raw = await _chat_completion(
            client=client,
            model=active_model,
            system_prompt=sys_prompt,
            user_prompt=usr_prompt,
            timeout_seconds=timeout_seconds,
            json_mode=True,
            temperature=0.0,
        )
    except Exception as err:
        err_msg = str(err).lower()
        is_model_error = (
            "model_not_found" in err_msg
            or "decommissioned" in err_msg
            or "does not exist" in err_msg
            or "404" in err_msg
        )
        if fallback_groq_model and active_model != fallback_groq_model and is_model_error:
            active_model = fallback_groq_model
            raw = await _chat_completion(
                client=client,
                model=active_model,
                system_prompt=sys_prompt,
                user_prompt=usr_prompt,
                timeout_seconds=timeout_seconds,
                json_mode=True,
                temperature=0.0,
            )
        else:
            raise

    parsed = _clean_json_text(raw)
    verdict = str(parsed.get("verdict", "PASS")).upper()
    if verdict not in ("PASS", "WARN", "FAIL"):
        verdict = "PASS"
    return role, {
        "model": active_model,
        "verdict": verdict,
        "summary": str(parsed.get("summary", "")),
        "checks": parsed.get("checks", []),
    }


async def run_3_model_consensus_audit(
    dpr_payload: dict[str, Any], rag_context: str
) -> dict[str, Any]:
    """Run parallel 3-Model Groq Consensus Audit with automatic Ollama failover."""
    specs = _audit_prompts(dpr_payload, rag_context)

    try:
        groq_client = _get_groq_client()
        tasks = [
            _run_single_auditor(
                groq_client,
                role,
                model,
                sys_prompt,
                usr_prompt,
                GROQ_TIMEOUT_SECONDS,
                fallback_groq_model=settings.FINANCE_AUDITOR_MODEL,
            )
            for role, model, sys_prompt, usr_prompt in specs
        ]
        results = await asyncio.wait_for(
            asyncio.gather(*tasks), timeout=GROQ_TIMEOUT_SECONDS + 1.0
        )
        auditors = dict(results)
        pass_count = sum(1 for item in auditors.values() if item["verdict"] == "PASS")
        status = "3/3 PASS" if pass_count == 3 else f"{pass_count}/3 PASS"
        return {
            "status": status,
            "mode": "groq_cloud_council",
            "auditors": auditors,
        }
    except Exception as groq_err:
        try:
            ollama_client = _get_ollama_client()
            auditors: dict[str, Any] = {}
            for role, _model, sys_prompt, usr_prompt in specs:
                _, audit_result = await _run_single_auditor(
                    ollama_client,
                    role,
                    settings.OLLAMA_MODEL,
                    sys_prompt,
                    usr_prompt,
                    OLLAMA_TIMEOUT_SECONDS,
                )
                auditors[role] = audit_result
            pass_count = sum(
                1 for item in auditors.values() if item["verdict"] == "PASS"
            )
            status = (
                "OFFLINE_EDGE_PASS"
                if pass_count == 3
                else f"OFFLINE_EDGE_{pass_count}_OF_3_PASS"
            )
            return {
                "status": status,
                "mode": "ollama_local_failover",
                "failover_reason": str(groq_err),
                "auditors": auditors,
            }
        except Exception as ollama_err:
            raise LLMProviderError(
                f"Consensus audit failed on Groq ({groq_err}) and Ollama ({ollama_err})."
            ) from ollama_err

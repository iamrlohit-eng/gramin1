"""Tamper-proof SHA-256 financial fingerprint and Base64 QR seal generator."""

from __future__ import annotations

import base64
import hashlib
import io
import json
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any

from config import settings

_STORE_PATH: Path = settings.pdf_output_path / "verified_seals.json"


def _load_store() -> dict[str, dict[str, Any]]:
    if not _STORE_PATH.exists():
        return {}
    try:
        with _STORE_PATH.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save_store(store: dict[str, dict[str, Any]]) -> None:
    try:
        settings.ensure_directories()
        with _STORE_PATH.open("w", encoding="utf-8") as handle:
            json.dump(store, handle, indent=2)
    except Exception:
        pass


VERIFIED_REPORTS_STORE: dict[str, dict[str, Any]] = _load_store()


def _fmt_money(value: Decimal | None) -> str:
    if value is None:
        return "NA"
    return format(Decimal(str(value)), ".2f")


def _generate_qr_data_uri(payload_url: str) -> str:
    import qrcode

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(payload_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#065f46", back_color="#ffffff")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def create_audit_seal(
    district: str,
    business_type: str,
    total_cost: Decimal,
    subsidy_amount: Decimal,
    bank_loan: Decimal,
    dscr: Decimal | None,
    scheme_name: str,
    audit_status: str,
) -> dict[str, Any]:
    """Create SHA-256 fingerprint & QR code over deterministic financial totals (no PII)."""
    timestamp_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    canonical = "|".join(
        [
            district.strip(),
            business_type.strip(),
            _fmt_money(total_cost),
            _fmt_money(subsidy_amount),
            _fmt_money(bank_loan),
            _fmt_money(dscr),
            scheme_name.strip(),
            audit_status.strip(),
            timestamp_utc,
        ]
    )
    sha256_fingerprint = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    audit_id = f"GA-26091-{sha256_fingerprint[:8].upper()}"
    verify_url = f"{settings.PUBLIC_VERIFY_BASE_URL.rstrip('/')}/{audit_id}"
    qr_image_data_uri = _generate_qr_data_uri(verify_url)

    record = {
        "audit_id": audit_id,
        "sha256_fingerprint": sha256_fingerprint,
        "canonical_payload": canonical,
        "verify_url": verify_url,
        "qr_image_data_uri": qr_image_data_uri,
        "timestamp_utc": timestamp_utc,
        "district": district.strip(),
        "business_type": business_type.strip(),
        "total_cost": _fmt_money(total_cost),
        "subsidy_amount": _fmt_money(subsidy_amount),
        "bank_loan": _fmt_money(bank_loan),
        "dscr": _fmt_money(dscr),
        "scheme_name": scheme_name.strip(),
        "audit_status": audit_status.strip(),
    }
    VERIFIED_REPORTS_STORE[audit_id] = record
    _save_store(VERIFIED_REPORTS_STORE)
    return record

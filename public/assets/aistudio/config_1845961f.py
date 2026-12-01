"""Runtime configuration and directory management for GraminArtha AI."""

from __future__ import annotations

from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables and `.env`."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    GROQ_API_KEY: str = Field(default="")
    GROQ_BASE_URL: str = Field(default="https://api.groq.com/openai/v1")
    OLLAMA_BASE_URL: str = Field(default="http://localhost:11434/v1")
    OLLAMA_MODEL: str = Field(default="mistral:latest")
    CHROMA_PERSIST_DIR: str = Field(default="./chroma_db")
    PDF_OUTPUT_DIR: str = Field(default="./generated_pdfs")
    PUBLIC_VERIFY_BASE_URL: str = Field(
        default="http://localhost:8000/api/v1/verify"
    )

    EXTRACTOR_MODEL: str = "llama-3.1-8b-instant"
    FINANCE_AUDITOR_MODEL: str = "llama-3.3-70b-versatile"
    POLICY_AUDITOR_MODEL: str = "qwen-qwq-32b"
    CLARITY_AUDITOR_MODEL: str = "llama-3.1-8b-instant"

    def resolve_path(self, configured_path: str) -> Path:
        """Resolve a configured relative path against the backend directory."""
        path = Path(configured_path)
        if not path.is_absolute():
            return (BASE_DIR / path).resolve()
        return path

    @property
    def chroma_path(self) -> Path:
        return self.resolve_path(self.CHROMA_PERSIST_DIR)

    @property
    def pdf_output_path(self) -> Path:
        return self.resolve_path(self.PDF_OUTPUT_DIR)

    @property
    def knowledge_base_path(self) -> Path:
        return BASE_DIR / "data" / "knowledge_base.json"

    def ensure_directories(self) -> None:
        """Create required persistent storage and PDF output directories."""
        self.chroma_path.mkdir(parents=True, exist_ok=True)
        self.pdf_output_path.mkdir(parents=True, exist_ok=True)


settings = Settings()
settings.ensure_directories()

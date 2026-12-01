"""ChromaDB vector grounding engine for Davangere benchmarks and scheme rules."""

from __future__ import annotations

import hashlib
import json
import math
import re
from pathlib import Path
from typing import Any

import chromadb
from chromadb.api.types import Documents, EmbeddingFunction, Embeddings

from config import settings

COLLECTION_NAME = "graminartha_kb"
_TOKEN_RE = re.compile(r"[a-z0-9]+")


class LocalHashedEmbeddingFunction(EmbeddingFunction[Documents]):
    """Deterministic offline embedding fallback using hashed unigrams/bigrams."""

    def __init__(self, dim: int = 256) -> None:
        self._dim = dim

    @staticmethod
    def name() -> str:
        return "local_hashed_bow_v1"

    def __call__(self, input: Documents) -> Embeddings:
        vectors: Embeddings = []
        for text in input:
            tokens = _TOKEN_RE.findall(text.lower())
            features = list(tokens) + [
                f"{tokens[i]}_{tokens[i + 1]}" for i in range(len(tokens) - 1)
            ]
            vec = [0.0] * self._dim
            for feat in features:
                digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
                idx = int.from_bytes(digest[:4], "big") % self._dim
                sign = 1.0 if (digest[4] & 1) == 0 else -1.0
                vec[idx] += sign
            norm = math.sqrt(sum(v * v for v in vec)) or 1.0
            vectors.append([v / norm for v in vec])
        return vectors


def _create_collection(client: chromadb.ClientAPI):
    """Get or create the ChromaDB collection, falling back offline if needed."""
    try:
        return client.get_or_create_collection(name=COLLECTION_NAME)
    except Exception:
        return client.get_or_create_collection(
            name=f"{COLLECTION_NAME}_offline",
            embedding_function=LocalHashedEmbeddingFunction(),
        )


class _VectorStoreState:
    def __init__(self) -> None:
        self.client: chromadb.ClientAPI | None = None
        self.collection: Any = None
        self.using_offline_embeddings = False

    def get_collection(self):
        if self.client is None:
            settings.ensure_directories()
            self.client = chromadb.PersistentClient(path=str(settings.chroma_path))
        if self.collection is None:
            self.collection = _create_collection(self.client)
        return self.collection

    def switch_to_offline_collection(self):
        if self.client is None:
            settings.ensure_directories()
            self.client = chromadb.PersistentClient(path=str(settings.chroma_path))
        self.using_offline_embeddings = True
        self.collection = self.client.get_or_create_collection(
            name=f"{COLLECTION_NAME}_offline",
            embedding_function=LocalHashedEmbeddingFunction(),
        )
        return self.collection


_state = _VectorStoreState()


def _format_record_document(record: dict[str, Any]) -> str:
    return (
        f"Title: {record.get('title', '')}\n"
        f"Category: {record.get('category', '')}\n"
        f"District: {record.get('district', '')}\n"
        f"Business Type: {record.get('business_type', '')}\n"
        f"Details: {record.get('content', '')}"
    )


def ensure_knowledge_base_loaded(json_path: str | Path | None = None) -> int:
    """Load curated benchmarks and scheme rules into ChromaDB if empty."""
    path = Path(json_path) if json_path else settings.knowledge_base_path
    if not path.is_absolute() and not path.exists():
        candidate = settings.knowledge_base_path.parent.parent / path
        if candidate.exists():
            path = candidate

    with path.open("r", encoding="utf-8") as handle:
        records: list[dict[str, Any]] = json.load(handle)

    if not records:
        return 0

    ids = [str(rec["id"]) for rec in records]
    documents = [_format_record_document(rec) for rec in records]
    metadatas = [
        {
            "category": str(rec.get("category", "")),
            "district": str(rec.get("district", "")),
            "business_type": str(rec.get("business_type", "")),
            "title": str(rec.get("title", "")),
        }
        for rec in records
    ]

    collection = _state.get_collection()
    try:
        if collection.count() == 0:
            collection.add(ids=ids, documents=documents, metadatas=metadatas)
        return collection.count()
    except Exception:
        # Offline / restricted environments cannot download ONNX default embeddings.
        offline_collection = _state.switch_to_offline_collection()
        if offline_collection.count() == 0:
            offline_collection.add(ids=ids, documents=documents, metadatas=metadatas)
        return offline_collection.count()


def retrieve_grounding_context(
    district: str, business_query: str, n_results: int = 4
) -> str:
    """Retrieve grounded Davangere market benchmarks and scheme guidelines."""
    collection = _state.get_collection()
    if collection.count() == 0:
        ensure_knowledge_base_loaded(settings.knowledge_base_path)
        collection = _state.get_collection()

    total_docs = collection.count()
    if total_docs == 0:
        return "No knowledge base records available."

    query_text = f"District: {district.strip()}. Business proposal: {business_query.strip()}"
    k = min(max(n_results, 1), total_docs)

    try:
        result = collection.query(query_texts=[query_text], n_results=k)
    except Exception:
        collection = _state.switch_to_offline_collection()
        if collection.count() == 0:
            ensure_knowledge_base_loaded(settings.knowledge_base_path)
        result = collection.query(
            query_texts=[query_text],
            n_results=min(k, max(collection.count(), 1)),
        )

    docs = (result.get("documents") or [[]])[0]
    metas = (result.get("metadatas") or [[]])[0]

    snippets: list[str] = []
    for idx, doc in enumerate(docs, start=1):
        meta = metas[idx - 1] if idx - 1 < len(metas) else {}
        title = meta.get("title", f"Reference {idx}")
        category = meta.get("category", "reference")
        snippets.append(f"[{idx}] ({category}) {title}\n{doc}")

    return "\n\n".join(snippets)

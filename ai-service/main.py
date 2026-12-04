"""Edlegna semantic search service.

A small FastAPI wrapper around a pretrained Sentence Transformer. The service is
deliberately stateless: the Next.js application owns scholarship data and asks
this service to embed text and calculate cosine similarity.
"""

from __future__ import annotations

import logging
import os
import threading
from contextlib import asynccontextmanager
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MODEL_NAME = os.getenv("AI_MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2")
DEVICE = os.getenv("AI_DEVICE", "cpu")
MAX_TEXTS = 128
MAX_TEXT_LENGTH = 12_000
PRELOAD = os.getenv("PRELOAD_MODEL", "false").lower() in {"1", "true", "yes"}

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("edlegna.ai")

_model: Any = None
_model_lock = threading.Lock()


def load_model():
    """Load the transformer once, on first use, in a thread-safe way."""
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                from sentence_transformers import SentenceTransformer

                logger.info("Loading sentence transformer model: %s (%s)", MODEL_NAME, DEVICE)
                _model = SentenceTransformer(MODEL_NAME, device=DEVICE)
                logger.info("Model loaded. Dimensions: %s", _model.get_sentence_embedding_dimension())
    return _model


@asynccontextmanager
async def lifespan(_: FastAPI):
    if PRELOAD:
        load_model()
    yield


app = FastAPI(
    title="Edlegna Semantic Search Service",
    description="Local Sentence Transformer service for scholarship semantic search.",
    version="1.0.0",
    lifespan=lifespan,
)


class EmbedRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=MAX_TEXTS)


class SimilarityDocument(BaseModel):
    id: str = Field(..., min_length=1, max_length=200)
    vector: list[float] = Field(..., min_length=1)


class SimilarityRequest(BaseModel):
    query_embedding: list[float] = Field(..., min_length=1)
    documents: list[SimilarityDocument] = Field(..., min_length=1, max_length=500)


def validate_texts(texts: list[str]) -> list[str]:
    cleaned = [text.strip() for text in texts]
    if any(not text for text in cleaned):
        raise HTTPException(status_code=422, detail="Text values cannot be empty.")
    if any(len(text) > MAX_TEXT_LENGTH for text in cleaned):
        raise HTTPException(
            status_code=422,
            detail=f"Each text must be at most {MAX_TEXT_LENGTH} characters.",
        )
    return cleaned


def normalise(vector: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(vector)
    if norm == 0:
        return vector
    return vector / norm


@app.get("/")
def root():
    return {
        "name": "Edlegna Semantic Search Service",
        "model": MODEL_NAME,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    dimensions = None
    if _model is not None:
        dimensions = int(_model.get_sentence_embedding_dimension())
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "model_loaded": _model is not None,
        "dimensions": dimensions,
        "device": DEVICE,
        "preload": PRELOAD,
    }


@app.post("/warmup")
def warmup():
    model = load_model()
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "model_loaded": True,
        "dimensions": int(model.get_sentence_embedding_dimension()),
    }


@app.post("/embed")
def embed(request: EmbedRequest):
    texts = validate_texts(request.texts)
    try:
        model = load_model()
        vectors = model.encode(
            texts,
            normalize_embeddings=True,
            batch_size=32,
            show_progress_bar=False,
            convert_to_numpy=True,
        )
    except Exception as exc:  # pragma: no cover - defensive service boundary
        logger.exception("Embedding failed")
        raise HTTPException(status_code=503, detail="The semantic model could not process this text.") from exc

    return {
        "model": MODEL_NAME,
        "dimensions": int(vectors.shape[1]),
        "embeddings": vectors.astype(float).tolist(),
    }


@app.post("/similarity")
def similarity(request: SimilarityRequest):
    query_vector = np.asarray(request.query_embedding, dtype=np.float32)
    if query_vector.ndim != 1:
        raise HTTPException(status_code=422, detail="Query embedding must be a flat vector.")

    scores: list[dict[str, Any]] = []
    query_norm = normalise(query_vector)
    for document in request.documents:
        vector = np.asarray(document.vector, dtype=np.float32)
        if vector.shape != query_vector.shape:
            raise HTTPException(
                status_code=422,
                detail=f"Vector dimensions do not match for document {document.id}.",
            )
        score = float(np.dot(query_norm, normalise(vector)))
        scores.append({"id": document.id, "score": round(score, 6)})

    scores.sort(key=lambda item: item["score"], reverse=True)
    return {"model": MODEL_NAME, "scores": scores}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.getenv("AI_HOST", "127.0.0.1"),
        port=int(os.getenv("AI_PORT", "8001")),
        reload=False,
    )

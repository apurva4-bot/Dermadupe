"""
main.py -- Dermadupe Data Mining Service (FastAPI)

This service owns the TF-IDF + K-means math, multi-attribute indexing,
typo-tolerant search, autocomplete suggestions, and recommendation explanations.
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from clustering import engine

app = FastAPI(title="Dermadupe Data Mining Service", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DupeSearchResponse(BaseModel):
    query: str
    matched_product: Optional[Dict[str, Any]]
    results: List[Dict[str, Any]]
    did_you_mean: Optional[str] = None
    fallback_used: Optional[str] = None
    message: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok", "products_loaded": len(engine.products)}


@app.get("/cluster/suggest")
def cluster_suggest(q: str = Query(..., min_length=1, description="Query string for autocomplete")):
    """
    Returns autocomplete suggestions for search bar (products, brands, skin concerns, ingredients).
    """
    try:
        suggestions = engine.get_suggestions(q)
        return {"query": q, "suggestions": suggestions}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Suggestion error: {exc}")


@app.get("/cluster/search", response_model=DupeSearchResponse)
def cluster_search(q: str = Query(..., min_length=1, description="Product, brand, concern, or ingredient name")):
    """
    Core mining endpoint. Multi-attribute search returning matched product, ranked dupes with explanations,
    and 'did_you_mean' correction if query contained typos.
    """
    try:
        result = engine.find_dupes(q)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Clustering error: {exc}")
    return result

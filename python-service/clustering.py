"""
clustering.py
--------------
Loads the mock product dataset, vectorizes ingredient lists with TF-IDF,
clusters products with K-means, and exposes entry points for searching,
fuzzy matching with 'Did you mean?' corrections, autocomplete suggestions,
and recommendation explanations (in Indian Rupees ₹).
"""

import json
import difflib
from pathlib import Path
from typing import Optional, List, Dict, Any

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import KMeans
from sklearn.metrics.pairwise import cosine_similarity

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_products.json"
N_CLUSTERS = 7
TOP_N_RESULTS = 4

# Active ingredients for explanation highlights
KEY_ACTIVES = {
    "niacinamide", "zinc pca", "snail secretion filtrate", "sodium hyaluronate",
    "hyaluronic acid", "vitamin c", "ascorbic acid", "tranexamic acid", "ceramide",
    "ceramides", "squalane", "shea butter", "panthenol", "allantoin", "avobenzone",
    "zinc oxide", "titanium dioxide", "watermelon extract", "ferulic acid",
    "salicylic acid", "peptides", "peptide complex", "cica", "madecassoside",
    "azelaic acid", "green tea", "bha", "glycolic acid", "alpha arbutin"
}

class DupeEngine:
    """Holds fitted TF-IDF vectorizer, KMeans model, product database, and search logic."""

    def __init__(self, data_path: Path = DATA_PATH, n_clusters: int = N_CLUSTERS):
        self.products = self._load_products(data_path)
        self.vectorizer = TfidfVectorizer(stop_words="english")
        self.tfidf_matrix = self.vectorizer.fit_transform(
            [p["ingredients"] for p in self.products]
        )

        k = min(n_clusters, len(self.products))
        self.kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = self.kmeans.fit_predict(self.tfidf_matrix)

        for product, label in zip(self.products, labels):
            product["cluster_id"] = int(label)

    @staticmethod
    def _load_products(path: Path) -> List[Dict[str, Any]]:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        for i, p in enumerate(data):
            p["_id"] = i
            if "concerns" not in p:
                p["concerns"] = []
            if "skin_types" not in p:
                p["skin_types"] = []
            if "key_benefits" not in p:
                p["key_benefits"] = ""
            # Fallback for price_inr if price_usd was present
            if "price_inr" not in p and "price_usd" in p:
                p["price_inr"] = p["price_usd"] * 80
        return data

    def _find_query_product(self, query: str) -> tuple[Optional[Dict[str, Any]], Optional[str]]:
        """Multi-attribute search with typo tolerance and fuzzy matching."""
        q_raw = query.strip()
        q_lower = q_raw.lower()
        if not q_lower:
            return None, None

        # 1. Exact match on brand + name or name
        for p in self.products:
            brand_name = f"{p['brand']} {p['name']}".lower()
            if q_lower == brand_name or q_lower == p['name'].lower():
                return p, None

        # 2. Substring match on brand + name or brand alone
        for p in self.products:
            brand_name = f"{p['brand']} {p['name']}".lower()
            if q_lower in brand_name or q_lower in p['brand'].lower():
                return p, None

        # 3. Search by Concern (e.g. "barrier repair", "acne", "hydration")
        for p in self.products:
            for concern in p.get("concerns", []):
                if q_lower in concern.lower():
                    return p, None

        # 4. Search by Key Ingredient (e.g. "niacinamide", "snail mucin", "salicylic acid")
        for p in self.products:
            if q_lower in p.get("ingredients", "").lower():
                return p, None

        # 5. Search by Skin Type (e.g. "oily", "sensitive")
        for p in self.products:
            for st in p.get("skin_types", []):
                if q_lower == st.lower():
                    return p, None

        # 6. Fuzzy matching for typos
        choices = []
        mapping = {}
        for p in self.products:
            full_str = f"{p['brand']} {p['name']}"
            choices.append(full_str)
            mapping[full_str.lower()] = p
            choices.append(p['brand'])
            mapping[p['brand'].lower()] = p
            choices.append(p['name'])
            mapping[p['name'].lower()] = p

        best_matches = difflib.get_close_matches(q_raw, choices, n=1, cutoff=0.35)
        if best_matches:
            matched_str = best_matches[0]
            matched_product = mapping[matched_str.lower()]
            corrected_term = f"{matched_product['brand']} {matched_product['name']}"
            
            did_you_mean = corrected_term if q_lower != corrected_term.lower() else None
            return matched_product, did_you_mean

        return None, None

    def _rank_by_similarity(self, source_idx: int, candidates: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if not candidates:
            return []
        source_vec = self.tfidf_matrix[source_idx]
        candidate_indices = [c["_id"] for c in candidates]
        sims = cosine_similarity(source_vec, self.tfidf_matrix[candidate_indices])[0]
        ranked = sorted(zip(candidates, sims), key=lambda x: x[1], reverse=True)
        return [{**c, "similarity": round(float(s), 4)} for c, s in ranked]

    def _generate_explanation(self, source: Dict[str, Any], candidate: Dict[str, Any], similarity: float) -> Dict[str, Any]:
        """Generates a human-readable explanation in INR (₹) describing why this is a suitable dupe."""
        src_price = source.get("price_inr", 0)
        cand_price = candidate.get("price_inr", 0)
        savings_pct = 0
        savings_rupees = 0
        if src_price > 0 and cand_price < src_price:
            savings_rupees = src_price - cand_price
            savings_pct = round((savings_rupees / src_price) * 100)

        # Extract shared active ingredient keywords
        shared_actives = []
        for active in KEY_ACTIVES:
            if active in source.get("ingredients", "").lower() and active in candidate.get("ingredients", "").lower():
                shared_actives.append(active.title())

        # Shared skin concerns
        src_concerns = set(source.get("concerns", []))
        cand_concerns = set(candidate.get("concerns", []))
        shared_concerns = list(src_concerns.intersection(cand_concerns))

        # Build readable explanation sentence in INR (₹)
        match_pct = round(similarity * 100)
        active_str = ", ".join(shared_actives[:2]) if shared_actives else "key hydrating & active ingredients"
        concern_str = f" for {shared_concerns[0]}" if shared_concerns else ""

        if savings_pct > 0:
            reasoning = f"Saves {savings_pct}% (₹{savings_rupees:,}) vs {source['brand']} with a {match_pct}% ingredient match powered by {active_str}{concern_str}."
        else:
            reasoning = f"Offers a {match_pct}% formula match with key active ingredients ({active_str}){concern_str}."

        return {
            "savings_pct": savings_pct,
            "savings_rupees": savings_rupees,
            "match_pct": match_pct,
            "shared_actives": shared_actives,
            "shared_concerns": shared_concerns,
            "reasoning": reasoning,
            "key_benefits": candidate.get("key_benefits", "")
        }

    def get_suggestions(self, query: str, limit: int = 6) -> List[Dict[str, str]]:
        """Returns autocomplete suggestions for search input."""
        q = query.strip().lower()
        if not q:
            return []

        suggestions = []
        seen = set()

        # Match Brands
        for p in self.products:
            brand = p["brand"]
            if q in brand.lower() and brand not in seen:
                suggestions.append({"label": brand, "type": "Brand"})
                seen.add(brand)

        # Match Products
        for p in self.products:
            full_name = f"{p['brand']} {p['name']}"
            if q in full_name.lower() and full_name not in seen:
                suggestions.append({"label": full_name, "type": "Product"})
                seen.add(full_name)

        # Match Concerns
        for p in self.products:
            for concern in p.get("concerns", []):
                if q in concern.lower() and concern not in seen:
                    suggestions.append({"label": concern, "type": "Skin Concern"})
                    seen.add(concern)

        # Match Ingredients
        common_ingredients = [
            "Niacinamide", "Snail Mucin", "Salicylic Acid", "Ceramides", "Vitamin C",
            "Cica", "Peptides", "Hyaluronic Acid", "Squalane", "Azelaic Acid"
        ]
        for ing in common_ingredients:
            if q in ing.lower() and ing not in seen:
                suggestions.append({"label": ing, "type": "Ingredient"})
                seen.add(ing)

        return suggestions[:limit]

    def find_dupes(self, query: str, top_n: int = TOP_N_RESULTS) -> dict:
        source, did_you_mean = self._find_query_product(query)

        if source is None:
            return {
                "query": query,
                "matched_product": None,
                "results": [],
                "did_you_mean": None,
                "fallback_used": None,
                "message": f"No matching skincare product, brand, concern, or ingredient found for '{query}'.",
            }

        source_idx = source["_id"]
        cluster_id = source["cluster_id"]

        same_cluster = [
            p for p in self.products
            if p["cluster_id"] == cluster_id and p["_id"] != source_idx
        ]

        indian_in_cluster = [p for p in same_cluster if p["origin"] == "Indian"]
        international_in_cluster = [p for p in same_cluster if p["origin"] == "International"]

        fallback_used = "same_cluster_indian"
        results = self._rank_by_similarity(source_idx, indian_in_cluster)

        if not results:
            fallback_used = "same_cluster_international"
            results = self._rank_by_similarity(source_idx, international_in_cluster)

        if not results:
            fallback_used = "global_nearest_neighbor"
            everyone_else = [p for p in self.products if p["_id"] != source_idx]
            ranked_global = self._rank_by_similarity(source_idx, everyone_else)
            indian_global = [r for r in ranked_global if r["origin"] == "Indian"]
            results = indian_global if indian_global else ranked_global

        enriched_results = []
        for r in results[:top_n]:
            sim = r.get("similarity", 0.8)
            explanation = self._generate_explanation(source, r, sim)
            item = {k: v for k, v in r.items() if k != "_id"}
            item["explanation"] = explanation
            enriched_results.append(item)

        return {
            "query": query,
            "matched_product": {k: v for k, v in source.items() if k != "_id"},
            "results": enriched_results,
            "did_you_mean": did_you_mean,
            "fallback_used": fallback_used,
            "message": None,
        }


# Singleton instance
engine = DupeEngine()

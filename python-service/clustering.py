"""
clustering.py
--------------
Search and dupe matching for Dermadupe.

Search: a query is resolved to one product, or to a list (a brand, product
type, skin type, concern or ingredient). Typos are corrected word by word; if
any word can't be recognised the search returns nothing rather than guessing.

Dupes: a product's dupes are the same product type, cheaper, and at least
MIN_SIMILARITY alike by cosine similarity of their TF-IDF ingredient vectors.
Indian products come first; International ones appear only if no Indian
product qualifies.

K-means groups products into ingredient families. It describes results
("same_family") and never hides them.
"""

import difflib
import json
import re
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_products.json"
N_CLUSTERS = 7
TOP_N_RESULTS = 4
# Below ~0.30 the overlap in this dataset is generic (glycerin, hyaluronic acid).
MIN_SIMILARITY = 0.30
TYPO_CUTOFF = 0.75

# Different names for the same ingredient, so they count as a match.
INGREDIENT_SYNONYMS = [
    ("snail secretion filtrate", "snail mucin"),
    ("sodium hyaluronate", "hyaluronic acid"),
    ("ascorbic acid", "vitamin c"),
    ("tocopherol", "vitamin e"),
    ("provitamin b5", "panthenol"),
    ("centella asiatica", "cica"),
    ("ceramides", "ceramide"),
    ("peptides", "peptide"),
]
# Multi-word ingredients kept as one term. Without this, "vitamin c" and
# "vitamin e" both reduce to "vitamin".
INGREDIENT_PHRASES = [
    "snail mucin", "vitamin c", "vitamin e", "green tea", "zinc oxide",
    "titanium dioxide", "zinc pca", "alpha arbutin", "witch hazel",
]
FILLER_INGREDIENTS = ["water", "extract", "complex", "and", "of"]

# Shown in "why it's a match".
KEY_ACTIVES = [
    "snail mucin", "niacinamide", "hyaluronic acid", "vitamin c", "salicylic acid",
    "glycolic acid", "azelaic acid", "tranexamic acid", "ferulic acid", "kojic acid",
    "alpha arbutin", "ceramide", "peptide", "cica", "madecassoside", "green tea",
    "squalane", "shea butter", "panthenol", "allantoin", "vitamin e", "zinc pca",
    "zinc oxide", "titanium dioxide", "avobenzone", "homosalate", "octisalate",
    "octocrylene",
]
SUGGESTED_INGREDIENTS = [
    "Niacinamide", "Snail Mucin", "Salicylic Acid", "Ceramide", "Vitamin C", "Cica",
    "Peptide", "Hyaluronic Acid", "Squalane", "Azelaic Acid", "Green Tea",
]

CATEGORY_TERMS = {
    "Serums": ["serum", "face serum"],
    "Moisturizers": ["moisturizer", "moisturiser", "cream", "face cream"],
    "Sunscreens": ["sunscreen", "spf", "spf 50", "sunscreen spf 50", "sun protection"],
    "Cleansers": ["cleanser", "face wash", "facial wash"],
    "Toners": ["toner"],
    "Exfoliants": ["exfoliant", "exfoliator", "peel"],
    "Essences": ["essence"],
    "Lip": ["lip", "lip care", "lip balm", "lip mask"],
}
# Essences are used like serums, so they can be dupes of each other.
CATEGORY_GROUP = {"Essences": "Serums"}

# Words too common to identify a brand or product alone.
GENERIC_WORDS = {"skin", "the", "co", "and", "key", "to", "at", "of", "for", "in", "with", "a"}


def normalize(text: str) -> str:
    """Lowercase, drop accents and apostrophes, and turn punctuation into spaces."""
    text = unicodedata.normalize("NFKD", text.lower().replace("&", " and "))
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"['\u2018\u2019]", "", text)
    return " ".join(re.sub(r"[^a-z0-9]+", " ", text).split())


def normalize_ingredients(text: str) -> str:
    text = normalize(text)
    for name, canonical in INGREDIENT_SYNONYMS:
        text = re.sub(rf"\b{name}\b", canonical, text)
    return text


def ingredient_terms(text: str) -> str:
    """Text handed to TF-IDF, with multi-word ingredients joined by underscores."""
    text = normalize_ingredients(text)
    for phrase in INGREDIENT_PHRASES:
        text = re.sub(rf"\b{phrase}\b", phrase.replace(" ", "_"), text)
    return re.sub(r"\b([a-z]+) (acid|oil|butter)\b", r"\1_\2", text)


def has_phrase(phrase: str, text: str) -> bool:
    return f" {phrase} " in f" {text} "


def singular(word: str) -> str:
    return word[:-1] if len(word) > 3 and word.endswith("s") and not word.endswith("ss") else word


def match_label(similarity: float) -> str:
    if similarity >= 0.8:
        return "Close match"
    if similarity >= 0.5:
        return "Good match"
    return "Partial match"


class DupeEngine:
    """Holds the product data, fitted TF-IDF and K-means models, and search logic."""

    def __init__(self, data_path: Path = DATA_PATH, n_clusters: int = N_CLUSTERS):
        self.products = self._load_products(data_path)
        vectorizer = TfidfVectorizer(
            preprocessor=ingredient_terms,
            token_pattern=r"(?u)\b[^\W\d]\w*\b",  # keeps "b5", drops bare percentages
            stop_words=FILLER_INGREDIENTS,
        )
        matrix = vectorizer.fit_transform([p["ingredients"] for p in self.products])
        self.similarity = cosine_similarity(matrix)

        k = min(n_clusters, len(self.products))
        labels = KMeans(n_clusters=k, random_state=42, n_init=10).fit_predict(matrix)
        for product, label in zip(self.products, labels):
            product["cluster_id"] = int(label)

        self._index = [
            {
                "brand": normalize(p["brand"]),
                "name": normalize(p["name"]),
                "full": normalize(f"{p['brand']} {p['name']}"),
                "concerns": [normalize(c) for c in p["concerns"]],
                "skin_types": [normalize(s) for s in p["skin_types"]],
                "ingredients": normalize_ingredients(p["ingredients"]),
            }
            for p in self.products
        ]
        self._vocabulary = self._build_vocabulary()

    @staticmethod
    def _load_products(path: Path) -> List[Dict[str, Any]]:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        for i, p in enumerate(data):
            p["_id"] = i
            p["slug"] = normalize(f"{p['brand']} {p['name']}").replace(" ", "-")
            p.setdefault("concerns", [])
            p.setdefault("skin_types", [])
            p.setdefault("key_benefits", "")
        return data

    def _build_vocabulary(self) -> List[str]:
        """Every word a search can recognise; typos are corrected to these."""
        words = set()
        for item in self._index:
            for text in [item["full"], item["ingredients"], *item["concerns"], *item["skin_types"]]:
                words.update(text.split())
        for terms in CATEGORY_TERMS.values():
            words.update(" ".join(terms).split())
        return sorted(words)

    @staticmethod
    def public(product: Dict[str, Any]) -> Dict[str, Any]:
        return {k: v for k, v in product.items() if k != "_id"}

    # ---- search ---------------------------------------------------------

    def _where(self, test) -> List[Dict[str, Any]]:
        return [p for p, item in zip(self.products, self._index) if test(item)]

    def _resolve(self, q: str) -> Optional[Tuple[str, str, List[Dict[str, Any]]]]:
        """Resolve a normalized query to (match_type, label, products)."""
        words = q.split()
        if len(q) < 2 or all(w in GENERIC_WORDS for w in words):
            return None

        exact = self._where(lambda i: q in (i["full"], i["name"]))
        if exact:
            return "product", self._full_name(exact[0]), exact[:1]

        brand = self._where(lambda i: set(words) <= set(i["brand"].split()))
        if brand:
            return "brand", brand[0]["brand"], [p for p in brand if p["brand"] == brand[0]["brand"]]

        skin = q[:-5] if q.endswith(" skin") else q
        found = self._where(lambda i: skin in i["skin_types"])
        if found:
            return "skin_type", f"{skin.title()} skin", found

        for category, terms in CATEGORY_TERMS.items():
            if q in terms or singular(q) in terms:
                return "category", category, [p for p in self.products if p["category"] == category]

        found = self._where(lambda i: any(has_phrase(q, c) for c in i["concerns"]))
        if found:
            labels = {c for p in found for c in p["concerns"] if has_phrase(q, normalize(c))}
            return "concern", labels.pop() if len(labels) == 1 else q.title(), found

        ingredient = normalize_ingredients(q)
        found = self._where(lambda i: has_phrase(ingredient, i["ingredients"]))
        if found:
            # Products named after the ingredient are the most relevant.
            found.sort(key=lambda p: not has_phrase(singular(q), self._index[p["_id"]]["full"]))
            return "ingredient", q.title(), found

        found = self._where(lambda i: set(words) <= set(i["full"].split()))
        if len(found) == 1:
            return "product", self._full_name(found[0]), found
        if found:
            return "products", q.title(), found
        return None

    def _correct(self, q: str) -> Optional[str]:
        """Fix typos word by word. None if any word can't be recognised."""
        corrected = []
        for word in q.split():
            if word in self._vocabulary:
                corrected.append(word)
                continue
            # Typos rarely change the first letter; without this "olay" becomes "play".
            options = [w for w in self._vocabulary if w[0] == word[0]]
            close = difflib.get_close_matches(word, options, n=1, cutoff=TYPO_CUTOFF)
            # Short words resemble too many others to correct safely.
            if len(word) < 5 or not close:
                return None
            corrected.append(close[0])
        return " ".join(corrected)

    @staticmethod
    def _full_name(product: Dict[str, Any]) -> str:
        if normalize(product["name"]).startswith(normalize(product["brand"])):
            return product["name"]
        return f"{product['brand']} {product['name']}"

    def find_dupes(self, query: str, top_n: int = TOP_N_RESULTS) -> Dict[str, Any]:
        q = normalize(query)
        match, did_you_mean = self._resolve(q), None
        if match is None:
            corrected = self._correct(q)
            if corrected and corrected != q:
                match = self._resolve(corrected)
                did_you_mean = match[1] if match else None

        response = {
            "query": query,
            "match_type": None,
            "label": None,
            "matched_product": None,
            "results": [],
            "groups": [],
            "did_you_mean": did_you_mean,
            "fallback_used": None,
            "message": None,
        }
        if match is None:
            response["message"] = f"We don't have anything matching '{query}' yet."
            return response

        match_type, label, products = match
        response.update(match_type=match_type, label=label)

        if match_type == "product":
            source = products[0]
            response["matched_product"] = self.public(source)
            response["results"] = self.dupes_for(source, top_n)
            if not response["results"]:
                response["message"] = self.no_dupe_message(source)
            elif response["results"][0]["origin"] == "Indian":
                response["fallback_used"] = "indian_match"
            else:
                response["fallback_used"] = "international_match"
        elif match_type == "brand":
            groups = [{"product": self.public(p), "dupes": self.dupes_for(p, top_n)} for p in products]
            response["groups"] = sorted(groups, key=lambda g: not g["dupes"])  # dupes first
            response["results"] = [self.public(p) for p in products]
        else:
            # sorted() is stable, so relevance order is kept within each origin.
            ordered = sorted(products, key=lambda p: p["origin"] != "Indian")
            response["results"] = [self.public(p) for p in ordered]
        return response

    # ---- dupes ----------------------------------------------------------

    def dupes_for(self, source: Dict[str, Any], top_n: int = TOP_N_RESULTS) -> List[Dict[str, Any]]:
        def group(p):
            return CATEGORY_GROUP.get(p["category"], p["category"])

        scored = [
            (p, round(float(self.similarity[source["_id"], p["_id"]]), 4))
            for p in self.products
            if p["_id"] != source["_id"]
            and group(p) == group(source)
            and p["price_inr"] < source["price_inr"]
        ]
        scored = [(p, s) for p, s in scored if s >= MIN_SIMILARITY]
        indian = [(p, s) for p, s in scored if p["origin"] == "Indian"]
        ranked = sorted(indian or scored, key=lambda x: (-x[1], x[0]["price_inr"]))
        return [
            {**self.public(p), "similarity": s, "explanation": self._explain(source, p, s)}
            for p, s in ranked[:top_n]
        ]

    def no_dupe_message(self, source: Dict[str, Any]) -> str:
        return (
            f"We haven't found a close enough dupe for {self._full_name(source)} yet. We only show "
            "cheaper products of the same type with similar ingredients."
        )

    def _explain(self, source: Dict[str, Any], dupe: Dict[str, Any], similarity: float) -> Dict[str, Any]:
        a, b = self._index[source["_id"]], self._index[dupe["_id"]]
        shared_actives = [
            x.title() for x in KEY_ACTIVES
            if has_phrase(x, a["ingredients"]) and has_phrase(x, b["ingredients"])
        ]
        shared_concerns = [c for c in source["concerns"] if c in dupe["concerns"]]
        savings = source["price_inr"] - dupe["price_inr"]
        savings_pct = round(savings / source["price_inr"] * 100)

        reasoning = f"Costs ₹{savings:,} less than {source['brand']}"
        if shared_actives:
            reasoning += f" and shares {', '.join(shared_actives[:3])}"
        reasoning += "."
        if shared_concerns:
            reasoning += f" Both are for {shared_concerns[0].lower()}."

        return {
            "savings_pct": savings_pct,
            "savings_rupees": savings,
            "match_pct": round(similarity * 100),
            "match_label": match_label(similarity),
            "same_family": source["cluster_id"] == dupe["cluster_id"],
            "shared_actives": shared_actives,
            "shared_concerns": shared_concerns,
            "reasoning": reasoning,
            "key_benefits": dupe["key_benefits"],
        }

    # ---- catalogue ------------------------------------------------------

    def get_product(self, slug: str) -> Optional[Dict[str, Any]]:
        return next((p for p in self.products if p["slug"] == slug), None)

    def get_suggestions(self, query: str, limit: int = 6) -> List[Dict[str, str]]:
        q = normalize(query)
        if not q:
            return []
        options = (
            [(p["brand"], "Brand") for p in self.products]
            + [(self._full_name(p), "Product") for p in self.products]
            + [(c, "Skin Concern") for p in self.products for c in p["concerns"]]
            + [(i, "Ingredient") for i in SUGGESTED_INGREDIENTS]
        )
        # Match from the start of a word: "ros" finds "Rosa", not "Microsphere".
        matches = [o for o in dict.fromkeys(options) if f" {q}" in f" {normalize(o[0])}"]
        return [{"label": label, "type": kind} for label, kind in matches[:limit]]


# Singleton instance
engine = DupeEngine()

"""
clustering.py
--------------
Search and dupe matching for Dermadupe.

Search: a query is resolved to one product, or to a list (a brand, product
type, skin type, concern, ingredient, or any mix of them such as "sunscreen for
oily skin under 500"). Typos are corrected word by word; if any word can't be
recognised the search returns nothing rather than guessing.

Dupes: a product's dupes are the same product type, cheaper, for at least one of
the same concerns, and at least MIN_SIMILARITY alike by cosine similarity of
their TF-IDF ingredient vectors.
Indian products come first; International ones appear only if no Indian
product qualifies. If there are few Indian dupes, "alternatives" adds cheaper
Indian products of the same type that treat the same concerns, labelled
separately because their ingredients differ.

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
# Dupes scoring under half the best one only share filler next to a real match.
RELATIVE_CUTOFF = 0.5
TYPO_CUTOFF = 0.75
SHORT_WORD_CUTOFF = 0.8  # up to 6 letters; otherwise "chanel" becomes "changer"

# Different names for the same ingredient, so they count as a match.
INGREDIENT_SYNONYMS = [
    ("snail secretion filtrate", "snail mucin"),
    ("sodium hyaluronate", "hyaluronic acid"),
    ("ascorbic acid", "vitamin c"),
    ("tocopherol", "vitamin e"),
    ("tocopheryl acetate", "vitamin e"),
    ("(?:pro)?vitamin b5", "panthenol"),
    ("centella asiatica", "cica"),
    ("gotukola", "cica"),
    ("camellia sinensis", "green tea"),
    ("ceramides", "ceramide"),
    # palmitoyl tripeptide-1, oligopeptide-68, acetyl hexapeptide-8...
    (r"(?:palmitoyl |acetyl )?[a-z]*peptides?(?: \d+)?", "peptide"),
    ("houttuynia cordata", "heartleaf"),
    ("aloe (?:vera|barbadensis)", "aloe"),
    ("butyl methoxydibenzoylmethane", "avobenzone"),
    ("ethylhexyl methoxycinnamate", "octinoxate"),
    # "sunflower seed oil" and "jojoba seed oil" must not match on "seed oil".
    ("(?:seed|kernel|fruit|flower|root) (oil|butter)", r"\1"),
    # A processing step, not an ingredient.
    ("hydroly[sz]ed", ""),
]
# Multi-word ingredients kept as one term. Without this, "vitamin c" and
# "vitamin e" both reduce to "vitamin".
INGREDIENT_PHRASES = [
    "snail mucin", "vitamin c", "vitamin e", "green tea", "zinc oxide",
    "titanium dioxide", "zinc pca", "alpha arbutin", "witch hazel", "amino acids",
    "caprylic capric triglyceride", "caprylic capric glycerides", "butylene glycol",
    "wheat protein", "rice protein",
    # Shampoo and conditioner bases. As single words ("sodium", "lauroyl") they would
    # make every shampoo look alike.
    "cocamidopropyl betaine", "decyl glucoside", "cocamide mea", "olefin sulfonate",
    "sodium cocoyl isethionate", "sodium lauroyl methyl isethionate", "sodium lauroyl sarcosinate",
    "sodium methyl cocoyl taurate", "sodium lauryl sulfoacetate", "sodium lauroyl glutamate",
    "piroctone olamine", "behentrimonium chloride", "cetearyl alcohol",
    "brassicamidopropyl dimethylamine",
]
FILLER_INGREDIENTS = ["water", "extract", "complex", "and", "of"]

# Shown in "why it's a match".
KEY_ACTIVES = [
    "snail mucin", "niacinamide", "hyaluronic acid", "vitamin c", "salicylic acid",
    "glycolic acid", "lactic acid", "azelaic acid", "tranexamic acid", "ferulic acid", "kojic acid",
    "alpha arbutin", "ceramide", "peptide", "cica", "madecassoside", "heartleaf", "green tea",
    "squalane", "shea butter", "panthenol", "allantoin", "vitamin e", "zinc pca",
    "zinc oxide", "titanium dioxide", "avobenzone", "homosalate", "octisalate",
    "octocrylene", "octinoxate", "kaolin", "bentonite", "maleic acid", "piroctone olamine",
    "rosemary", "caffeine", "keratin", "rice water", "jojoba oil", "coconut oil",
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
    "Exfoliants": ["exfoliant", "exfoliator"],
    # Rinse-off peels are far stronger than leave-on exfoliants, so the two are never dupes.
    "Peels": ["peel", "face peel", "chemical peel", "peeling solution"],
    "Essences": ["essence"],
    "Lip": ["lip", "lip care", "lip balm", "lip mask", "lip oil"],
    "Foundation": ["foundation", "skin tint", "bb cream", "tinted moisturizer", "makeup", "make up"],
    "Clay Masks": ["clay mask", "clay", "face pack", "mud mask", "face mask"],
    "Sheet Masks": ["sheet mask", "face mask"],
    "Shampoo": ["shampoo"],
    "Conditioner": ["conditioner", "hair mask"],
}
# Essences are used like serums, so they can be dupes of each other.
CATEGORY_GROUP = {"Essences": "Serums"}
# Everyday words for concerns and what the dataset calls them.
CONCERN_SYNONYMS = {
    "pimple": "acne", "pimples": "acne", "pigmentation": "hyperpigmentation",
    "dark spot": "hyperpigmentation", "dark spots": "hyperpigmentation",
    "wrinkle": "anti aging", "wrinkles": "anti aging", "fine lines": "anti aging",
    "pores": "pore care", "open pores": "pore care", "dull skin": "dullness",
    "hairfall": "hair fall", "frizzy hair": "frizz", "damaged hair": "damage repair",
    "oily hair": "oily scalp",
}

# Words too common to identify a brand or product alone.
GENERIC_WORDS = {"skin", "the", "co", "and", "key", "to", "at", "of", "for", "in", "with", "a"}
# Words in brand names that people also search for on their own, such as "makeup" (Milk Makeup).
COMMON_BRAND_WORDS = GENERIC_WORDS | {"makeup", "milk", "by", "cosmetics"}
# Removed from a search before matching: "cheap alternative to laneige lip mask".
REQUEST_WORDS = re.compile(
    r"\b(dupes?|(?:alternatives?|similar) (?:to|for|of)|alternatives?|cheap(?:er|est)?|affordable|best)\b"
)
BUDGET = re.compile(r"\b(?:under|below|within|upto|up to|less than) (?:rs |inr )?(\d+)(?: rs| inr| rupees)?\b")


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


def split_query(query: str) -> Tuple[str, Optional[int]]:
    """Normalize a query and separate its budget: "Serum under ₹1,000" -> ("serum", 1000)."""
    q = normalize(re.sub(r"(?<=\d),(?=\d)", "", query))
    budget = BUDGET.search(q)
    if budget:
        q = q.replace(budget[0], " ")
    q = " ".join(REQUEST_WORDS.sub(" ", q).split())
    return re.sub(r"^(?:for|of|to)\b|\b(?:for|of|to)$", "", q).strip(), int(budget[1]) if budget else None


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
        words.update(" ".join(CONCERN_SYNONYMS).split())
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

        brand = self._where(lambda i: q == i["brand"])
        if not brand and not COMMON_BRAND_WORDS.issuperset(words):
            brand = self._where(lambda i: set(words) <= set(i["brand"].split()))
        if brand:
            names = {p["brand"] for p in brand}  # "fenty" covers Fenty Skin, Beauty and Hair
            return "brand", names.pop() if len(names) == 1 else q.title(), brand

        skin = q[:-5] if q.endswith(" skin") else q
        found = self._where(lambda i: skin in i["skin_types"])
        if found:
            return "skin_type", f"{skin.title()} skin", found

        categories = self._categories(q)
        if categories:
            found = [p for p in self.products if p["category"] in categories]
            return "category", " & ".join(categories), found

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

        named = self._where(lambda i: set(words) <= set(i["full"].split()))
        found, mentions_brand = self._by_facets(words)
        if found and not (mentions_brand and len(named) == 1):
            found.sort(key=lambda p: p not in named)
            return "products", q.title(), found

        found = named
        if len(found) == 1:
            return "product", self._full_name(found[0]), found
        if found:
            return "products", q.title(), found
        return None

    @staticmethod
    def _categories(phrase: str) -> List[str]:
        """Product types a phrase names; "face mask" means both clay and sheet masks."""
        return [c for c, terms in CATEGORY_TERMS.items() if phrase in terms or singular(phrase) in terms]

    def _facet(self, phrase: str) -> Optional[set]:
        """Ids of the products a phrase describes by type, skin type, concern or ingredient."""
        groups = {CATEGORY_GROUP.get(c, c) for c in self._categories(phrase)}
        if groups:
            return {
                p["_id"] for p in self.products
                if CATEGORY_GROUP.get(p["category"], p["category"]) in groups
            }
        skin = phrase[:-5] if phrase.endswith(" skin") else phrase
        concern = CONCERN_SYNONYMS.get(phrase, phrase)
        ingredient = normalize_ingredients(phrase)
        tests = [
            lambda i: skin in i["skin_types"],
            lambda i: any(has_phrase(concern, c) for c in i["concerns"]),
            lambda i: has_phrase(ingredient, i["ingredients"]),
        ]
        for test in tests:
            found = {p["_id"] for p in self._where(test)}
            if found:
                return found
        return None

    def _by_facets(self, words: List[str]) -> Tuple[List[Dict[str, Any]], bool]:
        """Products fitting every part of a mixed query, and whether it named a brand.

        Returns no products if any part isn't understood.
        """
        ids, mentions_brand, start = {p["_id"] for p in self.products}, False, 0
        while start < len(words):
            for end in range(min(len(words), start + 4), start, -1):  # longest phrase first
                phrase = " ".join(words[start:end])
                if phrase in GENERIC_WORDS:
                    break
                brand = {p["_id"] for p in self._where(lambda i: phrase == i["brand"] or (
                    phrase in i["brand"].split() and phrase not in GENERIC_WORDS))}
                found = brand or self._facet(phrase)
                if found:
                    ids &= found
                    mentions_brand = mentions_brand or bool(brand)
                    break
            else:
                return [], mentions_brand
            start = end
        return [p for p in self.products if p["_id"] in ids], mentions_brand

    def _correct(self, q: str) -> Optional[str]:
        """Fix typos word by word. None if any word can't be recognised."""
        corrected = []
        for word in q.split():
            if word in self._vocabulary or word in GENERIC_WORDS:
                corrected.append(word)
                continue
            # Typos rarely change the first letter; without this "olay" becomes "play".
            options = [w for w in self._vocabulary if w[0] == word[0]]
            cutoff = SHORT_WORD_CUTOFF if len(word) <= 6 else TYPO_CUTOFF
            close = difflib.get_close_matches(word, options, n=1, cutoff=cutoff)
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
        q, budget = split_query(query)
        match, did_you_mean = self._resolve(q), None
        if not q and budget:
            match = "products", "All products", self.products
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
            "alternatives": [],
            "groups": [],
            "did_you_mean": did_you_mean,
            "fallback_used": None,
            "message": None,
        }
        if match is None:
            response["message"] = f"We don't have anything matching '{query}' yet."
            return response

        match_type, label, products = match
        if budget and match_type != "product":
            products = [p for p in products if p["price_inr"] <= budget]
            label = f"{label} under ₹{budget:,}"
            match_type = "products" if match_type == "brand" else match_type
            if not products:
                response["message"] = f"Nothing in our list matches '{query}' at that price."
        response.update(match_type=match_type, label=label)

        if match_type == "product":
            source = products[0]
            response["matched_product"] = self.public(source)
            response["results"], response["alternatives"] = self.matches_for(source, top_n, budget)
            if not response["results"]:
                response["message"] = self.no_dupe_message(source)
            elif response["results"][0]["origin"] == "Indian":
                response["fallback_used"] = "indian_match"
            else:
                response["fallback_used"] = "international_match"
        elif match_type == "brand":
            groups = []
            for p in products:
                dupes, alternatives = self.matches_for(p, top_n)
                groups.append({"product": self.public(p), "dupes": dupes, "alternatives": alternatives})
            response["groups"] = sorted(groups, key=lambda g: not g["dupes"])  # dupes first
            response["results"] = [self.public(p) for p in products]
        else:
            # sorted() is stable, so relevance order is kept within each origin.
            ordered = sorted(products, key=lambda p: p["origin"] != "Indian")
            response["results"] = [self.public(p) for p in ordered]
        return response

    # ---- dupes ----------------------------------------------------------

    def _cheaper_same_type(self, source: Dict[str, Any], budget: Optional[int]):
        """(product, similarity) for every cheaper product of the same type."""
        def group(p):
            return CATEGORY_GROUP.get(p["category"], p["category"])

        limit = source["price_inr"] - 1 if budget is None else min(budget, source["price_inr"] - 1)
        return [
            (p, round(float(self.similarity[source["_id"], p["_id"]]), 4))
            for p in self.products
            if p["_id"] != source["_id"] and group(p) == group(source) and p["price_inr"] <= limit
        ]

    def _present(self, source: Dict[str, Any], scored) -> List[Dict[str, Any]]:
        return [
            {**self.public(p), "similarity": s, "explanation": self._explain(source, p, s)}
            for p, s in scored
        ]

    def dupes_for(self, source: Dict[str, Any], top_n: int = TOP_N_RESULTS,
                  budget: Optional[int] = None) -> List[Dict[str, Any]]:
        # Sharing a base isn't enough: an anti-dandruff shampoo is no dupe of a hair fall one.
        scored = [
            (p, s) for p, s in self._cheaper_same_type(source, budget)
            if s >= MIN_SIMILARITY and set(p["concerns"]) & set(source["concerns"])
        ]
        indian = [(p, s) for p, s in scored if p["origin"] == "Indian"]
        ranked = sorted(indian or scored, key=lambda x: (-x[1], x[0]["price_inr"]))
        ranked = [(p, s) for p, s in ranked if s >= ranked[0][1] * RELATIVE_CUTOFF]
        return self._present(source, ranked[:top_n])

    def alternatives_for(self, source: Dict[str, Any], top_n: int = TOP_N_RESULTS,
                         budget: Optional[int] = None) -> List[Dict[str, Any]]:
        """Cheaper Indian products of the same type for the same concerns, closest first."""
        def shared_concerns(p):
            return len(set(p["concerns"]) & set(source["concerns"]))

        options = [
            (p, s) for p, s in self._cheaper_same_type(source, budget)
            if p["origin"] == "Indian" and shared_concerns(p)
        ]
        options.sort(key=lambda x: (-shared_concerns(x[0]), -x[1], x[0]["price_inr"]))
        return self._present(source, options[:top_n])

    def matches_for(self, source: Dict[str, Any], top_n: int = TOP_N_RESULTS,
                    budget: Optional[int] = None) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """(dupes, alternatives), with enough alternatives to offer top_n Indian products in all."""
        dupes = self.dupes_for(source, top_n, budget)
        found = {d["slug"] for d in dupes if d["origin"] == "Indian"}
        alternatives = self.alternatives_for(source, top_n, budget)
        return dupes, [a for a in alternatives if a["slug"] not in found][:top_n - len(found)]

    def no_dupe_message(self, source: Dict[str, Any]) -> str:
        return (
            f"We haven't found a close enough dupe for {self._full_name(source)} yet. A dupe has to be "
            "cheaper, the same type of product, for the same concern, and similar in ingredients."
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
            [(c, "Product Type") for c in CATEGORY_TERMS]
            + [(p["brand"], "Brand") for p in self.products]
            + [(self._full_name(p), "Product") for p in self.products]
            + [(c, "Skin Concern") for p in self.products for c in p["concerns"]]
            + [(i, "Ingredient") for i in SUGGESTED_INGREDIENTS]
        )
        # Match from the start of a word: "ros" finds "Rosa", not "Microsphere".
        matches = [o for o in dict.fromkeys(options) if f" {q}" in f" {normalize(o[0])}"]
        return [{"label": label, "type": kind} for label, kind in matches[:limit]]


# Singleton instance
engine = DupeEngine()

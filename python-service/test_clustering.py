"""Tests for search, dupe matching and the API, run against the real dataset."""

import pytest
from fastapi.testclient import TestClient

from clustering import CATEGORY_GROUP, MIN_SIMILARITY, TOP_N_RESULTS, engine
from export_catalogue import OUTPUT, render
from main import app

client = TestClient(app)


def names(products):
    return [f"{p['brand']} {p['name']}" for p in products]


def product(full_name):
    return next(p for p in engine.products if f"{p['brand']} {p['name']}" == full_name)


# ---- dupes ---------------------------------------------------------------

def test_every_dupe_is_same_type_cheaper_and_similar():
    for source in engine.products:
        for dupe in engine.dupes_for(source):
            group = CATEGORY_GROUP.get(source["category"], source["category"])
            assert CATEGORY_GROUP.get(dupe["category"], dupe["category"]) == group
            assert dupe["price_inr"] < source["price_inr"]
            assert dupe["similarity"] >= MIN_SIMILARITY
            assert set(dupe["concerns"]) & set(source["concerns"])
            assert dupe["slug"] != source["slug"]


def test_dupes_are_sorted_and_indian_first():
    for source in engine.products:
        dupes = engine.dupes_for(source)
        scores = [d["similarity"] for d in dupes]
        assert scores == sorted(scores, reverse=True)
        assert len({d["origin"] for d in dupes}) <= 1


def test_rhode_barrier_cream_finds_dot_and_key():
    dupes = engine.dupes_for(product("Rhode Skin Barrier Restore Cream"))
    assert names(dupes)[0] == "Dot & Key Barrier Repair Face Cream"


def test_no_close_dupe_explains_itself():
    result = engine.find_dupes("Tatcha The Water Cream")
    assert result["matched_product"]["brand"] == "Tatcha"
    assert result["results"] == []
    assert "close enough dupe" in result["message"]


def test_alternatives_fill_up_the_indian_options():
    for source in engine.products:
        dupes, alternatives = engine.matches_for(source)
        indian = [d for d in dupes if d["origin"] == "Indian"]
        assert len(indian) + len(alternatives) <= TOP_N_RESULTS
        assert not {d["slug"] for d in dupes} & {a["slug"] for a in alternatives}
        for a in alternatives:
            assert a["origin"] == "Indian"
            assert a["price_inr"] < source["price_inr"]
            assert set(a["concerns"]) & set(source["concerns"])
        if source["origin"] == "International":
            assert dupes or alternatives, source["name"]


def test_peels_are_never_dupes_of_leave_on_exfoliants():
    source = product("Paula's Choice Skin Perfecting 2% BHA Liquid Exfoliant")
    assert all(p["category"] == "Exfoliants" for p in sum(engine.matches_for(source), []))


def test_ingredient_names_are_matched_across_naming_styles():
    rhode = product("Rhode Skin Peptide Glazing Fluid")
    minimalist = product("Minimalist Multi-Peptides 10% Face Serum")  # palmitoyl tripeptide-1
    assert "Peptide" in engine._explain(rhode, minimalist, 0.5)["shared_actives"]


def test_vitamin_c_and_e_are_different_ingredients():
    a = product("Plum 15% Vitamin C Glow Serum")
    b = product("Simple (India) Kind to Skin Hydrating Light Moisturiser")  # vitamin E
    assert "Vitamin C" not in engine._explain(a, b, 0.5)["shared_actives"]
    assert engine.similarity[a["_id"], b["_id"]] < 0.1


# ---- search --------------------------------------------------------------

@pytest.mark.parametrize("query, match_type, label", [
    ("Laneige Lip Sleeping Mask", "product", "Laneige Lip Sleeping Mask"),
    ("laneige lip mask", "product", "Laneige Lip Sleeping Mask"),
    ("Rhode Skin", "brand", "Rhode Skin"),
    ("rhode", "brand", "Rhode Skin"),
    ("kiehls", "brand", "Kiehl's"),
    ("Kiehl’s", "brand", "Kiehl's"),
    ("dot and key", "brand", "Dot & Key"),
    ("simple", "brand", "Simple (India)"),
    ("moisturiser", "category", "Moisturizers"),
    ("bb cream", "category", "Foundation"),
    ("face pack", "category", "Clay Masks"),
    ("face mask", "category", "Clay Masks & Sheet Masks"),
    ("shampoos", "category", "Shampoo"),
    ("fenty", "brand", "Fenty"),
    ("kylie", "brand", "Kylie"),
    ("kay beauty", "brand", "Kay Beauty"),
    ("milk makeup", "brand", "Milk Makeup"),
    ("makeup", "category", "Foundation"),
    ("oily skin", "skin_type", "Oily skin"),
    ("hyperpigmentation", "concern", "Hyperpigmentation"),
    ("snail mucin", "ingredient", "Snail Mucin"),
])
def test_query_types(query, match_type, label):
    result = engine.find_dupes(query)
    assert (result["match_type"], result["label"]) == (match_type, label)


@pytest.mark.parametrize("query, corrected", [
    ("Laniege", "Laneige"),
    ("nicinamide", "Niacinamide"),
    ("salycilic acid", "Salicylic Acid"),
])
def test_typos_are_corrected(query, corrected):
    assert engine.find_dupes(query)["did_you_mean"] == corrected


@pytest.mark.parametrize("query", [
    "iphone", "chanel", "dior lipstick", "la mer cream", "toothpaste", "olay",
    "estee lauder night repair serum", "a", "the", "skin", "   ", "!!!",
])
def test_unrelated_queries_return_nothing(query):
    result = engine.find_dupes(query)
    assert result["match_type"] is None
    assert result["results"] == []
    assert result["message"]


@pytest.mark.parametrize("query, category, test", [
    ("sunscreen for oily skin under 500", "Sunscreens",
     lambda p: "Oily" in p["skin_types"] and p["price_inr"] <= 500),
    ("vitamin c serum under ₹1,000", "Serums", lambda p: p["price_inr"] <= 1000),
    ("niacinamide serum", "Serums", lambda p: "niacinamide" in p["ingredients"]),
    ("sunscren for dark spots", "Sunscreens", lambda p: "Hyperpigmentation" in p["concerns"]),
])
def test_mixed_queries_apply_every_part(query, category, test):
    result = engine.find_dupes(query)
    assert result["match_type"] == "products"
    assert result["results"]
    assert all(p["category"] == category and test(p) for p in result["results"])


@pytest.mark.parametrize("query, label", [
    ("cheap alternative to laneige lip mask", "Laneige Lip Sleeping Mask"),
    ("rhode barrier cream dupe", "Rhode Skin Barrier Restore Cream"),
    ("minimalist niacinamide", "Minimalist 10% Niacinamide Face Serum"),
])
def test_request_words_are_ignored(query, label):
    result = engine.find_dupes(query)
    assert (result["match_type"], result["label"]) == ("product", label)


def test_budget_limits_every_kind_of_search():
    product_search = engine.find_dupes("cosrx snail 92 cream under 600")
    assert product_search["matched_product"]["name"] == "Advanced Snail 92 All in One Cream"
    assert all(p["price_inr"] <= 600 for p in product_search["results"] + product_search["alternatives"])
    brand_search = engine.find_dupes("minimalist under 400")
    assert brand_search["label"] == "Minimalist under ₹400"
    assert {p["brand"] for p in brand_search["results"]} == {"Minimalist"}
    assert engine.find_dupes("under 300")["results"]
    assert engine.find_dupes("under 1")["message"]


def test_concern_lists_every_fitting_product_indian_first():
    results = engine.find_dupes("Hyperpigmentation")["results"]
    expected = [p for p in engine.products if "Hyperpigmentation" in p["concerns"]]
    assert sorted(names(results)) == sorted(names(expected))
    origins = [p["origin"] for p in results]
    assert origins == sorted(origins, key=lambda o: o != "Indian")


def test_brand_search_groups_products_with_their_dupes():
    groups = engine.find_dupes("Rhode Skin")["groups"]
    assert len(groups) == 3
    assert groups[0]["dupes"] and not groups[-1]["dupes"]  # those with dupes first
    assert all(g["product"]["brand"] == "Rhode Skin" for g in groups)


def test_suggestions_match_word_starts():
    labels = [s["label"] for s in engine.get_suggestions("rho")]
    assert labels[0] == "Rhode Skin"
    assert engine.get_suggestions("") == []


# ---- data ----------------------------------------------------------------

def test_slugs_are_unique():
    assert len({p["slug"] for p in engine.products}) == len(engine.products)


def test_every_product_has_a_photo_and_official_page():
    for p in engine.products:
        assert p["image"].startswith("https://"), p["name"]
        assert p["product_url"].startswith("https://"), p["name"]


def test_stock_is_always_dated():
    for p in engine.products:
        assert ("in_stock" in p) == ("checked_on" in p), p["name"]


def test_website_catalogue_is_up_to_date():
    assert OUTPUT.read_text(encoding="utf-8") == render(), "run: python export_catalogue.py"


# ---- API -----------------------------------------------------------------

def test_products_endpoints():
    products = client.get("/products").json()["products"]
    assert len(products) == len(engine.products)
    assert "_id" not in products[0]

    detail = client.get("/products/rhode-skin-barrier-restore-cream")
    assert detail.status_code == 200
    assert detail.json()["dupes"]
    assert client.get("/products/nope").status_code == 404


def test_search_endpoint_returns_new_fields():
    body = client.get("/cluster/search", params={"q": "rhode"}).json()
    assert body["match_type"] == "brand"
    assert len(body["groups"]) == 3

"""Tests for search, dupe matching and the API, run against the real dataset."""

import pytest
from fastapi.testclient import TestClient

from clustering import CATEGORY_GROUP, MIN_SIMILARITY, engine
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
    ("avene", "brand", "Avène"),
    ("dot and key", "brand", "Dot & Key"),
    ("simple", "brand", "Simple (India)"),
    ("moisturiser", "category", "Moisturizers"),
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
    "iphone", "chanel", "dior lipstick", "la mer cream", "shampoo", "olay",
    "estee lauder night repair serum", "a", "the", "skin", "   ", "!!!",
])
def test_unrelated_queries_return_nothing(query):
    result = engine.find_dupes(query)
    assert result["match_type"] is None
    assert result["results"] == []
    assert result["message"]


def test_concern_lists_every_fitting_product_indian_first():
    results = engine.find_dupes("Hyperpigmentation")["results"]
    expected = [p for p in engine.products if "Hyperpigmentation" in p["concerns"]]
    assert sorted(names(results)) == sorted(names(expected))
    origins = [p["origin"] for p in results]
    assert origins == sorted(origins, key=lambda o: o != "Indian")


def test_brand_search_groups_products_with_their_dupes():
    groups = engine.find_dupes("Rhode Skin")["groups"]
    assert len(groups) == 3
    assert groups[0]["product"]["name"] == "Barrier Restore Cream"  # the one with dupes
    assert all(g["product"]["brand"] == "Rhode Skin" for g in groups)


def test_suggestions_match_word_starts():
    labels = [s["label"] for s in engine.get_suggestions("rho")]
    assert labels[0] == "Rhode Skin"
    assert engine.get_suggestions("") == []


# ---- data ----------------------------------------------------------------

def test_slugs_are_unique():
    assert len({p["slug"] for p in engine.products}) == len(engine.products)


def test_every_photo_links_to_its_official_page():
    for p in engine.products:
        assert bool(p["image"]) == bool(p.get("product_url")), p["name"]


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

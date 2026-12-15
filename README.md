# Dermadupe

A search-first skincare dupe finder. No cart, no checkout, no admin panel —
just a search bar that maps a luxury product to its closest ingredient-matched
alternative, prioritizing Indian skincare brands.

## Folder structure

```
dermadupe/
├── frontend/            React (Vite) + Tailwind — the search UI
├── backend-node/        Express API gateway — proxies search to Python
├── python-service/      FastAPI — TF-IDF + K-means clustering engine
├── data/
│   └── mock_products.json   Shared mock dataset (seeded into Mongo + used by Python)
└── README.md
```

**Request flow:** React → Express (`/api/search`) → FastAPI (`/cluster/search`) →
dupes → back to React.

A dupe is the same product type, cheaper, and at least a 30% ingredient match (TF-IDF
cosine similarity). Indian products come first. If there are few Indian dupes, cheaper Indian
products for the same concerns are listed separately as alternatives. K-means groups products into ingredient
families and does not limit results.

## Pages

| Path | Page |
|---|---|
| `/` | Home |
| `/search?q=` | Search results |
| `/products` | All products, with filters |
| `/products/:slug` | One product and its dupes |
| `/brands`, `/concerns` | Browse by brand or skin concern |
| `/how-it-works`, `/about`, `/contact` | Information |

Pages live in `frontend/src/pages` and are registered in `frontend/src/App.jsx`.
`frontend/vercel.json` makes direct links to these pages work on Vercel.

The product-type pages (`/types/lips`, `/types/foundation`...) are listed in
`frontend/src/productTypes.js`, with their text, picture and product categories. The pictures are in
`frontend/public/images`. `lips.webp` is from [Pexels](https://www.pexels.com/photo/close-up-of-woman-applying-lip-gloss-32272839/)
(free licence) and `foundation.svg` was drawn for this site. Check that you have permission to use the
other illustrations before making the site public.

Product photos load from each brand's own website (`image`), next to a link to the source
page (`product_url`). Every product needs both;
the tests fail without them.

## Prices, stock and where to buy

Prices and stock for Indian products come from each brand's own store. Update them with:

```bash
python data/refresh_prices.py   # needs Python 3.9+, no packages
```

This rewrites `price_inr`, `in_stock` and `checked_on` in `data/mock_products.json`. Review the
changes, then update the website's copy (below), commit, and run `npm run seed` if you use
MongoDB. International prices are
approximate and are not updated.

Links to Nykaa, Amazon, Flipkart, Myntra, Purplle and Tira (`frontend/src/whereToBuy.js`) open a
search on each site. They don't confirm stock; live stock needs each platform's partner API.

## The website's copy of the products

Every page except search reads `frontend/src/catalogue.json`, so it opens without waiting for the
Python service, which sleeps when idle on Render's free plan. After changing the product data or
the matching rules, rebuild it:

```bash
cd python-service
python export_catalogue.py
```

The tests fail if it is out of date.

## Tests

```bash
cd python-service
pip install -r requirements-dev.txt
pytest
```

## 1. Python data mining service

```bash
cd python-service
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Runs at `http://localhost:8000`. Check `GET /health` to confirm the dataset
loaded and clustering ran. Try `GET /cluster/search?q=laneige`.

## 2. Node.js API gateway

```bash
cd backend-node
npm install
cp .env.example .env
# edit .env: set MONGODB_URI to your MongoDB Atlas connection string
npm run seed     # loads /data/mock_products.json into Atlas
npm run dev      # starts on http://localhost:5000
```

Note: the seed script populates MongoDB for persistence/records, but live
search results come from the Python service's in-memory dataset (same JSON
file), so the app works end-to-end even before you seed Mongo.

## 3. React frontend

```bash
cd frontend
npm install
npm run dev
```

Runs at `http://localhost:5173`. If your Express gateway isn't on port 5000,
create `frontend/.env` with:

```
VITE_API_URL=http://localhost:5000/api/search
```

## Start order

1. `python-service` (port 8000)
2. `backend-node` (port 5000)
3. `frontend` (port 5173)

Then open `http://localhost:5173` and search for any brand in the mock
dataset — e.g. **Laneige**, **COSRX**, **The Ordinary**, **Kiehl's**, or
**Supergoop** — to see Indian alternatives (Minimalist, Dot & Key, Plum, Fae
Beauty) surfaced first.

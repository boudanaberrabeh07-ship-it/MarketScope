# MarketScope — Algeria

Arabic-first competitor research workspace focused on the Algerian ecommerce market.

## Current MVP
- Search shortcuts for general web results and public pages indexed from Ouedkniss, Facebook, and Instagram.
- Manual competitor capture: store name, source URL, wilaya, price in DZD, offer, notes, and capture timestamp.
- Local dashboard with competitor count, recorded-price count, average recorded price, and represented wilayas.
- Filter by wilaya and export captured records to CSV.
- Data is stored in the current browser using localStorage. It is not synchronized between devices.

## Data integrity
This version does **not** scrape websites, verify offers, or retrieve live prices automatically. Search shortcuts open public search results; the user reviews each result and records verified details. Each record retains its source URL and capture date. Do not treat missing prices as zero or manually entered data as independently verified.

## Run / deploy
Open `index.html` or publish the repository with GitHub Pages.

## Next engineering phase
Add a server-side ingestion layer using permitted APIs or licensed sources, deduplication and entity matching, periodic price snapshots, user accounts, and cloud persistence. A static GitHub Pages site cannot securely hold API secrets or reliably bypass third-party CORS restrictions.

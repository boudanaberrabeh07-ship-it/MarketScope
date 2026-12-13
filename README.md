# MarketScope — Algeria

Arabic-first competitor research workspace for the Algerian ecommerce market.

## Features
- Search shortcuts for public web results and pages indexed from Ouedkniss, Facebook, and Instagram.
- Email/password authentication through Supabase.
- Seven-day trial status read from the user's Supabase profile.
- Competitor records stored in Supabase and isolated per account with Row Level Security (RLS).
- Wilaya filtering, dashboard statistics, and CSV export.

## Important product limitations
- MarketScope does not scrape websites, verify offers, or retrieve live prices automatically. Users review public sources and enter competitor information themselves.
- Annual subscription: 1,500 DZD, requested through BaridiMob/CCP with manual payment verification before activation. The frontend cannot activate subscriptions or mark payments confirmed.
- This is a static GitHub Pages frontend backed by Supabase. Never put Supabase service-role keys or payment-provider secrets in this repository.

## Supabase setup
1. Create the Supabase project and keep the public publishable key in `auth.js`.
2. In Supabase Authentication > Providers > Email, turn off **Confirm email** if signup should create a session immediately.
3. Run `supabase/marketscope_schema.sql` in the Supabase SQL Editor.
4. Run `supabase/payment_setup.sql` in the Supabase SQL Editor to create the RLS-protected payment request table. This creates the cloud competitors table and RLS policies that restrict reads/writes to the signed-in user's active trial or subscription.
4. Ensure the existing `profiles` table, signup trigger, and profile-read policy are installed. New auth users must receive a profile with a seven-day trial.
5. In Authentication > URL Configuration, set the Site URL to the GitHub Pages URL and add it to Redirect URLs.

## Run / deploy
The site is published through GitHub Pages. Open `index.html` locally for a basic static preview, but authentication and cloud storage require the configured Supabase project.

## Data integrity
Search shortcuts only open public search results. Each saved record contains user-entered details, its source URL, and capture timestamp. Do not treat manually entered values as independently verified.

# The Brownstone Budget

A responsive multi-user budgeting app starter with email/password accounts, private per-user data, transactions, savings goals, and bills. Built with React + Vite + Supabase.

## What you need
- A free Supabase project (authentication + database)
- A free Vercel account (hosting)
- Your Canva website editor's embed/website URL feature

## 1. Create the database
1. Create a project at https://supabase.com.
2. Open **SQL Editor** in the Supabase dashboard.
3. Paste and run all of `supabase-schema.sql`.
4. In **Authentication → URL Configuration**, set your Site URL after deploying. Add your Vercel URL to Redirect URLs.
5. In **Authentication → Providers → Email**, keep email/password enabled. For a public launch, leave email confirmation enabled.

## 2. Configure the app
1. Copy `.env.example` to a new file named `.env`.
2. In Supabase, open **Project Settings → API**.
3. Copy the Project URL into `VITE_SUPABASE_URL` and the anon/public key into `VITE_SUPABASE_ANON_KEY`.
4. Never put a Supabase `service_role` key in this website.

## 3. Run locally
Install Node.js, then in this folder run:

```bash
npm install
npm run dev
```

## 4. Publish it
1. Push this folder to a private or public GitHub repository.
2. Import the repository into https://vercel.com.
3. Add the two environment variables from your `.env` file in Vercel project settings.
4. Deploy. Vercel will provide a public HTTPS website URL.
5. Add that URL to Supabase Authentication → URL Configuration.

## 5. Embed in Canva
In Canva's website editor, use **Apps / Embed** (or the embed option available in your editor) and paste the deployed HTTPS URL. Canva's embed support and layout restrictions can vary. If Canva does not allow the app to run inside the page, use a prominent button/link to open the hosted budget app in a new tab.

## Notes
- User data is stored in Supabase, not in Canva. Row Level Security policies ensure users can only access rows where `user_id` matches their authenticated account.
- This starter does not connect to banks, initiate transfers, or provide financial advice.
- Before a public launch, add a privacy policy, terms, support contact, rate limiting/abuse monitoring, and test signup, email confirmation, password recovery, and mobile layouts.

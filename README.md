# ILLORYA Profit Dashboard — Deploy Guide

## Step 1 — GitHub
1. Go to github.com (logged in as sayif21)
2. Click + → New repository → name: illorya-dashboard → Create
3. Click "uploading an existing file"
4. Open this zip, go INSIDE the illorya-v2 folder
5. Select ALL files inside and drag them to GitHub
6. Click "Commit changes"

Files GitHub should show at root level:
- pages/ (folder)
- lib/ (folder)  
- package.json
- .gitignore

## Step 2 — Vercel
1. Go to vercel.com → Add New Project
2. Import illorya-dashboard from GitHub
3. Click Deploy (no settings to change)

## Step 3 — Environment Variables
Go to Project → Settings → Environment Variables and add:

SHOPIFY_STORE1_URL     = uq1zka-s0.myshopify.com
SHOPIFY_CLIENT_ID      = fcd5849d663b7a2e1a5a66fe0abb5e73
SHOPIFY_CLIENT_SECRET  = (your secret from Shopify Partners → dashboard v1 → Settings → reveal)

Then go to Deployments → 3 dots → Redeploy

## Done
Your dashboard is live. Token auto-refreshes every 24h — you never touch it.

## Adding a new product
Tell Claude the product name + COGS → Claude gives you updated lib/cogs.js → paste on GitHub → auto-redeploys.

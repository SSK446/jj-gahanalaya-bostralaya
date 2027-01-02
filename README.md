# JJ Gahanalaya and Bostralaya — Boutique Website

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/SSK446/jj-gahanalaya-bostralaya)

GitHub: https://github.com/SSK446/jj-gahanalaya-bostralaya

A responsive boutique website for Assamese **Mekhela Sador** and traditional **Assamese gohona (jewellery)** from Sarthebari, Barpeta (Assam), with a warm editorial design inspired by muga silk and the gamosa. Cash on Delivery, zero payment-gateway dependency, and direct WhatsApp order confirmation.

---

## What's included
- **Editorial storefront**: muga hero, craft values, filterable collection (All / Mekhela Sador / Assamese Gohona / New Arrivals), "Our Craft" story, Bihu lookbook, boutique visit & directions, WhatsApp updates list, and clear Ordering / Returns / Privacy policy cards.
- **Product detail view**: click any product image, title, or "View Details & Sizes" button for photos, description, care details, quantity, and size selection.
- **Sizes**: XS–XL for Mekhela Sador with an interactive **Size Guide**; Free Size for gohona.
- **Indian rupee pricing (₹)** with Indian digit grouping and automatic delivery fee calculation (free over ₹10,000, else ₹150).
- **Shopping bag**: items keyed by product + size, quantity controls, remove, subtotal & delivery shown clearly, validated against current catalogue prices and saved in browser storage.
- **Guest Cash on Delivery checkout — no account required**:
  1. Customer enters delivery details (name, 10-digit mobile, street address, city, 6-digit PIN, optional notes).
  2. Clicking **Place Order** immediately opens **WhatsApp** pre-filled with item names, sizes, quantities, total, delivery address and a unique Order ID — the customer simply presses **Send**.
  3. If Supabase is configured on the server, the order is **also saved to your private Owner Dashboard** (server re-verifies every price from the catalogue so prices cannot be tampered with).
  4. Customer's own **Your Orders** section tracks status, **Buy Again** (uses current catalogue prices), **Cancel Order** (signed-in verified owners cancel in the database right away; guests confirm via WhatsApp so nobody else can cancel their order with just a phone number), and **Clear from This Device / Hide on This Device** for cancelled orders (clears only the browser view — boutique records are never deleted by customers).
  5. **Optional** email OTP sign-in lets a customer see orders linked to their verified email across devices. Sign-in is **never** forced to place an order.
- **Private Owner Dashboard (`/admin`)**: password-protected, mobile-friendly. View orders, filter by status, search by customer/order/phone, quick status updates (Placed → Confirmed → Shipped → Delivered / Cancelled) with one-tap customer WhatsApp notifications, copy order details, CSV export for Excel, and auto-refresh.
- **Accessibility & polish**: keyboard focus trapping in modals/drawers, background inert lock, Esc to close, focus restoration, skip link, reduced-motion support, Open Graph & LocalBusiness structured data, security headers and strict static file allowlist on the server.
- **7 products** from the 7 customer-supplied photographs in `images/`, plus Wikimedia Commons decorative photographs stored locally.

---

## Current collection & pricing benchmarks (Assam market, Dec 2026)

| # | Product | Price | Market benchmark reference |
| --- | --- | --- | --- |
| 1 | Padmini Cotton × Eri Silk Mising Mekhela Sador | ₹9,000 | Koina ₹9,000 (MRP ₹10,000), Dhemaji handloom |
| 2 | Toss Muga Cotton Kesa Pat Mekhela Sador | ₹3,800 | Handmade mix-toss sets ₹3,250–₹3,800 |
| 3 | Nuni Silk & Cotton Toss Mekhela Sador | ₹4,450 | Artexdirect handloom nuni silk & cotton ₹4,450 |
| 4 | White & Blue AC Cotton Mekhela Sador | ₹1,799 | Koina mercerised handloom ₹1,799 |
| 5 | Lokaparo Gohona Set (Red Green Golden) | ₹18,000 | Traditional kesa-xun style Lokaparo sets ₹18,000 |
| 6 | Hilikha Muthi Kharu (Gam Kharu) Pair | ₹12,500 | Traditional finish Gam Kharu pairs ₹12,500 |
| 7 | Red Meenakari Junbiri Gohona Set | ₹2,240 | Assamese meenakari Junbiri sets ₹2,240 |

**Important material note:** jewellery descriptions use **neutral finish wording** ("traditional finish / gold-tone finish — message us on WhatsApp to confirm exact metal / finish") and **no unverified metal-purity or polish-warranty claims**, because material (pure silver + kesa xun vs gold-plated brass/copper) must be confirmed with your supplier. Once you confirm the exact metal for each design, update `data-description` and `data-details` in `index.html` and `data-note` accordingly, and adjust prices if needed.

---

## Live site & Run locally

Live website (share or open on any device): **https://jj-gahanalaya-bostralaya.onrender.com/**
Owner Dashboard (once deployed): **https://jj-gahanalaya-bostralaya.onrender.com/admin**

You need **Node.js 20 or newer** (zero npm packages required).

```powershell
cd C:\Users\swapn\Downloads\jj-gahanalaya-bostralaya\jj-gahanalaya-bostralaya
node api.js
```

Then open:
- Storefront: **http://localhost:5000**
- Owner Dashboard: **http://localhost:5000/admin**

Opening `index.html` directly in a browser also works for a static preview (orders use WhatsApp + browser-local history without the server database). `JJGB.html` is kept identical to `index.html` for convenience; on the live Node server, `/JJGB.html` permanently redirects to `/` so search engines see one page.

---

## Where to customize

| What | Where |
| --- | --- |
| **WhatsApp number, call link, email, address, hours, Google Maps link, Instagram/Facebook, shipping fees, policy text** | **`script.js` → `STORE_CONFIG` object at the very top of the file** (the single config block — edit once, applied everywhere). Leave `email`, `instagramUrl`, or `facebookUrl` as `""` to keep them hidden. |
| WhatsApp number format | 10 digits (`98640XXXXX`) or country code + number (`9198640XXXXX`) both work — 91 is added automatically for 10-digit numbers. |
| Products, ₹ prices, sizes, descriptions & photos | `index.html` — `<article class="product">` blocks in `#productGrid`. Update both `data-price="..."` and the visible `<span class="product__price">₹…</span>` text. The server automatically reads `data-price` from `index.html` to verify order totals. |
| Shipping threshold & fee | `STORE_CONFIG.freeShipping` and `STORE_CONFIG.shippingFee` in `script.js` (server reads the same values automatically). |
| Size chart | `index.html` — `#sizeModal` |
| Colors & fonts | `styles.css` — `:root` variables at the top |
| Store name & tagline | `index.html` — search `JJ Gahanalaya` |

---

## Environment variables

Copy `.env.example` to `.env` for local testing (`.env` is git-ignored and blocked by the server):

| Variable | Required? | What it does |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Recommended (or use hash) | Password for `/admin` owner dashboard. Keep it private and strong. Alternatively set only `ADMIN_PASSWORD_HASH` (scrypt) for hash-only login. |
| `ADMIN_PASSWORD_HASH` | Optional | scrypt hash from `node scripts/hash-admin-password.cjs`. Can be used alone (without `ADMIN_PASSWORD`); login, session checks and health all accept it. |
| `ADMIN_SESSION_SECRET` | Optional | 16+ char random key for signing admin session tokens. Recommended for hash-only deployments so sessions survive restarts. |
| `SUPABASE_URL` | For dashboard DB & email sign-in | Your Supabase project URL, e.g. `https://abcdefgh.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | For dashboard DB | **Secret server-only key** (`service_role`). Lets `api.js` read/write orders. Never put in HTML/JS or share publicly. |
| `SUPABASE_ANON_KEY` | Optional (only for cross-device email sign-in) | Public `anon` / publishable key. Used by the browser **only** to verify email OTPs with Supabase Auth — never to read the orders table directly. |

If `SUPABASE_SERVICE_ROLE_KEY` isn't set yet, the site still works completely: customers order via WhatsApp and browser-local order history; `/admin` shows a clear setup checklist.

---

## Setting up Supabase (for `/admin` order sync & status tracking)

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Open **SQL Editor → New query**, paste the full contents of **`supabase-schema.sql`**, and click **Run**.
   - This works on a new project **and** upgrades an older `customer_orders` table (adds guest checkout support and `confirmed` / `shipped` / `delivered` statuses).
   - All browser table permissions are revoked: **only your Node server** (with the service-role key) can read or write orders.
3. In Supabase → **Project Settings → API Keys** (or **API**), copy:
   - Project URL → `SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep secret!)
   - `anon public` key → `SUPABASE_ANON_KEY` (optional, for customer email sign-in)
4. Add these in **Render → your service → Environment**, then click **Save, rebuild and deploy**.

### Optional customer email sign-in (cross-device order history)
1. In Supabase → **Authentication → Providers**, ensure **Email** is enabled.
2. In **Authentication → Email Templates**, edit the **Magic Link / OTP** template so it includes the code: `Your code is {{ .Token }}`.
3. In **Authentication → URL Configuration**, set **Site URL** to your Render URL (`https://jj-gahanalaya-bostralaya.onrender.com`).
4. **Custom SMTP recommended:** Supabase's built-in free email sender has a very low rate limit (a few emails per hour). If you expect many customers to verify email, configure **Authentication → SMTP Settings** with a free/cheap provider like Brevo, Resend, or your own Gmail SMTP app password. Guests never need this because guest checkout is always available.

---

## Deploying / updating on Render

`render.yaml` is a Render Blueprint for a free Node web service (`npm start` → `node api.js`, port from `process.env.PORT`):

1. Push your changes to GitHub:
   ```powershell
   git add .
   git commit -m "Add guest WhatsApp checkout, owner dashboard and security fixes"
   git push origin main
   ```
2. In Render:
   - **If you created the service with a Blueprint earlier:** Render automatically syncs `render.yaml` changes, or go to your Blueprint → **Sync** / trigger a **Manual Deploy → Deploy latest commit**.
   - **If you created a regular Web Service manually:** deploy the latest commit, then in **Environment** add either `ADMIN_PASSWORD` (simple sign-in) or `ADMIN_PASSWORD_HASH` (scrypt hash), plus `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Sign in at `/admin` with `ADMIN_PASSWORD`, or — for a hash-only setup — with the plaintext password used to generate `ADMIN_PASSWORD_HASH` (keep it in a password manager). With the updated `render.yaml` Blueprint, Render generates a random `ADMIN_PASSWORD` automatically and shows it under **Environment → ADMIN_PASSWORD**.
4. Your live URLs:
   - Storefront: `https://jj-gahanalaya-bostralaya.onrender.com/`
   - Owner Dashboard: `https://jj-gahanalaya-bostralaya.onrender.com/admin` (bookmark this on your phone!)

> **Free Render tier note:** free web services sleep after ~15 minutes of inactivity and wake up on the next visit (first page load can take 30–60 seconds). Since order messages go over WhatsApp (`wa.me` opens directly from the customer's browser), a sleeping backend never prevents a customer from messaging you on WhatsApp.

---

## Custom error pages
- `404.html` — branded page for broken/missing page URLs (HTTP 404).
- `error.html` — shared template for `400`, `403`, `405`, `429`, `500`, `502`, `503`, `504` and other non-404 page errors. `api.js` (`sendErrorPage`) fills in the status code, heading, message, and prefilled WhatsApp help link from hardcoded `ERROR_PAGE_CONTENT` strings (never raw URL/user input, so no reflected XSS).
- `error-page.js` — external progressive enhancement (Try Again reload, Go Back when history exists, requested-path display via `textContent`, offline banner). Works under CSP `script-src 'self'`; all buttons are also plain `<a>` links so they work even without JS.
- Behavior: page navigations get branded HTML with the true HTTP status, `Cache-Control: no-store`, `X-Robots-Tag: noindex, follow`, and `<meta name="robots" content="noindex, follow">`. Missing files with asset extensions (`.jpg`, `.css`, `.js`, etc.) still return small plain-text errors. **`/api/*` errors always stay JSON** so checkout and `/admin` never break.
- Do not add `404.html` or `error.html` to `publicRootFiles` or `sitemap.xml` (hitting `/404.html` directly returns a real 404, not a soft-404 200). If you edit `404.html` or `error.html` copy, restart the Node server — templates are cached in memory.
- Browsers show their own native page when the device has no internet connection (`ERR_INTERNET_DISCONNECTED`); custom pages cannot override that, but the error pages show an offline hint banner whenever the browser regains contact with the server while reporting `navigator.onLine === false`.

---

## Notes & credits
- The 7 product photos (`mising-mekhela.jpg`, `toss-muga-mekhela.jpg`, `toss-collection.jpg`, `ac-cotton-mekhela.jpg`, `lokaparo-set.jpg`, `muthi-kharu.jpg`, `junbiri-set.jpg`) are the customer-supplied photographs stored locally in `images/`.
- Decorative hero/story/lookbook photographs are from Wikimedia Commons (see credits below) and stored locally. Retain attribution and share-alike terms if kept public.

### Image credits (Wikimedia Commons — decorative sections only)
| Local file | Commons file | License |
| --- | --- | --- |
| `hero.jpg` | [Assam Muga Silk Mekhela Chador.jpg](https://commons.wikimedia.org/wiki/File:Assam_Muga_Silk_Mekhela_Chador.jpg) | CC BY-SA 4.0 |
| `mekhela-jute.jpg` | [Assamese traditional dress (Mekhela Chador Jute cloth).jpg](https://commons.wikimedia.org/wiki/File:Assamese_traditional_dress_(Mekhela_Chador_Jute_cloth).jpg) | CC BY 4.0 |
| `motif.jpg` | [Traditional Motif of Assamese Mekhela-Chadar.jpg](https://commons.wikimedia.org/wiki/File:Traditional_Motif_of_Assamese_Mekhela-Chadar.jpg) | CC BY-SA 4.0 |
| `textiles.jpg` | [These are traditional Assamese textiles...](https://commons.wikimedia.org/wiki/File:These_are_traditional_Assamese_textiles,_likely_Mekhela_Chadors_woven_with_silk.jpg) | CC BY 4.0 |
| `bihu.jpg` | [Bihu Dance - Assamese Traditional.jpg](https://commons.wikimedia.org/wiki/File:Bihu_Dance_-_Assamese_Traditional.jpg) | CC BY-SA 4.0 |

Other Commons reference photos from the earlier sample catalogue remain in `images/` but are no longer used on the page; their licenses are CC BY / CC BY-SA as credited in git history.

**Security:** `SUPABASE_SERVICE_ROLE_KEY` must only ever exist in server environment variables (`process.env` / `.env` / Render Environment). It is never returned by `/api/customer-config` and never referenced in `script.js` or `admin.js`.

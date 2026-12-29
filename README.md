# JJ Gahanalaya and Bostralaya — Boutique Website

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/SSK446/jj-gahanalaya-bostralaya)

GitHub: https://github.com/SSK446/jj-gahanalaya-bostralaya

A responsive, single-page boutique website for Assamese **Mekhela Sador** and traditional **Assamese gahana (jewellery)**, with a warm, artisanal look inspired by muga silk and the gamosa.

## What's included
- Editorial hero, craft values, filterable collection (All / Mekhela Sador / Assamese Gahana / New Arrivals), "Our Craft" story, Bihu lookbook, boutique visit details, a greeting from the boutique, and footer
- **Product detail view**: click any product image, title, or "View Details & Sizes" to open a detail modal with photo gallery, description, craft & care details, quantity, and size selection
- **Sizes**: XS–XL for Mekhela Sador with an interactive **Size Guide** (inches chart + custom stitching note); Free Size for jewellery
- **Indian rupee pricing (₹)** with Indian digit grouping; free shipping threshold of ₹10,000
- **Shopping bag**: items keyed by product + size, quantity controls, remove, subtotal in ₹, saved in browser storage
- **Cash on Delivery checkout**: delivery form with validation, order summary in ₹ (free delivery over ₹10,000, else ₹150), order confirmation with generated order ID saved locally in the browser
- **Razorpay online payment**: "Pay Online (Razorpay)" button in the bag opens a Razorpay checkout modal (loaded from `checkout.razorpay.com`); the order is first created on the server via `POST /api/create-order`, then paid through the Razorpay checkout; the payment signature is verified via `POST /api/verify-payment` before the order is saved locally in the browser and a WhatsApp receipt is offered
- **WhatsApp ordering**: floating WhatsApp button, "Order on WhatsApp" in the bag, and "Enquire on WhatsApp" in product details — each pre-fills product/order details in ₹
- Mobile navigation, scroll animations, keyboard-accessible dialogs (Esc to close)
- 7 products built from the 7 customer-supplied photographs, each matched to its exact Assamese name and December 2026 Guwahati market price
- Local photographs in `images/` — works offline (Google Fonts load when online, with fallbacks)

## Current collection & pricing benchmarks (Assam market, Dec 2026)
Each photo was reverse-image-matched with Google Lens and priced against live listings from Koina, AssamVIlla, Zangfai, Artexdirect and Amazon/Flipkart:

| # | Product | Price | Benchmark |
| --- | --- | --- | --- |
| 1 | Padmini Cotton × Eri Silk Mising Mekhela Sador (DMC motifs) | ₹9,000 | Koina ₹9,000 (MRP ₹10,000), Dhemaji handloom |
| 2 | Toss Muga Cotton Kesa Pat Mekhela Sador (crimson paari) | ₹3,800 | Handmade mix-toss sets ₹3,250–₹3,800 |
| 3 | Nuni Silk & Cotton Toss Mekhela Sador (assorted paari) | ₹4,450 | Artexdirect handloom nuni silk & cotton ₹4,450 |
| 4 | White & Blue AC Cotton Mekhela Sador | ₹1,799 | Koina mercerised handloom ₹1,799; Amazon ₹1,199–₹1,899 |
| 5 | Lokaparo Gahana Set (Red Green Golden, kesa xun) | ₹18,000 | Zangfai ZNGRNG0012 ₹18,000 (pure silver + 24K gold foil) |
| 6 | Hilikha Muthi Kharu / Gam Kharu Pair (kesa xun) | ₹12,500 | AssamVIlla AJBA3011175 ₹12,500 (pure silver + gold polish) |
| 7 | Red Meenakari Junbiri Gahana Set (gold-plated copper) | ₹2,240 | Koina JBAC ₹2,240 (copper base, gold plated) |

**Material note:** the kesa xun (silver base + 24K gold foil) and copper-base finishes were inferred from exact visual matches. Confirm the actual metal with your supplier before selling; copper/brass versions of the same designs sell for ₹400–₹2,500 while pure silver–base gold-foil versions sell for ₹8,500–₹18,000+.

## How to view
Open `index.html` in any browser for a static front-end preview. Razorpay checkout requires the Node backend and Razorpay credentials; it will not work through `file://` or a static Live Server preview. Serve the folder locally with the Node backend (serves the site plus the `/api/*` endpoints):

```powershell
cd C:\Users\swapn\boutique-website
node api.js
```

Then visit http://localhost:5000

Before starting the backend, fill in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the ignored local `.env` file. No Razorpay SDK install is needed; the backend uses Node's built-in HTTPS and crypto modules. Use Razorpay test-mode credentials while testing. For Render, set the same variables under the service's **Environment** settings and redeploy; the frontend and `/api/*` endpoints must be served by that same Node service.

## Where to customize (placeholder content)
| What | Where |
| --- | --- |
| Store name & tagline | `index.html` — search `JJ Gahanalaya`, `AND BOSTRALAYA`, and `<title>` |
| Colors & fonts | `styles.css` — `:root` variables at the top |
| Products, ₹ prices, sizes, descriptions & photos | `index.html` — the `<article class="product">` blocks in `#productGrid` (`data-price`, `data-sizes`, `data-gallery`, `data-description`, `data-details`) |
| Size chart | `index.html` — `#sizeModal` |
| Shipping threshold & fee | `script.js` — `FREE_SHIPPING = 10000`, `SHIPPING_FEE = 150` |
| Razorpay key id (public, frontend) | `GET /api/config` on the backend — returns `razorpayKeyId` (set `RAZORPAY_KEY_ID` env var) |
| Razorpay secret (server only) | `api.js` — read from the `RAZORPAY_KEY_SECRET` env var; used to create orders and verify signatures. Never exposed to the frontend |
| WhatsApp number | `script.js` — `WHATSAPP_NUMBER = "919864012345"` (digits only, with country code) and the fallback `href` on `#whatsappFloat` in `index.html` |
| Address, hours, phone & email | `index.html` — `#visit` and footer |

## Deploying on Render
`render.yaml` is included as a Render Blueprint for a Node web service:
1. Push this folder to a GitHub repository.
2. In Render → **New + → Blueprint**, connect the repo and apply — Render starts the app with `node api.js`.
3. When prompted, set the environment variables `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (Dashboard → your service → Environment).

A local `.env` file is also supported (loaded automatically by `api.js`) and is gitignored.

## Notes
- COD orders are stored only in the customer's browser (`localStorage`) and are not sent to your server; share your WhatsApp number so WhatsApp orders reach you directly. Connect a backend/order service before taking real orders.
- Razorpay online checkout runs on the site backend (`api.js`): `POST /api/create-order` creates the order with the Razorpay API, the frontend opens the Razorpay checkout with that `order_id`, and on payment success `POST /api/verify-payment` checks the HMAC-SHA256 signature (`order_id|payment_id` with the key secret) before the order is saved. The secret never reaches the frontend; only the publishable key id is exposed via `GET /api/config`.
- If checkout reports `403 Forbidden`, the page is being served somewhere that does not route `/api/*` to this Node backend.
- The 7 product photos (`mising-mekhela.jpg`, `toss-muga-mekhela.jpg`, `toss-collection.jpg`, `ac-cotton-mekhela.jpg`, `lokaparo-set.jpg`, `muthi-kharu.jpg`, `junbiri-set.jpg`) are the customer-supplied photographs from Shikha's WhatsApp album, stored locally in `images/`.
- Decorative hero/story/lookbook photographs are from Wikimedia Commons (see credits below) and stored locally. Retain attribution and share-alike terms if kept public.

## Image credits (Wikimedia Commons — decorative sections only)
| Local file | Commons file | License |
| --- | --- | --- |
| `hero.jpg` | [Assam Muga Silk Mekhela Chador.jpg](https://commons.wikimedia.org/wiki/File:Assam_Muga_Silk_Mekhela_Chador.jpg) | CC BY-SA 4.0 |
| `mekhela-jute.jpg` | [Assamese traditional dress (Mekhela Chador Jute cloth).jpg](https://commons.wikimedia.org/wiki/File:Assamese_traditional_dress_(Mekhela_Chador_Jute_cloth).jpg) | CC BY 4.0 |
| `motif.jpg` | [Traditional Motif of Assamese Mekhela-Chadar.jpg](https://commons.wikimedia.org/wiki/File:Traditional_Motif_of_Assamese_Mekhela-Chadar.jpg) | CC BY-SA 4.0 |
| `textiles.jpg` | [These are traditional Assamese textiles...](https://commons.wikimedia.org/wiki/File:These_are_traditional_Assamese_textiles,_likely_Mekhela_Chadors_woven_with_silk.jpg) | CC BY 4.0 |
| `bihu.jpg` | [Bihu Dance - Assamese Traditional.jpg](https://commons.wikimedia.org/wiki/File:Bihu_Dance_-_Assamese_Traditional.jpg) | CC BY-SA 4.0 |

Other Commons reference photos from the earlier sample catalogue remain in `images/` but are no longer used on the page; their licenses are CC BY / CC BY-SA as credited in git history.

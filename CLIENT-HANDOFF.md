# JJ Gahanalaya & Bostralaya — Website Handoff Guide

Prepared for: **JJ Gahanalaya & Bostralaya**  
Business: **Natun Bazar, Sarthebari, Barpeta, Assam 781307**  
WhatsApp / Phone: **+91 93941 65327**

---

## 1. Important links

| Item | Link / Details |
|---|---|
| Live website | https://jj-gahanalaya-bostralaya.onrender.com/ |
| Short redirect | https://jjgahanalayaandbostralaya.runs-on.dev |
| Owner admin panel | https://jj-gahanalaya-bostralaya.onrender.com/admin |
| WhatsApp orders | https://wa.me/919394165327 |
| Google Search Console | https://search.google.com/search-console |
| Google Business Profile | https://business.google.com/locations |
| GitHub repository | https://github.com/SSK446/jj-gahanalaya-bostralaya |

The `runs-on.dev` address is only a redirect. The main website address is the `onrender.com` URL until a custom domain is connected.

---

## 2. How customer orders work

The website is designed for simple WhatsApp-based ordering with optional order dashboard sync.

### Customer flow

1. The customer browses the Mekhela Sador and Gahanalaya products.
2. They add products to the bag.
3. They enter delivery details in the Cash on Delivery checkout.
4. The website opens WhatsApp with the order details already filled in.
5. The customer presses **Send**.
6. The order arrives on WhatsApp at **+91 93941 65327**.

Customers do **not** need to create an account or log in to place a Cash on Delivery order.

### Owner flow

1. Check WhatsApp Business messages regularly.
2. Confirm product availability, price, delivery charge, and delivery time.
3. If Supabase is connected, the same order also appears in the admin panel.
4. Open `/admin`, find the order, and update its status:
   - Placed
   - Confirmed
   - Shipped
   - Delivered
   - Cancelled
5. Use the customer WhatsApp button in the admin panel to send updates.
6. Keep WhatsApp order messages as the primary order record.

### Daily checklist

- [ ] Check new WhatsApp orders.
- [ ] Confirm availability and delivery details.
- [ ] Update admin order status if using the dashboard.
- [ ] Reply to customer questions.
- [ ] At least once a week, export/back up orders from Supabase if order history is important.

---

## 3. Admin panel

The admin panel is at:

```text
/admin
```

The admin password is stored in the hosting environment as `ADMIN_PASSWORD`. It is **not** written in the website code.

For security:

- Store the password in a trusted password manager.
- Do not send the main admin password in plain WhatsApp messages.
- Change it if a staff member leaves or a device is lost.
- Do not share the Supabase `service_role` key with anyone except the developer managing the website.

---

## 4. Accounts and ownership to confirm

Before final handoff, the client should have owner/manager access to:

- [ ] GitHub repository
- [ ] Render hosting account/service
- [ ] Supabase project
- [ ] Google Search Console
- [ ] Google Business Profile
- [ ] Domain registrar, if a custom domain is purchased
- [ ] WhatsApp Business number and backup
- [ ] Email account used for Google/Render/Supabase

If the developer currently owns these accounts, add the client as an owner/admin or transfer ownership. Do not leave production access under only one person’s email.

### Google Business Profile

A Google Business Profile draft has been created with the correct name, address, phone, website, category, description, and seven product photos.

It will not be public until Google verification is completed. The client must complete the phone, video, or postcard verification process requested by Google.

---

## 5. Website content and future updates

The website has seven canonical products:

1. Padmini Cotton × Eri Silk Mising Mekhela Sador
2. Toss Muga Cotton Kesa Pat Mekhela Sador
3. Nuni Silk & Cotton Toss Mekhela Sador
4. White & Blue AC Cotton Mekhela Sador
5. Lokaparo Gohona Set
6. Hilikha Muthi Kharu / Gam Kharu Pair
7. Red Meenakari Junbiri Gohona Set

### Common update locations for a developer

| Change | File / Location |
|---|---|
| WhatsApp number, address lines, shipping fee, free-delivery threshold, policy text | `script.js` → `STORE_CONFIG` |
| Product names, prices, descriptions, images, sizes | `index.html` product cards |
| Google structured product/business data | `index.html` → `<script type="application/ld+json">` |
| Page design and mobile layout | `styles.css` |
| Admin dashboard interface | `admin.html`, `admin.js` |
| Server routes, security, order API, robots/sitemap | `api.js` |
| Product images | `images/` |

### Important developer rules

- `index.html` and `JJGB.html` must remain **byte-for-byte identical**. After changing `index.html`, copy it over `JJGB.html`.
- After changing `styles.css` or `script.js`, update the version query in `index.html`, for example `?v=20270101`.
- Do not commit `.env`, admin passwords, Supabase service keys, or customer secrets.
- Test orders on mobile and WhatsApp before announcing changes.
- Push to `main` only when ready; Render deploys automatically.

---

## 6. Images and backups

Before handoff, the used product images were compressed for faster mobile loading.

Original uncompressed images and unused archived images are stored outside the website repository on the delivery computer at:

```text
C:\Users\swapn\Downloads\JJ-Gahanalaya-IMAGE-BACKUP
```

Before final delivery, copy this folder to the client’s Google Drive, OneDrive, external hard drive, or another safe backup location.

The website repository also keeps code history on GitHub, but uploaded product images should be backed up separately.

---

## 7. Hosting, uptime, and performance

The website is hosted on Render’s free web service. Free services can sleep after periods without traffic; the first visit after sleep may take longer.

Reliability measures already added:

- GitHub keep-warm workflow pings `/api/health`.
- The Node server includes an additional self-warm health ping while the service is running.
- Security headers, rate limiting, origin checks, and admin token protection are enabled.

Recommended optional improvement:

- Add an external monitor such as UptimeRobot or cron-job.org to check the site every 5–10 minutes.
- If the business expects steady daily orders, consider Render’s paid always-on instance for faster loading.

---

## 8. Google and SEO status

Completed SEO setup includes:

- Google Search Console verification
- XML sitemap
- Robots file
- Canonical URL
- Open Graph and Twitter metadata
- Business and product structured data
- Seven valid product snippets in Google Search Console
- Mobile layout fixes

Google’s saved index confirms the homepage is indexed. Google’s Live Test can temporarily show a cached `robots.txt` error after hosting/cache changes; the live robots file should be checked again after Google refreshes its cache.

For local Google visibility, completing Google Business Profile verification is the most important remaining step.

---

## 9. Final client acceptance checklist

Before announcing the website publicly:

- [ ] Client approves all product names, prices, descriptions, and material wording.
- [ ] Business hours are either added correctly or intentionally left hidden.
- [ ] WhatsApp number and address are correct.
- [ ] One full test order has been sent and confirmed.
- [ ] Test order has been removed from the admin dashboard/database.
- [ ] Website has been tested on Android Chrome and iPhone Safari.
- [ ] WhatsApp links work on a real phone.
- [ ] Admin password is stored securely.
- [ ] Supabase/order data has been backed up.
- [ ] Google Business Profile verification is completed or scheduled.
- [ ] Social media profiles receive the website link.
- [ ] Client has access to GitHub, Render, Supabase, Search Console, and Google Business Profile.
- [ ] Original image backup has been copied to client storage.

---

## 10. Support note

For product, price, image, or policy changes, send the updated content to the website developer. For hosting, database, domain, or Google account ownership, use the account owner/developer listed by the business.

No passwords or secret keys should be written into this document.

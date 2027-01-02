/* JJ Gahanalaya and Bostralaya — zero-dependency Node server
 * - Serves storefront & admin static assets (strict allowlist + security headers)
 * - Guest Cash-on-Delivery orders -> WhatsApp (client) + Supabase (server, optional)
 * - Private owner dashboard API (/admin) protected by ADMIN_PASSWORD
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const net = require("net");

const BASE_DIR = __dirname;
const IMAGES_DIR = path.join(BASE_DIR, "images");
const PORT = Number(process.env.PORT) || 5000;

/* ---------------- .env loader (local development only) ---------------- */
function loadDotEnv() {
  let contents;
  try {
    contents = fs.readFileSync(path.join(BASE_DIR, ".env"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const separator = trimmed.indexOf("=");
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) value = value.slice(1, -1);
    if (key && !(key in process.env)) process.env[key] = value;
  }
}
loadDotEnv();

function getCanonicalOrigin() {
  return String(process.env.SITE_URL || "https://jj-gahanalaya-bostralaya.onrender.com").trim().replace(/\/+$/, "");
}

/* ---------------- Environment helpers ---------------- */
function getSupabaseUrl() {
  return String(process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
}
function getSupabaseAnonKey() {
  return String(process.env.SUPABASE_ANON_KEY || "").trim();
}
function getSupabaseServiceKey() {
  return String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}
function getAdminPassword() {
  return String(process.env.ADMIN_PASSWORD || "");
}
function hasAdminCredential() {
  // Plaintext ADMIN_PASSWORD or scrypt ADMIN_PASSWORD_HASH are both valid owner credentials.
  return Boolean(getAdminPassword() || getAdminPasswordHash());
}
function isDbConfigured() {
  return Boolean(getSupabaseUrl() && getSupabaseServiceKey());
}

/* ---------------- Catalog & shipping rules (from index.html / script.js) ---------------- */
function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function loadCatalog() {
  const map = new Map();
  try {
    const html = fs.readFileSync(path.join(BASE_DIR, "index.html"), "utf8");
    const articles = html.split(/<article\b/).slice(1);
    for (const chunk of articles) {
      const tagMatch = chunk.match(/^[\s\S]*?>/);
      if (!tagMatch) continue;
      const tag = tagMatch[0];
      if (!/class="[^"]*\bproduct\b/.test(tag)) continue;
      const attr = (name) => {
        const m = tag.match(new RegExp("\\s" + name + '="([^"]*)"'));
        return m ? decodeHtmlEntities(m[1]) : "";
      };
      const id = attr("data-id");
      const name = attr("data-name");
      const price = Number(attr("data-price"));
      if (!id || !name || !Number.isFinite(price) || price < 0) continue;
      const sizes = (attr("data-sizes") || "Free Size").split(",").map((s) => s.trim()).filter(Boolean);
      map.set(id, {
        id,
        name,
        price: Math.round(price),
        image: attr("data-image") || "images/textiles.jpg",
        sizes: sizes.length ? sizes : ["Free Size"]
      });
    }
  } catch (error) {
    console.error("Could not load product catalog from index.html:", error.message);
  }
  return map;
}

function loadShippingRules() {
  let freeShipping = 10000;
  let shippingFee = 150;
  try {
    const js = fs.readFileSync(path.join(BASE_DIR, "script.js"), "utf8");
    const freeMatch = js.match(/freeShipping\s*:\s*(\d+)/);
    const feeMatch = js.match(/shippingFee\s*:\s*(\d+)/);
    const parsedFree = freeMatch ? Number(freeMatch[1]) : NaN;
    const parsedFee = feeMatch ? Number(feeMatch[1]) : NaN;
    if (Number.isFinite(parsedFree) && parsedFree >= 0) freeShipping = parsedFree;
    if (Number.isFinite(parsedFee) && parsedFee >= 0) shippingFee = parsedFee;
  } catch { /* defaults above */ }
  return { freeShipping, shippingFee };
}

const CATALOG = loadCatalog();
const SHIPPING_RULES = loadShippingRules();
const VALID_STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"];

/* ---------------- Security headers & responses ---------------- */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://*.supabase.co",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join("; ");

function baseHeaders(extra) {
  return Object.assign({
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
  }, extra || {});
}

function sendJson(req, res, status, payload, extraHeaders) {
  const body = JSON.stringify(payload);
  const headers = baseHeaders(Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  }, extraHeaders || {}));
  res.writeHead(status, headers);
  if (req.method === "HEAD") res.end();
  else res.end(body);
}

function sendText(req, res, status, text, contentType, extraHeaders) {
  const body = String(text);
  const headers = baseHeaders(Object.assign({
    "Content-Type": contentType || "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  }, extraHeaders || {}));
  res.writeHead(status, headers);
  if (req.method === "HEAD") res.end();
  else res.end(body);
}

function redirect(req, res, location, permanent) {
  res.writeHead(permanent ? 301 : 302, baseHeaders({
    Location: location,
    "Cache-Control": permanent ? "public, max-age=3600" : "no-store"
  }));
  res.end();
}

/* ---------------- Rate limiting & CSRF origin check ---------------- */
// Fixed-window counters in a strictly bounded Map so spoofed-header floods cannot exhaust server RAM.
const RATE_BUCKET_MAX_KEYS = 10000;
const rateBuckets = new Map();

function normalizeIp(value) {
  let s = String(value || "").trim();
  if (!s) return "";
  if (s.startsWith("::ffff:")) s = s.slice(7);
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(s)) s = s.slice(0, s.lastIndexOf(":"));
  return net.isIP(s) ? s : "";
}

function isTrustedProxyIp(ip) {
  if (!ip) return false;
  if (ip === "127.0.0.1" || ip === "::1") return true;
  // Internal addresses used by reverse proxies/routers on Render, Docker and local networks.
  if (/^10\./.test(ip)) return true;
  if (/^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(ip)) return true;
  if (/^fe80:/i.test(ip)) return true;
  return false;
}

// Cloudflare's published IP ranges (https://www.cloudflare.com/ips/), embedded so we can
// prove a request actually traversed Cloudflare before trusting CF-Connecting-IP.
// Last synchronized: 2027-01-02.
const CLOUDFLARE_IP_RANGES_V4 = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22"
];
const CLOUDFLARE_IP_RANGES_V6 = [
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32"
];
const cloudflareBlockList = new net.BlockList();
for (const cidr of CLOUDFLARE_IP_RANGES_V4) {
  const [address, prefix] = cidr.split("/");
  cloudflareBlockList.addSubnet(address, Number(prefix), "ipv4");
}
for (const cidr of CLOUDFLARE_IP_RANGES_V6) {
  const [address, prefix] = cidr.split("/");
  cloudflareBlockList.addSubnet(address, Number(prefix), "ipv6");
}

function isCloudflareIp(ip) {
  if (!ip) return false;
  const family = net.isIP(ip);
  if (family !== 4 && family !== 6) return false;
  return cloudflareBlockList.check(ip, family === 4 ? "ipv4" : "ipv6");
}

function getClientIp(req) {
  const socketIp = normalizeIp(req.socket && req.socket.remoteAddress);

  // Forwarded headers are only considered when the direct TCP peer is one of our reverse
  // proxies. A direct internet client can send arbitrary X-Forwarded-For / CF headers.
  if (!isTrustedProxyIp(socketIp)) return socketIp || "unknown";

  const chain = String(req.headers["x-forwarded-for"] || "")
    .split(",")
    .map((part) => normalizeIp(part))
    .filter(Boolean);

  // Render's proxy appends the address it accepted the connection from, so the rightmost
  // XFF entries are infrastructure-controlled. Walk from the right past internal proxy hops.
  let i = chain.length - 1;
  while (i >= 0 && isTrustedProxyIp(chain[i])) i -= 1;

  if (i >= 0 && isCloudflareIp(chain[i])) {
    // The first public hop outside the internal chain is a Cloudflare edge, which proves the
    // request traversed Cloudflare. Only here is CF-Connecting-IP (written by Cloudflare) trusted.
    const cfIp = normalizeIp(req.headers["cf-connecting-ip"]);
    if (cfIp) return cfIp;
    // Defensive fallback if the CF header is absent: take the visitor hop left of the CF edge.
    let j = i - 1;
    while (j >= 0 && (isTrustedProxyIp(chain[j]) || isCloudflareIp(chain[j]))) j -= 1;
    if (j >= 0) return chain[j];
  } else if (i >= 0) {
    // Direct client to the origin: chain[i] was recorded by the trusted proxy. Attacker-chosen
    // entries further left, and any CF-Connecting-IP header, are deliberately ignored so rotating
    // spoofed headers cannot rotate the rate-limit bucket.
    return chain[i];
  }

  // No usable XFF chain: fail closed onto the shared proxy/socket bucket rather than any header.
  return socketIp || "unknown";
}

function isRateLimited(key, limit, windowMs) {
  const now = Date.now();
  if (rateBuckets.size >= RATE_BUCKET_MAX_KEYS) {
    for (const [k, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
    while (rateBuckets.size >= RATE_BUCKET_MAX_KEYS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey === undefined) break;
      rateBuckets.delete(oldestKey);
    }
  }

  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (bucket) rateBuckets.delete(key);
    bucket = { count: 1, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
    return false;
  }
  bucket.count += 1;
  return bucket.count > limit;
}

function isSameOrigin(req) {
  // Only used on state-changing POST endpoints. Modern browsers always send Origin on POST fetch.
  // Pin allowed origins to the canonical site host (plus localhost for local testing) — never trust
  // X-Forwarded-Host or an arbitrary Host header, and fail closed when Origin is missing/"null".
  const origin = req.headers.origin;
  if (!origin || origin === "null") return false;
  try {
    const parsed = new URL(origin);
    const canonical = new URL(getCanonicalOrigin());
    const host = parsed.host.toLowerCase();

    if (host === canonical.host.toLowerCase()) {
      // The production canonical site is HTTPS-only. Do not allow an HTTP Origin claiming the same host.
      return parsed.protocol === canonical.protocol;
    }

    // Local development remains available over HTTP, but only when the Host header matches the Origin.
    return parsed.protocol === "http:" &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) &&
      host === String(req.headers.host || "").toLowerCase();
  } catch {
    return false;
  }
}

function readJsonBody(req, maxBytes) {
  const limit = maxBytes || 32768;
  return new Promise((resolve, reject) => {
    let size = 0;
    let settled = false;
    const chunks = [];

    const fail = (status, publicMessage) => {
      if (settled) return;
      settled = true;
      chunks.length = 0;
      req.removeListener("data", onData);
      // Drain and discard the rest of the stream instead of destroying the socket, so the
      // client receives a clean JSON 4xx response instead of a dropped connection / 502.
      req.resume();
      reject(Object.assign(new Error(publicMessage), { status, publicMessage }));
    };

    const declaredLength = Number(req.headers["content-length"] || 0);
    if (Number.isFinite(declaredLength) && declaredLength > limit) {
      fail(413, "Request body is too large.");
      return;
    }

    function onData(chunk) {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        fail(413, "Request body is too large.");
        return;
      }
      chunks.push(chunk);
    }

    req.on("data", onData);
    req.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        if (!raw.trim()) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          reject(Object.assign(new Error("JSON body must be an object."), { status: 400, publicMessage: "Request body must be a JSON object." }));
          return;
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error("Invalid JSON body."), { status: 400, publicMessage: "Invalid JSON body." }));
      }
    });
    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
    req.on("aborted", () => {
      if (settled) return;
      settled = true;
      reject(Object.assign(new Error("Request aborted."), { status: 400, publicMessage: "Request was interrupted." }));
    });
  });
}

/* ---------------- Supabase REST + Auth helpers (no SDK needed) ---------------- */
async function supabaseFetch(pathAndQuery, options) {
  const url = getSupabaseUrl();
  const key = getSupabaseServiceKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url + pathAndQuery, Object.assign({}, options || {}, {
      signal: controller.signal,
      headers: Object.assign({
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json"
      }, (options && options.headers) || {})
    }));
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// Short-lived cache of verified Supabase users (keyed by SHA-256 of token, never raw tokens).
// Prevents repeat order refreshes from hammering Supabase Auth, while per-IP limits cap outbound checks.
const USER_TOKEN_CACHE_TTL_MS = 60 * 1000;
const USER_TOKEN_CACHE_MAX_KEYS = 2000;
const userTokenCache = new Map();

async function verifyUserToken(req) {
  const auth = String(req.headers.authorization || "");
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match || !getSupabaseUrl() || !getSupabaseAnonKey()) return null;
  const token = match[1].trim();
  if (!token || token.length > 4096) return null;

  const cacheKey = crypto.createHash("sha256").update(token).digest("hex");
  const cached = userTokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.user;
  if (cached) userTokenCache.delete(cacheKey);

  // Rate-limit outbound token verifications per IP on cache misses so attackers cannot
  // relay unlimited invalid-token requests to Supabase Auth from our server's IP address.
  if (isRateLimited("token-verify:" + getClientIp(req), 60, 5 * 60 * 1000)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(getSupabaseUrl() + "/auth/v1/user", {
      signal: controller.signal,
      headers: {
        apikey: getSupabaseAnonKey(),
        Authorization: "Bearer " + token
      }
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (!user || !user.id) return null;

    if (userTokenCache.size >= USER_TOKEN_CACHE_MAX_KEYS) {
      const now = Date.now();
      for (const [k, v] of userTokenCache) if (v.expiresAt <= now) userTokenCache.delete(k);
      while (userTokenCache.size >= USER_TOKEN_CACHE_MAX_KEYS) {
        const oldest = userTokenCache.keys().next().value;
        if (oldest === undefined) break;
        userTokenCache.delete(oldest);
      }
    }
    userTokenCache.set(cacheKey, { user, expiresAt: Date.now() + USER_TOKEN_CACHE_TTL_MS });
    return user;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- Admin session tokens (HMAC signed, revocable per process) ---------------- */
const ADMIN_TOKEN_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
// Logout revokes the current session immediately (invalidates old tokens in this running server).
let adminSessionRevokedBeforeMs = 0;

// Tokens are HMAC-signed with a dedicated key:
// - ADMIN_SESSION_SECRET (16+ chars) always wins when provided; set it explicitly for
//   hash-only deployments so owner sessions survive Render restarts/redeploys.
// - With plaintext ADMIN_PASSWORD and no explicit secret, keep the original derivation
//   (password + service key) so sessions issued before this change stay valid.
// - Hash-only mode without ADMIN_SESSION_SECRET uses a fresh random key per process, so a
//   restart safely requires a fresh owner sign-in instead of signing with the password hash.
let ephemeralAdminSessionSecret = "";
function getAdminSessionSecret() {
  const explicit = String(process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicit.length >= 16) return explicit;
  if (getAdminPassword()) {
    return getAdminPassword() + "|" + getSupabaseServiceKey() + "|jj-owner-dashboard";
  }
  if (!ephemeralAdminSessionSecret) {
    ephemeralAdminSessionSecret = crypto.randomBytes(32).toString("base64url");
  }
  return ephemeralAdminSessionSecret;
}

function signAdminToken(expMs, issuedMs) {
  return crypto.createHmac("sha256", getAdminSessionSecret()).update("admin:" + issuedMs + ":" + expMs).digest("base64url");
}

function createAdminToken() {
  const issuedMs = Date.now();
  const expMs = issuedMs + ADMIN_TOKEN_TTL_MS;
  return { token: issuedMs + "." + expMs + "." + signAdminToken(expMs, issuedMs), expiresAt: new Date(expMs).toISOString() };
}

function verifyAdminToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return false;
  const issuedMs = Number(parts[0]);
  const expMs = Number(parts[1]);
  if (!Number.isFinite(issuedMs) || !Number.isFinite(expMs) || expMs < Date.now()) return false;
  if (issuedMs > Date.now() + 60_000 || expMs - issuedMs > ADMIN_TOKEN_TTL_MS) return false;
  if (issuedMs < adminSessionRevokedBeforeMs) return false;
  const expected = Buffer.from(signAdminToken(expMs, issuedMs));
  const actual = Buffer.from(parts[2]);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function isAdminRequest(req) {
  const auth = String(req.headers.authorization || "");
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return Boolean(match && hasAdminCredential() && verifyAdminToken(match[1].trim()));
}

function safeEqualStrings(a, b) {
  const bufA = crypto.createHash("sha256").update(String(a)).digest();
  const bufB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAdminPasswordHash() {
  return String(process.env.ADMIN_PASSWORD_HASH || "").trim();
}

// Supports ADMIN_PASSWORD_HASH values in the format:
// scrypt$N$r$p$saltBase64Url$hashBase64Url
// The plaintext ADMIN_PASSWORD fallback remains for existing Render setups.
function verifyAdminPassword(password) {
  const candidate = String(password || "");
  if (!candidate) return false;

  const storedHash = getAdminPasswordHash();
  if (storedHash) {
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;

    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || N < 16384 || N > 1048576) {
      return false;
    }

    let salt;
    let expected;
    try {
      salt = Buffer.from(parts[4], "base64url");
      expected = Buffer.from(parts[5], "base64url");
    } catch {
      return false;
    }
    if (salt.length < 16 || expected.length < 32) return false;

    let actual;
    try {
      actual = crypto.scryptSync(candidate, salt, expected.length, {
        N, r, p, maxmem: 96 * 1024 * 1024
      });
    } catch {
      return false;
    }

    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  }

  const currentPassword = getAdminPassword();
  return Boolean(currentPassword) && safeEqualStrings(candidate, currentPassword);
}

/* ---------------- Validation & order helpers ---------------- */
function cleanText(value, maxLen) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function normalizeIndianPhone(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}


function istDateStamp(offsetDays) {
  const shifted = new Date(Date.now() + (5.5 * 60 + (offsetDays || 0) * 24 * 60) * 60 * 1000);
  return shifted.toISOString().slice(0, 10).replace(/-/g, "");
}

function generateOrderId() {
  const date = istDateStamp(0);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < bytes.length; i++) suffix += alphabet[bytes[i] % alphabet.length];
  return "JJ-" + date + "-" + suffix;
}

// Client proposes an ID so the WhatsApp message opened immediately on click matches the dashboard row.
// Accept it ONLY if it uses the exact shop format and a plausible current date (±1 day around IST covers
// every timezone on Earth). Anything else (e.g. JJ-20990101-ATTACK) is replaced by a fresh server ID.
// Collisions never overwrite rows (23505 retry below uses a fresh server-generated ID).
function isValidClientOrderId(value) {
  const match = /^JJ-(\d{8})-[A-Z2-9]{6}$/.exec(String(value || ""));
  if (!match) return false;
  const allowedDates = [istDateStamp(-1), istDateStamp(0), istDateStamp(1)];
  return allowedDates.includes(match[1]);
}

// Order IDs are also used in PostgREST query filters. Restrict them to a small,
// unambiguous character set so filter separators/parentheses/quotes cannot be injected.
function isSafeOrderId(value) {
  return /^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$/.test(String(value || ""));
}

function validateOrderPayload(body) {
  if (!body || typeof body !== "object") return { error: "Invalid order payload." };
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > 30) {
    return { error: "Your bag is empty or has too many items." };
  }

  const items = [];
  const merged = new Map();
  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") return { error: "Invalid item in bag." };
    const product = CATALOG.get(String(raw.id || ""));
    if (!product) return { error: "An item in your bag is no longer available." };
    const qty = Math.floor(Number(raw.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 10) return { error: "Item quantity must be between 1 and 10." };
    let size = typeof raw.size === "string" ? raw.size.trim() : "";
    if (!product.sizes.includes(size)) size = product.sizes[0];
    const key = product.id + "::" + size;
    const prev = merged.get(key);
    if (prev) prev.qty = Math.min(10, prev.qty + qty);
    else {
      const entry = { id: product.id, name: product.name, size, qty, price: product.price, image: product.image };
      merged.set(key, entry);
      items.push(entry);
    }
  }

  const rawCustomer = body.customer || {};
  const customer = {
    name: cleanText(rawCustomer.name, 80),
    phone: normalizeIndianPhone(rawCustomer.phone),
    email: cleanText(rawCustomer.email, 160).toLowerCase(),
    address: cleanText(rawCustomer.address, 300),
    city: cleanText(rawCustomer.city, 80),
    pincode: cleanText(rawCustomer.pincode, 10).replace(/\s/g, ""),
    notes: cleanText(rawCustomer.notes, 500)
  };

  if (customer.name.length < 2) return { error: "Please enter your full name." };
  if (!/^[6-9]\d{9}$/.test(customer.phone)) return { error: "Please enter a valid 10-digit Indian mobile number." };
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) return { error: "Invalid email address." };
  if (customer.address.length < 8) return { error: "Please enter your complete delivery address." };
  if (customer.city.length < 2) return { error: "Please enter your city or town." };
  if (!/^[1-9]\d{5}$/.test(customer.pincode)) return { error: "Please enter a valid 6-digit PIN code." };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = subtotal === 0 || subtotal >= SHIPPING_RULES.freeShipping ? 0 : SHIPPING_RULES.shippingFee;
  const total = subtotal + shipping;

  if (
    !Number.isFinite(subtotal) || subtotal < 0 ||
    !Number.isFinite(shipping) || shipping < 0 ||
    !Number.isFinite(total) || total < 0 ||
    total !== subtotal + shipping ||
    total > 10_000_000
  ) {
    return { error: "Order total could not be validated. Please refresh the page and try again." };
  }

  return { items, subtotal, shipping, total, customer };
}

function canUserAccessOrder(user, order) {
  if (!user || !order) return false;
  if (order.user_id && user.id && order.user_id === user.id) return true;
  if (user.email && user.email_confirmed_at && order.customer_email) {
    return String(order.customer_email).toLowerCase() === String(user.email).toLowerCase();
  }
  return false;
}

/* ---------------- API handlers ---------------- */
function handleCustomerConfig(req, res) {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) {
    sendJson(req, res, 200, { configured: false, url: "", anonKey: "" });
    return;
  }
  sendJson(req, res, 200, { configured: true, url, anonKey });
}

function handleHealth(req, res) {
  sendJson(req, res, 200, {
    ok: true,
    dbConfigured: isDbConfigured(),
    customerAuthConfigured: Boolean(getSupabaseUrl() && getSupabaseAnonKey()),
    adminConfigured: hasAdminCredential()
  });
}

// Lightweight keep-alive for BOTH Render (15-min idle sleep) and Supabase (7-day inactivity pause):
// - Runs a HEAD query via PostgREST: touches the database while returning ZERO customer rows.
// - Coalesces concurrent requests and caches results (4 min on success, 10s on failure), so bursts
//   of pings can never hammer Supabase (at most 1 DB probe per 4 min per instance when healthy).
// - Kept separate from /api/health so Render's healthCheckPath never fails on a Supabase hiccup.
const KEEP_WARM_OK_TTL_MS = 4 * 60 * 1000;
const KEEP_WARM_FAIL_TTL_MS = 10 * 1000;
const keepWarmDbState = { lastOkAt: 0, lastFailAt: 0, inFlight: null };

function probeDatabaseOnce() {
  if (!isDbConfigured()) return Promise.resolve(false);
  return supabaseFetch("/rest/v1/customer_orders?select=order_id", { method: "HEAD" })
    .then(result => Boolean(result && result.ok))
    .catch(() => false);
}

async function handleKeepWarm(req, res) {
  const now = Date.now();
  if (keepWarmDbState.lastOkAt && now - keepWarmDbState.lastOkAt < KEEP_WARM_OK_TTL_MS) {
    sendJson(req, res, 200, { ok: true, db: true, cached: true });
    return;
  }
  if (keepWarmDbState.lastFailAt && now - keepWarmDbState.lastFailAt < KEEP_WARM_FAIL_TTL_MS) {
    sendJson(req, res, 503, { ok: false, db: false, cached: true });
    return;
  }
  if (!keepWarmDbState.inFlight) {
    keepWarmDbState.inFlight = probeDatabaseOnce()
      .then(ok => {
        if (ok) keepWarmDbState.lastOkAt = Date.now();
        else keepWarmDbState.lastFailAt = Date.now();
        return ok;
      })
      .catch(() => {
        keepWarmDbState.lastFailAt = Date.now();
        return false;
      })
      .finally(() => {
        keepWarmDbState.inFlight = null;
      });
  }
  const ok = await keepWarmDbState.inFlight;
  sendJson(req, res, ok ? 200 : 503, { ok, db: ok, cached: false });
}

async function handleCreateOrder(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, code: "forbidden", error: "Cross-origin order requests are blocked." });
    return;
  }
  if (isRateLimited("order:" + getClientIp(req), 12, 10 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, code: "rate_limited", error: "Too many orders from this connection. Please use WhatsApp to place your order." }, { "Retry-After": "600" });
    return;
  }

  const body = await readJsonBody(req, 32768);
  const validated = validateOrderPayload(body);
  if (validated.error) {
    sendJson(req, res, 400, { ok: false, code: "validation", error: validated.error });
    return;
  }

  const { items, subtotal, shipping, total, customer } = validated;
  // Extra per-phone cap stops fake-order spam even if an attacker rotates IP addresses.
  if (isRateLimited("order-phone:" + customer.phone, 8, 60 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, code: "rate_limited", error: "Several orders were already placed for this mobile number. Please message us on WhatsApp to place another order." }, { "Retry-After": "3600" });
    return;
  }
  const requestedOrderId = cleanText(body.orderId, 40).toUpperCase();
  let orderId = isValidClientOrderId(requestedOrderId) ? requestedOrderId : generateOrderId();

  const authUser = await verifyUserToken(req);
  const verifiedEmail = authUser && authUser.email_confirmed_at && authUser.email
    ? String(authUser.email).toLowerCase()
    : null;

  const row = {
    order_id: orderId,
    user_id: authUser ? authUser.id : null,
    customer_email: verifiedEmail || customer.email || null,
    items,
    subtotal,
    shipping,
    total,
    payment_method: "Cash on Delivery",
    status: "placed",
    cancelled_at: null,
    customer: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      city: customer.city,
      pincode: customer.pincode,
      notes: customer.notes
    }
  };

  if (!isDbConfigured()) {
    // WhatsApp is the primary confirmation channel; order still succeeds if DB is not set up.
    sendJson(req, res, 200, {
      ok: true,
      savedToStore: false,
      order: Object.assign({}, row, { created_at: new Date().toISOString() })
    });
    return;
  }

  // Retry up to 3 times if a random order ID ever collides (primary key 23505)
  let result = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    row.order_id = orderId;
    result = await supabaseFetch("/rest/v1/customer_orders", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(row)
    });
    if (result.ok || !result.data || result.data.code !== "23505") break;
    orderId = generateOrderId();
  }

  if (!result.ok) {
    console.error("Supabase order insert failed:", result.status, JSON.stringify(result.data));
    sendJson(req, res, 200, {
      ok: true,
      savedToStore: false,
      warning: "database_save_failed",
      order: Object.assign({}, row, { created_at: new Date().toISOString() })
    });
    return;
  }

  const savedRow = Array.isArray(result.data) && result.data[0] ? result.data[0] : row;
  sendJson(req, res, 200, { ok: true, savedToStore: true, order: savedRow });
}

async function handleCancelOrder(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, code: "forbidden", error: "Cross-origin request blocked." });
    return;
  }
  if (isRateLimited("cancel:" + getClientIp(req), 30, 10 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, code: "rate_limited", error: "Too many requests. Please try again shortly." }, { "Retry-After": "600" });
    return;
  }

  const body = await readJsonBody(req, 8192);
  const orderId = cleanText(body.orderId, 40);
  if (!isSafeOrderId(orderId)) {
    sendJson(req, res, 400, { ok: false, code: "invalid_order", error: "Invalid order ID." });
    return;
  }

  // A phone number is not proof of identity (browsers auto-fill it from localStorage).
  // Only a signed-in user whose verified account owns the order may change database status directly.
  // Guests cancel via WhatsApp confirmation; non-owners get a uniform response (no order-existence oracle).
  const authUser = await verifyUserToken(req);
  if (!authUser || !orderId || !isDbConfigured()) {
    sendJson(req, res, 200, {
      ok: true,
      cancelledInStore: false,
      code: "whatsapp_required"
    });
    return;
  }

  const lookup = await supabaseFetch("/rest/v1/customer_orders?order_id=eq." + encodeURIComponent(orderId) + "&select=*&limit=1");
  if (!lookup.ok) {
    console.error("Supabase order lookup failed:", lookup.status, JSON.stringify(lookup.data));
    sendJson(req, res, 502, { ok: false, code: "db_error", error: "Could not reach order database. Please cancel on WhatsApp." });
    return;
  }
  const order = Array.isArray(lookup.data) ? lookup.data[0] : null;
  if (!order || !canUserAccessOrder(authUser, order)) {
    sendJson(req, res, 200, {
      ok: true,
      cancelledInStore: false,
      code: "whatsapp_required"
    });
    return;
  }

  if (order.status === "shipped" || order.status === "delivered") {
    sendJson(req, res, 409, { ok: false, code: "not_cancellable", error: "This order has already been shipped or delivered. Please message us on WhatsApp for help." });
    return;
  }
  if (order.status === "cancelled") {
    sendJson(req, res, 200, { ok: true, cancelledInStore: true, savedToStore: true, alreadyCancelled: true });
    return;
  }

  const nowIso = new Date().toISOString();
  const updated = await supabaseFetch(
    "/rest/v1/customer_orders?order_id=eq." + encodeURIComponent(orderId) + "&status=in.(placed,confirmed)",
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status: "cancelled", cancelled_at: nowIso })
    }
  );

  if (!updated.ok) {
    console.error("Supabase order cancel failed:", updated.status, JSON.stringify(updated.data));
    sendJson(req, res, 502, { ok: false, code: "db_error", error: "Could not update order status. Please cancel on WhatsApp." });
    return;
  }

  // The status filter (placed/confirmed) can match zero rows when the order changed
  // between lookup and PATCH — e.g. the owner marked it shipped concurrently. PostgREST
  // then returns an empty array; without this check we would falsely report cancellation.
  if (!Array.isArray(updated.data) || !updated.data[0]) {
    sendJson(req, res, 409, {
      ok: false,
      code: "not_cancellable",
      error: "This order's status just changed (it may already be confirmed or shipped). Please refresh your orders, or message us on WhatsApp for help."
    });
    return;
  }

  sendJson(req, res, 200, { ok: true, cancelledInStore: true, savedToStore: true });
}

// Removing an order from "Your Orders" only affects the customer's own browser.
// Boutique order records (including cancelled orders) are never deleted by public endpoints.
async function handleDeleteOrder(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, code: "forbidden", error: "Cross-origin request blocked." });
    return;
  }
  if (isRateLimited("delete:" + getClientIp(req), 30, 10 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, code: "rate_limited", error: "Too many requests. Please try again shortly." }, { "Retry-After": "600" });
    return;
  }
  await readJsonBody(req, 8192);
  sendJson(req, res, 200, { ok: true, removedFromStore: false, code: "local_only" });
}

async function handleMyOrders(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, error: "Cross-origin request blocked." });
    return;
  }
  if (isRateLimited("my-orders:" + getClientIp(req), 60, 5 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, error: "Too many order refresh requests. Please wait a few minutes and try again." }, { "Retry-After": "300" });
    return;
  }
  const authUser = await verifyUserToken(req);
  if (!authUser) {
    sendJson(req, res, 401, { ok: false, error: "Your sign-in session has expired. Please verify your email again." });
    return;
  }
  if (!isDbConfigured()) {
    sendJson(req, res, 503, { ok: false, error: "Order database is not configured." });
    return;
  }
  const filters = [];
  filters.push("user_id.eq." + encodeURIComponent(String(authUser.id)));
  if (authUser.email && authUser.email_confirmed_at) {
    // Strict mailbox whitelist AND percent-encode the filter value so characters such as
    // %2c (comma), %28/%29 (parentheses) can never break out into extra PostgREST or=(...)
    // branches and expose other customers' orders.
    const cleanEmail = String(authUser.email).trim().toLowerCase();
    if (cleanEmail.length <= 254 && /^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(cleanEmail)) {
      filters.push("customer_email.eq." + encodeURIComponent(cleanEmail));
    }
  }
  const query = "/rest/v1/customer_orders?or=(" + filters.join(",") + ")&order=created_at.desc&limit=50";
  const result = await supabaseFetch(query);
  if (!result.ok) {
    console.error("Supabase my-orders query failed:", result.status, JSON.stringify(result.data));
    sendJson(req, res, 502, { ok: false, error: "Could not load synced orders right now." });
    return;
  }
  sendJson(req, res, 200, { ok: true, orders: Array.isArray(result.data) ? result.data : [] });
}

async function handleAdminLogin(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, error: "Cross-origin request blocked." });
    return;
  }
  const ip = getClientIp(req);
  if (isRateLimited("admin-login:" + ip, 10, 15 * 60 * 1000)) {
    sendJson(req, res, 429, { ok: false, error: "Too many sign-in attempts. Please wait 15 minutes and try again." }, { "Retry-After": "900" });
    return;
  }
  if (!hasAdminCredential()) {
    sendJson(req, res, 503, { ok: false, error: "Owner sign-in is not configured yet. Add ADMIN_PASSWORD or ADMIN_PASSWORD_HASH in the Render environment variables, then redeploy." });
    return;
  }
  const body = await readJsonBody(req, 4096);
  const password = String(body.password || "");
  if (!password || !verifyAdminPassword(password)) {
    sendJson(req, res, 401, { ok: false, error: "Incorrect password. Please try again." });
    return;
  }
  sendJson(req, res, 200, Object.assign({ ok: true }, createAdminToken()));
}

async function handleAdminLogout(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, error: "Cross-origin request blocked." });
    return;
  }
  if (!isAdminRequest(req)) {
    sendJson(req, res, 401, { ok: false, error: "Your admin session expired or is invalid. Please sign in again." });
    return;
  }
  // Invalidate currently issued admin sessions in this running server instance.
  adminSessionRevokedBeforeMs = Date.now();
  sendJson(req, res, 200, { ok: true });
}

async function handleAdminOrders(req, res) {
  if (!isAdminRequest(req)) {
    sendJson(req, res, 401, { ok: false, error: "Your admin session expired or is invalid. Please sign in again." });
    return;
  }
  if (!isDbConfigured()) {
    sendJson(req, res, 200, {
      ok: true,
      dbConfigured: false,
      orders: [],
      error: "Supabase database is not connected yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on Render and run supabase-schema.sql."
    });
    return;
  }
  const result = await supabaseFetch("/rest/v1/customer_orders?select=*&order=created_at.desc&limit=300");
  if (!result.ok) {
    console.error("Supabase admin orders query failed:", result.status, JSON.stringify(result.data));
    sendJson(req, res, 502, {
      ok: false,
      dbConfigured: true,
      error: "Database query failed. Make sure you ran the latest supabase-schema.sql in your Supabase SQL Editor."
    });
    return;
  }
  const orders = Array.isArray(result.data) ? result.data : [];
  const stats = { total: orders.length, placed: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0, pendingCodValue: 0 };
  for (const o of orders) {
    if (Object.prototype.hasOwnProperty.call(stats, o.status)) stats[o.status] += 1;
    if (o.status === "placed" || o.status === "confirmed" || o.status === "shipped") {
      stats.pendingCodValue += Number(o.total) || 0;
    }
  }
  sendJson(req, res, 200, { ok: true, dbConfigured: true, orders, stats });
}

async function handleAdminUpdateStatus(req, res) {
  if (!isSameOrigin(req)) {
    sendJson(req, res, 403, { ok: false, error: "Cross-origin request blocked." });
    return;
  }
  if (!isAdminRequest(req)) {
    sendJson(req, res, 401, { ok: false, error: "Your admin session expired. Please sign in again." });
    return;
  }
  if (!isDbConfigured()) {
    sendJson(req, res, 503, { ok: false, error: "Supabase database is not connected." });
    return;
  }
  const body = await readJsonBody(req, 8192);
  const orderId = cleanText(body.orderId, 40);
  const status = cleanText(body.status, 20).toLowerCase();
  if (!isSafeOrderId(orderId) || !VALID_STATUSES.includes(status)) {
    sendJson(req, res, 400, { ok: false, error: "Invalid order ID or status." });
    return;
  }
  const patch = {
    status,
    cancelled_at: status === "cancelled" ? new Date().toISOString() : null
  };
  const result = await supabaseFetch("/rest/v1/customer_orders?order_id=eq." + encodeURIComponent(orderId), {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch)
  });
  if (!result.ok) {
    console.error("Supabase admin status update failed:", result.status, JSON.stringify(result.data));
    sendJson(req, res, 502, { ok: false, error: "Could not update status in the database." });
    return;
  }
  if (!Array.isArray(result.data) || !result.data[0]) {
    sendJson(req, res, 404, { ok: false, code: "not_found", error: "Order not found in the database — it may have already been removed." });
    return;
  }
  sendJson(req, res, 200, { ok: true, order: result.data[0] });
}

/* ---------------- Static file serving (strict allowlist) ---------------- */
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

/* ---------------- Custom boutique error pages (404 / 500 / etc.) ---------------- */
const ERROR_PAGE_CONTENT = {
  400: {
    titleTag: "Bad Request",
    eyebrow: "Error 400 · Invalid Link",
    heading: "That link <em>didn’t look right.</em>",
    message: "The web address may contain incomplete or extra characters. Returning to our homepage is the quickest way back to our collection.",
    titleText: "That link didn’t look right.",
    waText: "Hello JJ Gahanalaya & Bostralaya, I opened a link on your website that did not work. Please help me find what I need."
  },
  403: {
    titleTag: "Access Restricted",
    eyebrow: "Error 403 · Restricted Access",
    heading: "This page is <em>private or restricted.</em>",
    message: "This area isn’t open for public browsing. You can return to our storefront to explore the collection or check your orders.",
    titleText: "This page is restricted",
    waText: "Hello JJ Gahanalaya & Bostralaya, I need help with something on your website."
  },
  404: {
    titleTag: "Page Not Found",
    eyebrow: "Error 404 · Page Not Found",
    heading: "A loose thread — <br /><em>we couldn’t find this page.</em>",
    message: "The link may be old, mistyped, or moved. Your shopping bag and orders on this device are safe — let’s take you straight back to our handloom collection.",
    titleText: "We couldn’t find this page.",
    waText: "Hello JJ Gahanalaya & Bostralaya, I am browsing your website and need some help."
  },
  405: {
    titleTag: "Method Not Allowed",
    eyebrow: "Error 405 · Action Not Allowed",
    heading: "That action isn’t <em>available here.</em>",
    message: "This address only accepts normal page visits and links. Head back to our storefront to continue browsing or placing an order.",
    titleText: "That action isn’t available here.",
    waText: "Hello JJ Gahanalaya & Bostralaya, I need help placing an order on your website."
  },
  429: {
    titleTag: "Too Many Requests",
    eyebrow: "Error 429 · Too Many Requests",
    heading: "You’re moving a little <em>too fast for us.</em>",
    message: "Too many requests came from your connection in a short time. Please wait a minute, then tap Try Again to reload the page.",
    titleText: "Too many requests — please try again shortly.",
    waText: "Hello JJ Gahanalaya & Bostralaya, I would like to place an order on WhatsApp please."
  },
  500: {
    titleTag: "Something Went Wrong",
    eyebrow: "Error 500 · Server Error",
    heading: "Something went wrong <br /><em>on our side.</em>",
    message: "An unexpected error interrupted this page. Your shopping bag saved on this device is safe — please try again in a moment, or message us on WhatsApp and we’ll help you directly.",
    titleText: "Something went wrong on our side.",
    waText: "Hello JJ Gahanalaya & Bostralaya, your website showed an error. I would like to place an order or get help."
  },
  502: {
    titleTag: "Server Connection Issue",
    eyebrow: "Error 502 · Connection Issue",
    heading: "We’re having trouble <br /><em>reaching our server.</em>",
    message: "One of our server connections didn’t respond properly just now. This is usually brief — please tap Try Again in a moment.",
    titleText: "We’re having trouble reaching our server.",
    waText: "Hello JJ Gahanalaya & Bostralaya, your website is having trouble loading. Please help me with an order."
  },
  503: {
    titleTag: "Temporarily Unavailable",
    eyebrow: "Error 503 · Temporarily Unavailable",
    heading: "We’re taking a short pause — <br /><em>back in a moment.</em>",
    message: "Our website server is busy or restarting briefly. This usually clears within a minute — please tap Try Again shortly.",
    titleText: "We’re briefly unavailable.",
    waText: "Hello JJ Gahanalaya & Bostralaya, your website is briefly unavailable. I would like to place an order on WhatsApp."
  },
  504: {
    titleTag: "Request Timed Out",
    eyebrow: "Error 504 · Gateway Timeout",
    heading: "Our server is <em>taking its time.</em>",
    message: "The server took longer than expected to respond. Please check that you’re online and tap Try Again to load the page again.",
    titleText: "The server took too long to respond.",
    waText: "Hello JJ Gahanalaya & Bostralaya, your website is running slowly. Please help me with an order on WhatsApp."
  }
};

const errorTemplateCache = Object.create(null);

function loadErrorTemplate(fileName) {
  if (Object.prototype.hasOwnProperty.call(errorTemplateCache, fileName)) {
    return errorTemplateCache[fileName];
  }
  let content = null;
  try {
    content = fs.readFileSync(path.join(BASE_DIR, fileName), "utf8");
  } catch (error) {
    console.error("Could not read error template " + fileName + ":", error.message);
  }
  errorTemplateCache[fileName] = content;
  return content;
}

function escapeHtmlPage(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getRequestPathname(req) {
  try {
    return new URL(req.url || "/", "http://localhost").pathname;
  } catch {
    return String(req.url || "/").split("?")[0];
  }
}

// Only show full HTML error pages for page navigations (browsers, Googlebot, curl on extensionless paths).
// Keep missing images/scripts and non-HTML API-style requests small and plain-text.
function wantsHtmlErrorPage(req, pathname) {
  const p = String(pathname || getRequestPathname(req));
  if (p.startsWith("/api/") || p.startsWith("/images/")) return false;
  let decoded = p;
  try { decoded = decodeURIComponent(p); } catch { /* malformed URI: keep raw for extension check */ }
  const ext = path.extname(decoded.split("?")[0]).toLowerCase();
  const plainExtensions = new Set([
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".avif", ".bmp",
    ".css", ".js", ".mjs", ".cjs", ".map", ".json", ".xml", ".txt", ".pdf", ".zip",
    ".woff", ".woff2", ".ttf", ".otf", ".mp4", ".webm", ".mp3", ".wav", ".webmanifest"
  ]);
  if (plainExtensions.has(ext)) return false;

  const accept = String((req.headers && req.headers.accept) || "");
  if (accept && !accept.includes("text/html") && !accept.includes("*/*")) return false;
  return true;
}

function sendErrorPage(req, res, status, extraHeaders) {
  if (res.headersSent || res.writableEnded) { res.end(); return; }
  const code = Number.isInteger(status) && status >= 400 && status < 600 ? status : 500;

  try {
    const is404 = code === 404;
    let template = loadErrorTemplate(is404 ? "404.html" : "error.html");
    let info = ERROR_PAGE_CONTENT[code] || (code >= 500 ? ERROR_PAGE_CONTENT[500] : null);

    if (!info) {
      // Generic 4xx fallback for uncommon statuses (e.g. 418, 451) — never uses request-supplied text.
      info = {
        titleTag: "Request Could Not Be Processed",
        eyebrow: "Error " + code + " · Request Notice",
        heading: "We couldn’t complete <em>that request.</em>",
        message: "Something about that page request could not be completed. Please head back to our homepage to continue browsing our boutique.",
        titleText: "We couldn’t complete that request.",
        waText: "Hello JJ Gahanalaya & Bostralaya, I need help browsing your website."
      };
    }

    // If 404.html is somehow unreadable, fall back to error.html with 404 copy.
    if (!template && is404) {
      template = loadErrorTemplate("error.html");
      info = Object.assign({}, ERROR_PAGE_CONTENT[404], {
        heading: ERROR_PAGE_CONTENT[404].titleText,
        titleTag: ERROR_PAGE_CONTENT[404].titleTag
      });
    }

    let body;
    if (template) {
      const waUrl = "https://wa.me/919394165327?text=" + encodeURIComponent(info.waText);
      const tokens = {
        "{{PAGE_TITLE}}": escapeHtmlPage(info.titleTag + " (" + code + ") — JJ Gahanalaya and Bostralaya"),
        "{{STATUS_CODE}}": escapeHtmlPage(code),
        "{{STATUS_EYEBROW}}": escapeHtmlPage(info.eyebrow),
        "{{STATUS_HEADING}}": info.heading, // trusted hardcoded HTML from ERROR_PAGE_CONTENT above only
        "{{STATUS_MESSAGE}}": escapeHtmlPage(info.message),
        "{{WA_URL}}": escapeHtmlPage(waUrl)
      };
      body = template.replace(/\{\{[A-Z_]+\}\}/g, (match) => (
        Object.prototype.hasOwnProperty.call(tokens, match) ? tokens[match] : ""
      ));
    } else {
      // Ultimate last-resort fallback if HTML template files are missing on disk.
      body = '<!DOCTYPE html><html lang="en-IN"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />' +
        '<meta name="robots" content="noindex, follow" /><title>' + escapeHtmlPage(code + " — JJ Gahanalaya and Bostralaya") + '</title></head>' +
        '<body style="margin:0;padding:64px 24px;background:#FAF7F2;color:#1A1716;font-family:Georgia,serif;text-align:center;">' +
        '<p style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:.2em;color:#7A5A20;">JJ GAHANALAYA AND BOSTRALAYA</p>' +
        '<h1 style="font-weight:600;">' + escapeHtmlPage(info.titleText) + '</h1>' +
        '<p style="font-family:Arial,sans-serif;color:#4A433C;">Error ' + code + ' · <a style="color:#1A1716;" href="/">Back to Home</a> · ' +
        '<a style="color:#1E7B53;" href="https://wa.me/919394165327">WhatsApp Us</a></p></body></html>';
    }

    const headers = baseHeaders(Object.assign({
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, follow"
    }, extraHeaders || {}));
    res.writeHead(code, headers);
    if (req.method === "HEAD") res.end();
    else res.end(body);
  } catch (error) {
    console.error("Error page rendering failed:", error && error.message ? error.message : error);
    try {
      if (!res.headersSent) sendText(req, res, code, "Something went wrong. Please visit https://jj-gahanalaya-bostralaya.onrender.com/");
      else res.end();
    } catch { /* socket already closed */ }
  }
}

function sendPageError(req, res, status, extraHeaders) {
  if (res.headersSent || res.writableEnded) { res.end(); return; }
  const code = Number.isInteger(status) && status >= 400 && status < 600 ? status : 500;
  if (wantsHtmlErrorPage(req, getRequestPathname(req))) {
    sendErrorPage(req, res, code, extraHeaders);
    return;
  }
  const plainMap = {
    400: "Bad request",
    403: "Forbidden",
    404: "Not found",
    405: "Method not allowed",
    429: "Too many requests"
  };
  const text = plainMap[code] || (code >= 500 ? "Something went wrong on our side. Please try again." : "Request could not be processed");
  sendText(req, res, code, text, "text/plain; charset=utf-8", extraHeaders);
}

function serveFile(req, res, fullPath, options) {
  const opts = options || {};
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendPageError(req, res, 404);
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    const headers = baseHeaders({
      "Content-Type": mime,
      "Content-Length": stat.size,
      "Cache-Control": opts.noCache ? "no-cache" : "public, max-age=3600"
    });
    if (mime.startsWith("image/")) {
      // Public product/share images must load inside external link-preview clients.
      headers["Cross-Origin-Resource-Policy"] = "cross-origin";
    }
    if (mime.startsWith("text/html")) {
      headers["Content-Security-Policy"] = CSP;
      if (opts.noIndex) headers["X-Robots-Tag"] = "noindex, nofollow";
    }
    res.writeHead(200, headers);
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = fs.createReadStream(fullPath);
    stream.on("error", () => {
      if (!res.headersSent) sendPageError(req, res, 500);
      else res.destroy();
    });
    stream.pipe(res);
  });
}

function isSafeImageName(name) {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) &&
    !name.includes("..") &&
    /\.(jpe?g|png|webp|svg|ico)$/i.test(name);
}

function handleStatic(req, res, rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    sendPageError(req, res, 400);
    return;
  }

  if (decoded.includes("\0") || decoded.includes("\\") || decoded.split("/").includes("..")) {
    sendPageError(req, res, 400);
    return;
  }

  const pathname = decoded.replace(/\/+$/, "") || "/";

  if (pathname === "/" || pathname === "/index.html" || pathname === "/index.htm") {
    serveFile(req, res, path.join(BASE_DIR, "index.html"), { noCache: true });
    return;
  }

  if (pathname === "/JJGB.html" || pathname === "/JJGB") {
    redirect(req, res, "/", true);
    return;
  }

  if (pathname === "/admin" || pathname === "/admin.html") {
    serveFile(req, res, path.join(BASE_DIR, "admin.html"), { noCache: true, noIndex: true });
    return;
  }

  if (pathname === "/robots.txt") {
    const origin = getCanonicalOrigin();
    sendText(req, res, 200, "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: " + origin + "/sitemap.xml\n", "text/plain; charset=utf-8");
    return;
  }

  if (pathname === "/sitemap.xml") {
    const origin = getCanonicalOrigin();
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + origin + '/</loc></url></urlset>\n';
    sendText(req, res, 200, xml, "application/xml; charset=utf-8");
    return;
  }

  if (pathname === "/favicon.ico") {
    serveFile(req, res, path.join(IMAGES_DIR, "favicon.ico"), { noCache: true });
    return;
  }

  const publicRootFiles = {
    "/styles.css": "styles.css",
    "/script.js": "script.js",
    "/admin.js": "admin.js",
    "/supabase.min.js": "supabase.min.js",
    "/error-page.js": "error-page.js"
  };
  if (publicRootFiles[pathname]) {
    serveFile(req, res, path.join(BASE_DIR, publicRootFiles[pathname]), { noCache: true });
    return;
  }

  if (pathname.startsWith("/images/")) {
    const fileName = pathname.slice("/images/".length);
    if (!isSafeImageName(fileName)) {
      sendPageError(req, res, 404);
      return;
    }
    const fullPath = path.resolve(IMAGES_DIR, fileName);
    if (!fullPath.startsWith(IMAGES_DIR + path.sep)) {
      sendPageError(req, res, 403);
      return;
    }
    serveFile(req, res, fullPath);
    return;
  }

  sendPageError(req, res, 404);
}

/* ---------------- Request router ---------------- */
const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, "http://localhost");
  } catch {
    res.writeHead(400, baseHeaders());
    res.end();
    return;
  }
  const pathname = url.pathname;

  const handleError = (error) => {
    if (!error || res.headersSent || res.writableEnded) return;
    const rawStatus = Number(error.status);
    const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    if (status >= 500) console.error("Request error:", error);
    // Never expose internal exception messages (stack/SQL/library details) to clients.
    const message = status >= 500
      ? "Something went wrong on our side. Please try again."
      : (error.publicMessage || "Invalid request.");
    if (!res.headersSent && !res.writableEnded) {
      if (pathname.startsWith("/api/")) {
        sendJson(req, res, status, { ok: false, error: message });
      } else {
        sendPageError(req, res, status);
      }
    }
  };

  const run = (fn) => {
    Promise.resolve().then(() => fn(req, res)).catch(handleError);
  };

  const method = req.method || "GET";
  const isRead = method === "GET" || method === "HEAD";

  if (pathname.startsWith("/api/")) {
    // Global per-IP flood guard across all API routes (generous for real shoppers and the dashboard)
    if (isRateLimited("api-global:" + getClientIp(req), 240, 60 * 1000)) {
      sendJson(req, res, 429, { ok: false, code: "rate_limited", error: "Too many requests. Please slow down and try again shortly." }, { "Retry-After": "60" });
      return;
    }
    if (isRead && pathname === "/api/customer-config") { run(handleCustomerConfig); return; }
    if (isRead && pathname === "/api/health") { run(handleHealth); return; }
    if (isRead && pathname === "/api/keep-warm") { run(handleKeepWarm); return; }
    if (method === "POST" && pathname === "/api/orders") { run(handleCreateOrder); return; }
    if (method === "POST" && pathname === "/api/orders/cancel") { run(handleCancelOrder); return; }
    if (method === "POST" && pathname === "/api/orders/delete") { run(handleDeleteOrder); return; }
    if (method === "POST" && pathname === "/api/my-orders") { run(handleMyOrders); return; }
    if (method === "POST" && pathname === "/api/admin/login") { run(handleAdminLogin); return; }
    if (method === "POST" && pathname === "/api/admin/logout") { run(handleAdminLogout); return; }
    if (method === "GET" && pathname === "/api/admin/orders") { run(handleAdminOrders); return; }
    if (method === "POST" && pathname === "/api/admin/orders/status") { run(handleAdminUpdateStatus); return; }

    sendJson(req, res, 404, { ok: false, error: "Unknown API endpoint." });
    return;
  }

  if (isRead) {
    try {
      handleStatic(req, res, pathname);
    } catch (error) {
      handleError(error);
    }
    return;
  }

  sendPageError(req, res, 405, { Allow: "GET, HEAD" });
});

// Bound slow or stalled request sockets (DoS hardening; normal JSON bodies are <=32KB and finish in seconds).
server.requestTimeout = 45 * 1000;
server.headersTimeout = 20 * 1000;
server.keepAliveTimeout = 10 * 1000;

function startRenderSelfWarm() {
  const externalUrl = String(process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");
  if (process.env.RENDER !== "true" || !externalUrl) return;

  const warmUrl = externalUrl + "/api/keep-warm";
  const ping = async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const response = await fetch(warmUrl + "?selfwarm=" + Date.now(), {
        signal: controller.signal,
        cache: "no-store"
      });
      clearTimeout(timeout);
      if (!response.ok) console.warn("Self-warm health check returned HTTP " + response.status);
    } catch (error) {
      console.warn("Self-warm health check failed:", error && error.message ? error.message : error);
    }
  };

  // Once awake, a public-URL ping to the DB-warming route every 5 minutes keeps both Render
  // (15-min idle timer) and Supabase (7-day inactivity pause) warm without touching customer rows.
  const initialTimer = setTimeout(ping, 20 * 1000);
  const intervalTimer = setInterval(ping, 5 * 60 * 1000);
  if (typeof initialTimer.unref === "function") initialTimer.unref();
  if (typeof intervalTimer.unref === "function") intervalTimer.unref();
}

if (require.main === module) {
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error("Port " + PORT + " is already in use. Close the other server or set a different PORT environment variable.");
    } else {
      console.error("Server error:", err);
    }
    process.exit(1);
  });
  server.listen(PORT, "0.0.0.0", () => {
    console.log("JJ Gahanalaya and Bostralaya server listening on port " + PORT);
    console.log("Storefront: http://localhost:" + PORT + "  |  Owner dashboard: http://localhost:" + PORT + "/admin");
    if (!hasAdminCredential()) {
      console.log("Note: ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) not set — owner dashboard login is disabled until added.");
    } else if (!getAdminPasswordHash() && getAdminPassword().length < 12) {
      console.log("Security note: ADMIN_PASSWORD is shorter than 12 characters. Use a long random password in Render Environment settings.");
    } else if (getAdminPasswordHash() && !getAdminPassword()) {
      console.log("Owner dashboard: hash-only credential mode (ADMIN_PASSWORD_HASH). Set ADMIN_SESSION_SECRET to keep sessions valid across restarts; otherwise every restart requires sign-in again.");
    }
    if (!isDbConfigured()) console.log("Note: Supabase service key not set — orders are confirmed via WhatsApp + browser history only.");
    startRenderSelfWarm();
  });
}

module.exports = server;

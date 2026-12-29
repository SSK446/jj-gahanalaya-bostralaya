/* Backend for JJ Gahanalaya and Bostralaya.
 *
 * Serves the static site (index.html, styles.css, script.js, images/) and
 * exposes the Razorpay Standard Checkout endpoints:
 *   - GET  /api/config        -> publishes the Razorpay key id (public only)
 *   - POST /api/create-order  -> creates a Razorpay order via the Razorpay API
 *   - POST /api/verify-payment -> verifies the HMAC-SHA256 signature of a payment
 *
 * Environment variables (also loaded from a local .env file):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
 */
"use strict";

const http = require("http");
const https = require("https");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const BASE_DIR = __dirname;
const PORT = Number(process.env.PORT) || 5000;

/* Load .env (if present) without overriding existing environment variables. */
function loadDotEnv() {
  try {
    const text = fs.readFileSync(path.join(BASE_DIR, ".env"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const idx = trimmed.indexOf("=");
      const key = trimmed.slice(0, idx).trim();
      const value = trimmed.slice(idx + 1).trim();
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch (err) {
    // .env is optional
  }
}
loadDotEnv();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || "";
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";

/* ---------- helpers ---------- */

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req, callback) {
  let data = "";
  req.on("data", (chunk) => {
    data += chunk;
  });
  req.on("end", () => {
    try {
      callback(JSON.parse(data));
    } catch (err) {
      callback(null);
    }
  });
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/* Create an order with the Razorpay API (HTTP Basic auth: key_id:key_secret). */
function createOrderWithRazorpay(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      amount: payload.amount,
      currency: payload.currency,
      receipt: payload.receipt,
    });
    const auth = Buffer.from(RAZORPAY_KEY_ID + ":" + RAZORPAY_KEY_SECRET).toString("base64");
    const req = https.request(
      {
        hostname: "api.razorpay.com",
        path: "/v1/orders",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Basic " + auth,
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(raw));
            } catch (err) {
              reject(err);
            }
          } else {
            const error = new Error("Razorpay API error (HTTP " + res.statusCode + ")");
            error.statusCode = res.statusCode;
            reject(error);
          }
        });
      }
    );
    req.setTimeout(15000, () => req.destroy(new Error("Razorpay API request timed out.")));
    req.on("error", reject);
    req.end(body);
  });
}

/* Verify the Razorpay payment signature:
 * expected = hex(HMAC-SHA256(key_secret, order_id + "|" + payment_id)) */
function verifyPaymentSignature(orderId, paymentId, signature) {
  const expected = crypto
    .createHmac("sha256", RAZORPAY_KEY_SECRET)
    .update(orderId + "|" + paymentId)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/* ---------- API handlers ---------- */

function handleConfig(req, res) {
  if (!RAZORPAY_KEY_ID) {
    sendJson(res, 500, { error: "RAZORPAY_KEY_ID is not configured." });
    return;
  }
  sendJson(res, 200, { razorpayKeyId: RAZORPAY_KEY_ID });
}

function handleCreateOrder(req, res) {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    sendJson(res, 401, { error: "Razorpay credentials are not configured." });
    return;
  }
  readBody(req, (payload) => {
    if (!isPlainObject(payload)) {
      sendJson(res, 400, { error: "Request body must be a JSON object." });
      return;
    }
    const amount = payload.amount;
    const currency = payload.currency === undefined ? "INR" : payload.currency;
    const receipt = payload.receipt;
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 100) {
      sendJson(res, 400, { error: "amount must be an integer of at least 100 paise." });
      return;
    }
    if (typeof currency !== "string" || !currency) {
      sendJson(res, 400, { error: "currency must be a non-empty string." });
      return;
    }
    if (typeof receipt !== "string" || !receipt) {
      sendJson(res, 400, { error: "receipt must be a non-empty string." });
      return;
    }
    createOrderWithRazorpay({ amount: amount, currency: currency, receipt: receipt })
      .then((order) => {
        if (!isPlainObject(order) || !order.id) {
          sendJson(res, 502, { error: "Unexpected response from the Razorpay API." });
          return;
        }
        sendJson(res, 200, {
          order_id: order.id,
          amount: order.amount,
          currency: order.currency,
        });
      })
      .catch((err) => {
        if (err && err.statusCode === 401) {
          sendJson(res, 401, { error: "Razorpay authentication failed. Check the server credentials." });
          return;
        }
        if (err && err.statusCode) {
          sendJson(res, 500, { error: "Razorpay could not create the order (HTTP " + err.statusCode + ")." });
          return;
        }
        sendJson(res, 502, { error: "Could not reach the Razorpay API: " + (err && err.message ? err.message : "unknown error") });
      });
  });
}

function handleVerifyPayment(req, res) {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    sendJson(res, 401, { verified: false, error: "Razorpay credentials are not configured." });
    return;
  }
  readBody(req, (payload) => {
    if (!isPlainObject(payload)) {
      sendJson(res, 400, { verified: false, error: "Request body must be a JSON object." });
      return;
    }
    const orderId = payload.order_id;
    const paymentId = payload.payment_id;
    const signature = payload.razorpay_signature;
    if (
      typeof orderId !== "string" || !orderId ||
      typeof paymentId !== "string" || !paymentId ||
      typeof signature !== "string" || !signature
    ) {
      sendJson(res, 400, {
        verified: false,
        error: "order_id, payment_id and razorpay_signature are required.",
      });
      return;
    }
    if (!verifyPaymentSignature(orderId, paymentId, signature)) {
      sendJson(res, 400, { verified: false, error: "Signature verification failed." });
      return;
    }
    sendJson(res, 200, { verified: true });
  });
}

/* ---------- static file serving ---------- */

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function isInsideBaseDir(candidate) {
  const resolved = path.resolve(candidate);
  return resolved === BASE_DIR || resolved.startsWith(BASE_DIR + path.sep);
}

function serveStaticFile(res, relPath) {
  // relPath is the URL path without the leading slash
  if (relPath === ".env" || relPath.endsWith("/.env")) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const fullPath = path.resolve(BASE_DIR, relPath);
  if (!isInsideBaseDir(fullPath) || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": mime });
  fs.createReadStream(fullPath).pipe(res);
}

function serveIndex(res) {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  fs.createReadStream(path.join(BASE_DIR, "index.html")).pipe(res);
}

/* ---------- request routing ---------- */

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, "http://localhost");
  } catch (err) {
    res.writeHead(400);
    res.end();
    return;
  }
  const pathname = url.pathname;

  if (req.method === "GET" && !pathname.startsWith("/api/")) {
    if (pathname === "/" || pathname.endsWith("/")) {
      serveIndex(res);
      return;
    }
    const relPath = decodeURIComponent(pathname.slice(1));
    serveStaticFile(res, relPath);
    return;
  }

  if (req.method === "GET" && pathname === "/api/config") {
    handleConfig(req, res);
    return;
  }
  if (req.method === "POST" && pathname === "/api/create-order") {
    handleCreateOrder(req, res);
    return;
  }
  if (req.method === "POST" && pathname === "/api/verify-payment") {
    handleVerifyPayment(req, res);
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    console.log("JJ Gahanalaya and Bostralaya backend listening on port " + PORT);
  });
}

module.exports = server;

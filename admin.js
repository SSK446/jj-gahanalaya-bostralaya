/* JJ Gahanalaya and Bostralaya — Owner Dashboard */
(function () {
  "use strict";

  const TOKEN_KEY = "jj_admin_token_v1";
  const STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"];
  const STATUS_LABELS = {
    placed: "Placed",
    confirmed: "Confirmed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled"
  };
  const STORE_NAME = "JJ Gahanalaya and Bostralaya";

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const fmt = (n) => inr.format(Number(n) || 0);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const $ = (id) => document.getElementById(id);

  const setupCard = $("adminSetupCard");
  const loginView = $("adminLoginView");
  const loginForm = $("adminLoginForm");
  const passwordInput = $("adminPassword");
  const loginBtn = $("adminLoginBtn");
  const loginError = $("adminLoginError");
  const dashboardView = $("adminDashboardView");
  const logoutBtn = $("adminLogoutBtn");
  const statsEl = $("adminStats");
  const filtersEl = $("adminFilters");
  const searchInput = $("adminSearch");
  const autoRefreshCheckbox = $("adminAutoRefresh");
  const refreshBtn = $("adminRefreshBtn");
  const exportBtn = $("adminExportBtn");
  const statusLine = $("adminStatusLine");
  const ordersEl = $("adminOrders");
  const emptyEl = $("adminEmpty");
  const toastEl = $("adminToast");

  let token = "";
  try { token = sessionStorage.getItem(TOKEN_KEY) || ""; } catch { token = ""; }

  let orders = [];
  // Order IDs with a status update currently saving — prevents overlapping optimistic updates.
  const updatingOrderIds = new Set();
  let activeFilter = "all";
  let searchQuery = "";
  let loading = false;
  let toastTimer = null;
  let refreshTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => toastEl.classList.add("is-visible"));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
      setTimeout(() => { toastEl.hidden = true; }, 260);
    }, 3400);
  }

  function setToken(value) {
    token = value || "";
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch { /* storage unavailable */ }
  }

  async function apiFetch(path, options) {
    const opts = Object.assign({}, options || {});
    opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (token) opts.headers.Authorization = "Bearer " + token;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    opts.signal = controller.signal;
    try {
      const response = await fetch(path, opts);
      const data = await response.json().catch(() => ({}));
      return { status: response.status, ok: response.ok, data };
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkHealth() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const health = await res.json();
      const warnings = [];
      if (!health.adminConfigured) {
        warnings.push(
          "<strong>Admin password is not set yet.</strong> Add <code>ADMIN_PASSWORD</code> in Render → your service → <em>Environment</em> (or redeploy from the updated Blueprint, which generates one automatically). Your password will appear under <code>ADMIN_PASSWORD</code>."
        );
      }
      if (!health.dbConfigured) {
        warnings.push(
          "<strong>Supabase order database is not connected yet.</strong> Until you connect it, orders still reach you on <strong>WhatsApp</strong> and in each customer's browser, but they won't sync to this dashboard.<br /><br />" +
          "To enable full order tracking &amp; status sync:<br />" +
          "1. Create a free project at <a href='https://supabase.com' target='_blank' rel='noopener noreferrer'>supabase.com</a> → open <em>Project Settings → API</em> and copy the <strong>Project URL</strong> and <strong>service_role</strong> secret key (also copy the <strong>anon public</strong> key if you want email sign-in).<br />" +
          "2. In Supabase → <em>SQL Editor</em>, paste and run the contents of <code>supabase-schema.sql</code> from this repository.<br />" +
          "3. In Render → your service → <em>Environment</em>, add <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> (and optionally <code>SUPABASE_ANON_KEY</code>), then click <strong>Save, rebuild and deploy</strong>."
        );
      }
      if (warnings.length) {
        setupCard.innerHTML = "<h2>One-time setup checklist</h2>" + warnings.map((w) => '<div class="admin-setup__item">' + w + "</div>").join("");
        setupCard.hidden = false;
      } else {
        setupCard.hidden = true;
      }
    } catch {
      setupCard.hidden = true;
    }
  }

  function showLogin(message) {
    loginView.hidden = false;
    dashboardView.hidden = true;
    logoutBtn.hidden = true;
    clearInterval(refreshTimer);
    refreshTimer = null;
    if (message) {
      loginError.textContent = message;
      loginError.hidden = false;
    } else {
      loginError.hidden = true;
    }
    setTimeout(() => passwordInput.focus(), 50);
  }

  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    logoutBtn.hidden = false;
    clearInterval(refreshTimer);
    refreshTimer = null;
    if (autoRefreshCheckbox.checked) {
      refreshTimer = setInterval(() => {
        if (document.visibilityState === "visible") loadOrders({ quiet: true });
      }, 30000);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    const password = passwordInput.value;
    if (!password) return;
    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in…";
    loginError.hidden = true;
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not sign in.");
      setToken(data.token);
      passwordInput.value = "";
      showDashboard();
      await loadOrders();
    } catch (err) {
      loginError.textContent = err.message || "Could not sign in. Please try again.";
      loginError.hidden = false;
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = "Open Owner Dashboard";
    }
  }

  async function loadOrders(options) {
    const quiet = options && options.quiet;
    if (loading) return;
    loading = true;
    refreshBtn.disabled = true;
    if (!quiet) statusLine.textContent = "Loading orders…";
    try {
      const res = await apiFetch("/api/admin/orders");
      if (res.status === 401) {
        setToken("");
        showLogin("Your session expired. Please sign in again.");
        return;
      }
      if (!res.data.ok) throw new Error(res.data.error || "Could not load orders.");
      orders = Array.isArray(res.data.orders) ? res.data.orders : [];
      renderStats(res.data.stats);
      renderOrders();
      const time = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      statusLine.textContent = res.data.dbConfigured
        ? "Showing " + orders.length + " most recent orders · Last updated " + time
        : (res.data.error || "Database is not connected.");
    } catch (err) {
      statusLine.textContent = err.message || "Could not load orders right now. Tap Refresh to retry.";
      if (!quiet) showToast(statusLine.textContent);
    } finally {
      loading = false;
      refreshBtn.disabled = false;
    }
  }

  function renderStats(stats) {
    const counts = { placed: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0, pendingCodValue: 0 };
    if (stats) {
      Object.keys(counts).forEach((k) => { counts[k] = Number(stats[k]) || 0; });
    } else {
      orders.forEach((o) => {
        if (Object.prototype.hasOwnProperty.call(counts, o.status)) counts[o.status] += 1;
        if (["placed", "confirmed", "shipped"].includes(o.status)) counts.pendingCodValue += Number(o.total) || 0;
      });
    }
    statsEl.innerHTML = `
      <div class="admin-stat admin-stat--accent">
        <span class="admin-stat__label">New orders</span>
        <strong>${counts.placed}</strong>
      </div>
      <div class="admin-stat">
        <span class="admin-stat__label">Confirmed</span>
        <strong>${counts.confirmed}</strong>
      </div>
      <div class="admin-stat">
        <span class="admin-stat__label">Shipped</span>
        <strong>${counts.shipped}</strong>
      </div>
      <div class="admin-stat">
        <span class="admin-stat__label">Pending COD value</span>
        <strong>${fmt(counts.pendingCodValue)}</strong>
      </div>
    `;
  }

  function cleanPhoneForWa(phone) {
    const raw = String(phone || "").replace(/\D/g, "");
    if (/^[6-9]\d{9}$/.test(raw)) return "91" + raw;
    if (/^91[6-9]\d{9}$/.test(raw)) return raw;
    return "";
  }

  function formatOrderDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  function customerWaMessage(order, targetStatus) {
    const c = order.customer || {};
    const name = c.name || "there";
    const status = targetStatus || order.status;
    if (status === "confirmed") {
      return "Hello " + name + "! Thank you for shopping with " + STORE_NAME + ". Your order *" + order.order_id +
        "* (total " + fmt(order.total) + ", Cash on Delivery) is *confirmed* and we are preparing it with care. We will message you once it ships!";
    }
    if (status === "shipped") {
      return "Hello " + name + "! Good news from " + STORE_NAME + " — your order *" + order.order_id +
        "* has been *shipped*! Please keep *" + fmt(order.total) + "* ready for Cash on Delivery. Thank you for supporting Assamese handloom and craft!";
    }
    if (status === "delivered") {
      return "Hello " + name + "! Thank you for choosing " + STORE_NAME + ". We hope you love your Mekhela Sador / gohona! Tag us or send us a photo on WhatsApp — we'd love to see it. For any help within 48 hours, reply here.";
    }
    if (status === "cancelled") {
      return "Hello " + name + "! Your order *" + order.order_id + "* with " + STORE_NAME + " has been cancelled as requested. No payment is required. We hope to serve you again soon!";
    }
    return "Hello " + name + "! This is " + STORE_NAME + " regarding your order *" + order.order_id +
      "* (" + fmt(order.total) + ", Cash on Delivery). ";
  }

  function plainOrderSummary(order) {
    const c = order.customer || {};
    const items = Array.isArray(order.items) ? order.items : [];
    return [
      STORE_NAME + " — Order " + order.order_id,
      "Date: " + formatOrderDate(order.created_at),
      "Status: " + (STATUS_LABELS[order.status] || order.status),
      "Customer: " + (c.name || "-") + " | Phone: " + (c.phone || "-"),
      "Address: " + [c.address, c.city, c.pincode].filter(Boolean).join(", "),
      "Items:",
      ...items.map((it) => "  - " + it.name + " (" + it.size + ") x" + it.qty + " = " + fmt(it.price * it.qty)),
      "Subtotal: " + fmt(order.subtotal) + " | Delivery: " + (Number(order.shipping) === 0 ? "Free" : fmt(order.shipping)),
      "Total COD: " + fmt(order.total),
      c.notes ? "Notes: " + c.notes : ""
    ].filter(Boolean).join("\n");
  }

  function getFilteredOrders() {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (activeFilter !== "all" && o.status !== activeFilter) return false;
      if (!q) return true;
      const c = o.customer || {};
      const haystack = [
        o.order_id, o.status, c.name, c.phone, c.city, c.pincode, c.email,
        ...(Array.isArray(o.items) ? o.items.map((it) => it.name) : [])
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderOrders() {
    const list = getFilteredOrders();
    emptyEl.hidden = list.length > 0;
    if (!list.length) {
      ordersEl.innerHTML = "";
      return;
    }

    ordersEl.innerHTML = list.map((order) => {
      const c = order.customer || {};
      const items = Array.isArray(order.items) ? order.items : [];
      const status = STATUSES.includes(order.status) ? order.status : "placed";
      const phoneDigits = String(c.phone || "").replace(/\D/g, "").slice(-10);
      const waPhone = cleanPhoneForWa(c.phone);
      const waUrl = waPhone ? "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(customerWaMessage(order)) : "";
      const waButton = waUrl
        ? `<a class="btn btn--whatsapp admin-btn-sm" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">WhatsApp customer</a>`
        : "";

      let nextAction = "";
      if (status === "placed") nextAction = '<button type="button" class="btn btn--primary admin-btn-sm" data-admin-action="quick-status" data-status="confirmed">✓ Confirm Order</button>';
      else if (status === "confirmed") nextAction = '<button type="button" class="btn btn--primary admin-btn-sm" data-admin-action="quick-status" data-status="shipped">Mark Shipped →</button>';
      else if (status === "shipped") nextAction = '<button type="button" class="btn btn--primary admin-btn-sm" data-admin-action="quick-status" data-status="delivered">✓ Mark Delivered</button>';

      const statusOptions = STATUSES.map((s) =>
        `<option value="${s}" ${s === status ? "selected" : ""}>${STATUS_LABELS[s]}</option>`
      ).join("");

      const emailLine = c.email
        ? `<p><span class="admin-label">Email:</span> <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : "";
      const notesBlock = c.notes
        ? `<div class="admin-notes"><strong>Order notes:</strong> ${esc(c.notes)}</div>` : "";
      const cancelledLine = order.cancelled_at
        ? `<p class="admin-muted">Cancelled at: ${esc(formatOrderDate(order.cancelled_at))}</p>` : "";

      return `
        <article class="admin-order" data-order-id="${esc(order.order_id)}">
          <div class="admin-order__top">
            <div>
              <span class="admin-order__id">${esc(order.order_id)}</span>
              <span class="admin-order__date">${esc(formatOrderDate(order.created_at))}</span>
            </div>
            <span class="orders__item-status status-${esc(status)}">${STATUS_LABELS[status]}</span>
          </div>

          <div class="admin-order__grid">
            <div class="admin-order__items">
              ${items.map((it) => `
                <div class="admin-line">
                  <span>${esc(it.name)} <small>(${esc(it.size)}) × ${Number(it.qty) || 1}</small></span>
                  <span>${fmt(Number(it.price) * (Number(it.qty) || 1))}</span>
                </div>
              `).join("")}
              <div class="admin-line admin-muted"><span>Subtotal</span><span>${fmt(order.subtotal)}</span></div>
              <div class="admin-line admin-muted"><span>Delivery</span><span>${Number(order.shipping) === 0 ? "Free" : fmt(order.shipping)}</span></div>
              <div class="admin-line admin-line--total"><span>COD to collect</span><strong>${fmt(order.total)}</strong></div>
              ${notesBlock}
            </div>

            <div class="admin-order__customer">
              <p class="admin-customer-name">${esc(c.name || "-")}</p>
              <p><span class="admin-label">Phone:</span> <a href="tel:+91${esc(phoneDigits)}">${esc(c.phone || "-")}</a></p>
              ${emailLine}
              <p><span class="admin-label">Address:</span><br />${esc(c.address || "-")}<br />${esc([c.city, c.pincode].filter(Boolean).join(" - "))}</p>
              ${cancelledLine}
            </div>
          </div>

          <div class="admin-order__actions">
            ${nextAction}
            <label class="admin-status-select">
              <span>Status:</span>
              <select data-admin-status-select aria-label="Order status for ${esc(order.order_id)}">${statusOptions}</select>
            </label>
            ${waButton}
            <button type="button" class="btn btn--outline admin-btn-sm" data-admin-action="copy">Copy details</button>
          </div>
        </article>
      `;
    }).join("");
  }

  async function updateOrderStatus(orderId, newStatus) {
    if (!STATUSES.includes(newStatus)) return;
    const previous = orders.find((o) => o.order_id === orderId);
    const previousStatus = previous ? previous.status : null;
    const previousCancelledAt = previous ? previous.cancelled_at : null;
    if (previous && previous.status === newStatus) return;
    if (updatingOrderIds.has(orderId)) {
      showToast("Please wait — the previous update for this order is still saving.");
      renderOrders();
      return;
    }
    updatingOrderIds.add(orderId);

    // Optimistic UI update
    if (previous) {
      previous.status = newStatus;
      previous.cancelled_at = newStatus === "cancelled" ? new Date().toISOString() : null;
    }
    renderOrders();
    renderStats();

    try {
      const res = await apiFetch("/api/admin/orders/status", {
        method: "POST",
        body: JSON.stringify({ orderId, status: newStatus })
      });
      if (res.status === 401) {
        setToken("");
        showLogin("Your session expired. Please sign in again.");
        return;
      }
      if (!res.ok || !res.data.ok) throw new Error(res.data.error || "Could not update status.");
      const idx = orders.findIndex((o) => o.order_id === orderId);
      if (idx !== -1) orders[idx] = res.data.order;
      renderOrders();
      renderStats();
      showToast("Order " + orderId + " marked as " + STATUS_LABELS[newStatus]);

      // Offer a ready-to-send WhatsApp update to the customer in a new tab
      const updated = orders[idx];
      if (updated && (newStatus === "confirmed" || newStatus === "shipped" || newStatus === "delivered" || newStatus === "cancelled")) {
        const msg = customerWaMessage(updated, newStatus);
        const waPhone = cleanPhoneForWa(updated.customer && updated.customer.phone);
        if (waPhone) {
          window.open("https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
        }
      }
    } catch (err) {
      if (previous && previousStatus) {
        previous.status = previousStatus;
        previous.cancelled_at = previousCancelledAt;
        renderOrders();
        renderStats();
      }
      showToast(err.message || "Could not update status — change reverted.");
    } finally {
      updatingOrderIds.delete(orderId);
    }
  }

  async function copyOrderDetails(orderId) {
    const order = orders.find((o) => o.order_id === orderId);
    if (!order) return;
    const text = plainOrderSummary(order);
    try {
      await navigator.clipboard.writeText(text);
      showToast("Order details copied — paste anywhere to share.");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Order details copied.");
    }
  }

  function csvCell(value) {
    let s = String(value == null ? "" : value);
    // Neutralize CSV formula injection, including leading spaces/control characters before =, +, - or @.
    if (/^[\s\u0000-\u001F]*[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    const list = getFilteredOrders();
    if (!list.length) {
      showToast("There are no orders to export right now.");
      return;
    }
    const header = ["Order ID", "Date (IST)", "Status", "Customer Name", "Phone", "Email", "Address", "City", "PIN", "Items", "Subtotal", "Shipping", "Total COD", "Notes"];
    const rows = list.map((o) => {
      const c = o.customer || {};
      const itemsStr = (Array.isArray(o.items) ? o.items : []).map((it) => it.name + " (" + it.size + ") x" + it.qty).join("; ");
      return [
        o.order_id, formatOrderDate(o.created_at), STATUS_LABELS[o.status] || o.status,
        c.name || "", c.phone || "", c.email || "", c.address || "", c.city || "", c.pincode || "",
        itemsStr, o.subtotal, o.shipping, o.total, c.notes || ""
      ].map(csvCell).join(",");
    });
    const csv = "\uFEFF" + header.map(csvCell).join(",") + "\r\n" + rows.join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = "jj-gahanalaya-orders-" + stamp + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast("CSV exported (" + list.length + " orders).");
  }

  /* ---------- Events ---------- */
  loginForm.addEventListener("submit", handleLogin);

  logoutBtn.addEventListener("click", () => {
    const activeToken = token;
    setToken("");
    orders = [];
    showLogin("Signed out of the owner dashboard.");
    // Revoke this session on the server too so a copied token stops working immediately.
    if (activeToken && (location.protocol === "http:" || location.protocol === "https:")) {
      fetch("/api/admin/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + activeToken },
        body: "{}"
      }).catch(() => { /* local token already cleared */ });
    }
  });

  filtersEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-status-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.statusFilter;
    filtersEl.querySelectorAll(".admin-filter").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderOrders();
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderOrders();
  });

  autoRefreshCheckbox.addEventListener("change", () => {
    if (token) showDashboard();
  });

  refreshBtn.addEventListener("click", () => loadOrders());
  exportBtn.addEventListener("click", exportCsv);

  ordersEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-admin-action]");
    if (!btn) return;
    const card = btn.closest(".admin-order");
    if (!card) return;
    const orderId = card.dataset.orderId;
    if (btn.dataset.adminAction === "quick-status") {
      updateOrderStatus(orderId, btn.dataset.status);
    } else if (btn.dataset.adminAction === "copy") {
      copyOrderDetails(orderId);
    }
  });

  ordersEl.addEventListener("change", (event) => {
    const select = event.target.closest("select[data-admin-status-select]");
    if (!select) return;
    const card = select.closest(".admin-order");
    if (!card) return;
    updateOrderStatus(card.dataset.orderId, select.value);
  });

  /* ---------- Boot ---------- */
  if (location.protocol === "file:") {
    setupCard.innerHTML =
      '<h2>Open the hosted dashboard instead</h2>' +
      '<div class="admin-setup__item">You opened <code>admin.html</code> directly from your computer, so it cannot reach your store server.<br /><br />' +
      'Please open your live dashboard URL in a browser: <strong>https://jj-gahanalaya-bostralaya.onrender.com/admin</strong><br />' +
      '(For local testing, run <code>node api.js</code> and visit <strong>http://localhost:5000/admin</strong>.)</div>';
    setupCard.hidden = false;
    return;
  }
  checkHealth();
  if (token) {
    showDashboard();
    loadOrders().then(() => {
      if (!token) return; // session was invalid -> redirected to login
    });
  } else {
    showLogin();
  }
})();

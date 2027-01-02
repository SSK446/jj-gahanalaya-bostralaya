/* JJ Gahanalaya and Bostralaya — storefront interactions */
(function () {
  "use strict";

  /* =====================================================================
     STORE CONFIG — EDIT YOUR SHOP DETAILS HERE (this is the only place!)
     ---------------------------------------------------------------------
     • whatsapp    : Your WhatsApp number (10 digits is fine, or 91 + number).
     • phoneDisplay: Text shown for "Call us" (leave "" to auto-format from WhatsApp).
     • email       : Your shop email. Leave "" to hide email links (WhatsApp is used).
     • addressLines / hoursLines : Shown in the Visit Us section.
     • mapsUrl     : Optional Google Maps place link. Leave "" to auto-create a
                     Google Maps search link from addressLines.
     • instagramUrl / facebookUrl : Leave "" to hide those links until added.
     • freeShipping / shippingFee : Delivery rules (also used to validate orders on server).
     ===================================================================== */
  const STORE_CONFIG = {
    whatsapp: "919394165327",
    phoneDisplay: "",
    email: "",
    addressLines: [
      "Natun Bazar, Sarthebari",
      "Barpeta, Assam 781307"
    ],
    hoursLines: [],
    mapsUrl: "",
    instagramUrl: "",
    facebookUrl: "",
    freeShipping: 10000,
    shippingFee: 150,
    policies: {
      delivery: "Cash on Delivery across India (free delivery on orders above ₹10,000, else ₹150). Placing an order opens WhatsApp with your order details pre-filled — press Send so we receive it right away. We confirm availability and dispatch on WhatsApp or by phone before shipping. Typical delivery is 3–7 business days within Assam and 5–10 business days for the rest of India.",
      stitching: "Each Mekhela Sador includes an unstitched blouse piece. Sizes XS–XL refer to blouse measurements — see the Size Guide on any Mekhela Sador. Need help with measurements, blouse stitching or paari border choices? Message us on WhatsApp and we will guide you personally. Jewellery (gohona) is Free Size.",
      returns: "Please check your order in front of the delivery person. In case of a wrong item or manufacturing defect, contact us on WhatsApp within 48 hours of delivery with an unboxing photo/video and we will arrange a replacement or exchange. As handloom textiles and meenakari gohona are delicate items, returns on used/washed pieces cannot be accepted. Please message us before cancelling an order that has already been dispatched.",
      privacy: "Your name, phone number and delivery address are used only to process and deliver your orders and contact you about them. Orders on this browser are saved on your own device so you can track them — use 'Clear history on this device' in the Orders section on a shared phone or computer. Optional email sign-in is handled securely by Supabase, and we never ask for card or banking passwords."
    }
  };

  const STORAGE_KEY = "jj_gahanalaya_bag_v1";
  const ORDERS_KEY = "jj_gahanalaya_orders_v1";
  const PROFILE_KEY = "jj_gahanalaya_profile_v1";
  const STORE_NAME = "JJ Gahanalaya and Bostralaya";

  window.JJ_STORE_CONFIG = STORE_CONFIG;

  const inr = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const formatPrice = (amount) => inr.format(Number(amount) || 0);
  const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
  const escapeAttr = escapeHtml;

  const header = $(".site-header");
  const menuToggle = $("#menuToggle");
  const mobileNav = $("#mobileNav");
  const cartToggle = $("#cartToggle");
  const cartDrawer = $("#cartDrawer");
  const cartOverlay = $("#cartOverlay");
  const cartClose = $("#cartClose");
  const cartItems = $("#cartItems");
  const cartFooter = $("#cartFooter");
  const cartCount = $("#cartCount");
  const cartTitleCount = $("#cartTitleCount");
  const cartSubtotal = $("#cartSubtotal");
  const cartShippingCost = $("#cartShippingCost");
  const cartTotal = $("#cartTotal");
  const shippingNote = $("#shippingNote");
  const checkoutBtn = $("#checkoutBtn");
  const cartWhatsapp = $("#cartWhatsapp");
  const whatsappFloat = $("#whatsappFloat");
  const ordersList = $("#ordersList");
  const ordersEmpty = $("#ordersEmpty");
  const ordersStorageNote = $("#ordersStorageNote");
  const clearOrdersBtn = $("#clearOrdersBtn");
  const customerAuthForm = $("#customerAuthForm");
  const customerEmail = $("#customerEmail");
  const sendCustomerOtpBtn = $("#sendCustomerOtpBtn");
  const customerOtpRow = $("#customerOtpRow");
  const customerOtp = $("#customerOtp");
  const verifyCustomerOtpBtn = $("#verifyCustomerOtpBtn");
  const customerAuthMessage = $("#customerAuthMessage");
  const customerSignedIn = $("#customerSignedIn");
  const customerEmailDisplay = $("#customerEmailDisplay");
  const customerSignOutBtn = $("#customerSignOutBtn");
  const refreshCustomerOrdersBtn = $("#refreshCustomerOrdersBtn");
  const toast = $("#toast");

  const detailOverlay = $("#detailOverlay");
  const productModal = $("#productModal");
  const detailClose = $("#detailClose");
  const detailImage = $("#detailImage");
  const detailThumbs = $("#detailThumbs");
  const detailCategory = $("#detailCategory");
  const detailTitle = $("#detailTitle");
  const detailPrice = $("#detailPrice");
  const detailDescription = $("#detailDescription");
  const detailSizeLabel = $("#detailSizeLabel");
  const detailSizes = $("#detailSizes");
  const sizeError = $("#sizeError");
  const sizeGuideOpen = $("#sizeGuideOpen");
  const detailQty = $("#detailQty");
  const detailQtyDec = $("#detailQtyDec");
  const detailQtyInc = $("#detailQtyInc");
  const detailAdd = $("#detailAdd");
  const detailList = $("#detailList");
  const detailWhatsapp = $("#detailWhatsapp");

  const sizeOverlay = $("#sizeOverlay");
  const sizeModal = $("#sizeModal");
  const sizeGuideClose = $("#sizeGuideClose");

  const codOverlay = $("#codOverlay");
  const codModal = $("#codModal");
  const codClose = $("#codClose");
  const codFormView = $("#codFormView");
  const codSuccessView = $("#codSuccessView");
  const codForm = $("#codForm");
  const codSummary = $("#codSummary");
  const codFormError = $("#codFormError");
  const codPlaceBtn = $("#codPlaceBtn");
  const codBackBtn = $("#codBackBtn");
  const codOrderId = $("#codOrderId");
  const codOrderTotal = $("#codOrderTotal");
  const codOrderStorageMessage = $("#codOrderStorageMessage");
  const codWhatsappLink = $("#codWhatsappLink");
  const codContinueBtn = $("#codContinueBtn");
  const codEmailInput = $("#codEmail");
  const codEmailField = $("#codEmailField");
  const codEmailHint = $("#codEmailHint");
  const codTrackCard = $("#codTrackCard");
  const codTrackTitle = $("#codTrackTitle");
  const codTrackText = $("#codTrackText");
  const codTrackSignInBtn = $("#codTrackSignInBtn");
  const codSaveDetails = $("#codSaveDetails");

  const modalSiblings = [header, $("main"), $(".footer"), whatsappFloat].filter(Boolean);

  let bag = [];
  let currentProduct = null;
  let selectedSize = "";
  let detailQtyValue = 1;
  let lastOrder = null;
  let localOrders = [];
  let customerOrders = [];
  let supabaseClient = null;
  let authSession = null;
  let customerAuthReady = false;
  let orderSubmissionInProgress = false;
  let toastTimer = null;
  const openLayers = [];

  /* =====================================================================
     Store config helpers
     ===================================================================== */
  function cleanWhatsappDigits() {
    let digits = String(STORE_CONFIG.whatsapp || "").replace(/\D/g, "");
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (digits.length === 10) digits = "91" + digits;
    return digits;
  }

  function whatsappUrl(message) {
    const base = "https://wa.me/" + cleanWhatsappDigits();
    return message ? base + "?text=" + encodeURIComponent(message) : base;
  }

  function phoneDisplayText() {
    if (STORE_CONFIG.phoneDisplay && STORE_CONFIG.phoneDisplay.trim()) return STORE_CONFIG.phoneDisplay.trim();
    const digits = cleanWhatsappDigits();
    if (digits.length === 12 && digits.startsWith("91")) {
      return "+91 " + digits.slice(2, 7) + " " + digits.slice(7);
    }
    return "+" + digits;
  }

  function defaultGreeting() {
    return "Hello " + STORE_NAME + "! I would like to enquire about your Mekhela Sador and Assamese gohona.";
  }

  function applyStoreConfig() {
    $$("[data-shipping-threshold]").forEach((el) => {
      el.textContent = formatPrice(STORE_CONFIG.freeShipping);
    });
    $$("[data-store-address]").forEach((el) => {
      el.innerHTML = STORE_CONFIG.addressLines.map(escapeHtml).join("<br />");
    });
    const hours = Array.isArray(STORE_CONFIG.hoursLines) ? STORE_CONFIG.hoursLines : [];
    $$("[data-store-hours]").forEach((el) => {
      el.innerHTML = hours.map(escapeHtml).join("<br />");
    });
    $$("[data-store-hours-row]").forEach((row) => {
      row.hidden = hours.length === 0;
    });
    $$("[data-store-phone]").forEach((el) => {
      el.href = "tel:+" + cleanWhatsappDigits();
      el.textContent = phoneDisplayText();
    });
    $$("[data-store-whatsapp]").forEach((el) => {
      el.href = whatsappUrl(el.dataset.waMessage || defaultGreeting());
    });
    $$("#detailWhatsapp, #codWhatsappLink, #cartWhatsapp").forEach((el) => {
      el.href = whatsappUrl(defaultGreeting());
    });
    $$("[data-store-email]").forEach((el) => {
      const email = String(STORE_CONFIG.email || "").trim();
      el.hidden = !email;
      if (email) {
        el.href = "mailto:" + email;
        el.textContent = email;
      } else {
        el.removeAttribute("href");
      }
    });
    $$("[data-store-social]").forEach((el) => {
      const key = el.dataset.storeSocial === "facebook" ? "facebookUrl" : "instagramUrl";
      const url = String(STORE_CONFIG[key] || "").trim();
      el.hidden = !url;
      if (url) el.href = url;
      else el.removeAttribute("href");
    });
    const directionsBtn = $("#directionsBtn");
    if (directionsBtn) {
      const addressQuery = STORE_CONFIG.addressLines.join(", ");
      directionsBtn.href = STORE_CONFIG.mapsUrl && STORE_CONFIG.mapsUrl.trim()
        ? STORE_CONFIG.mapsUrl.trim()
        : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addressQuery);
    }
    $$("[data-policy]").forEach((el) => {
      const text = STORE_CONFIG.policies[el.dataset.policy];
      if (typeof text === "string") el.textContent = text;
    });
    $$("[data-admin-link]").forEach((el) => {
      if (location.protocol === "file:") el.href = "admin.html";
    });
  }

  /* =====================================================================
     Catalog lookup from rendered product cards
     ===================================================================== */
  function buildProductIndex() {
    const map = new Map();
    $$(".product").forEach((card) => {
      const id = card.dataset.id;
      if (!id) return;
      map.set(id, {
        id,
        name: card.dataset.name || "",
        price: Number(card.dataset.price) || 0,
        image: card.dataset.image || "",
        sizes: (card.dataset.sizes || "Free Size").split(",").map((s) => s.trim()).filter(Boolean)
      });
    });
    return map;
  }

  const catalogIndex = buildProductIndex();

  function findCatalogProduct(id, name) {
    if (id && catalogIndex.has(id)) return catalogIndex.get(id);
    if (name) {
      for (const product of catalogIndex.values()) {
        if (product.name === name) return product;
      }
    }
    return null;
  }

  /* =====================================================================
     Bag storage & rendering
     ===================================================================== */
  function loadBag() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(parsed)) return [];
      const result = [];
      parsed.forEach((item) => {
        if (!item || typeof item !== "object") return;
        const product = findCatalogProduct(item.id, item.name);
        if (!product) return;
        let size = typeof item.size === "string" ? item.size.trim() : "";
        if (!product.sizes.includes(size)) size = product.sizes[0] || "Free Size";
        const qty = Math.min(10, Math.max(1, Math.floor(Number(item.qty) || 1)));
        const key = product.id + "::" + size;
        const existing = result.find((entry) => entry.key === key);
        if (existing) existing.qty = Math.min(10, existing.qty + qty);
        else result.push({ key, id: product.id, name: product.name, price: product.price, image: product.image, size, qty });
      });
      return result;
    } catch {
      return [];
    }
  }

  function sanitizeBag() {
    const clean = [];
    const merged = new Map();

    for (const raw of Array.isArray(bag) ? bag : []) {
      if (!raw || typeof raw !== "object") continue;
      const product = findCatalogProduct(raw.id, raw.name);
      if (!product) continue;

      let size = typeof raw.size === "string" ? raw.size.trim() : "";
      if (!product.sizes.includes(size)) size = product.sizes[0] || "Free Size";

      let qty = Math.floor(Number(raw.qty));
      if (!Number.isFinite(qty)) qty = 1;
      qty = Math.min(10, Math.max(1, qty));

      const key = product.id + "::" + size;
      const existing = merged.get(key);
      if (existing) {
        existing.qty = Math.min(10, existing.qty + qty);
      } else {
        const entry = {
          key,
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          size,
          qty
        };
        merged.set(key, entry);
        clean.push(entry);
      }
    }

    bag = clean;
    return bag;
  }

  function saveBag() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bag)); } catch { /* storage unavailable */ }
  }

  function subtotal() {
    return bag.reduce((sum, item) => {
      const product = findCatalogProduct(item.id, item.name);
      const price = product ? product.price : Math.max(0, Number(item.price) || 0);
      const qty = Math.min(10, Math.max(0, Math.floor(Number(item.qty) || 0)));
      return sum + price * qty;
    }, 0);
  }

  function shippingFor(amount) {
    return amount === 0 || amount >= STORE_CONFIG.freeShipping ? 0 : STORE_CONFIG.shippingFee;
  }

  function addToBag(product, size, qty) {
    const catalog = findCatalogProduct(product.id) || product;
    const validSize = catalog.sizes.includes(size) ? size : catalog.sizes[0];
    const key = catalog.id + "::" + validSize;
    const existing = bag.find((item) => item.key === key);
    if (existing) {
      existing.qty = Math.min(10, existing.qty + qty);
    } else {
      bag.push({ key, id: catalog.id, name: catalog.name, price: catalog.price, image: catalog.image, size: validSize, qty: Math.min(10, qty) });
    }
    saveBag();
    renderBag();
    showToast(catalog.name + " (" + validSize + ") added to your bag");
  }

  function changeQty(key, delta) {
    const item = bag.find((entry) => entry.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) bag = bag.filter((entry) => entry.key !== key);
    item.qty = Math.min(10, item.qty);
    saveBag();
    renderBag();
  }

  function removeFromBag(key) {
    bag = bag.filter((entry) => entry.key !== key);
    saveBag();
    renderBag();
  }

  function renderBag() {
    const count = bag.reduce((sum, item) => sum + item.qty, 0);
    const sub = subtotal();
    const ship = shippingFor(sub);

    cartCount.textContent = String(count);
    cartCount.hidden = count === 0;
    cartTitleCount.textContent = "(" + count + ")";

    if (bag.length === 0) {
      cartItems.innerHTML =
        '<div class="cart-empty"><p>Your bag is empty</p>' +
        "<span>Take your time — the collection will be here.</span></div>";
      cartFooter.hidden = true;
    } else {
      cartItems.innerHTML = bag.map((item) => `
        <div class="cart-item">
          <img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.name)}" />
          <div>
            <div class="cart-item__top">
              <div>
                <span class="cart-item__name">${escapeHtml(item.name)}</span>
                <p class="cart-item__meta">Size: ${escapeHtml(item.size)}</p>
              </div>
              <span class="cart-item__price">${formatPrice(item.price * item.qty)}</span>
            </div>
            <div class="cart-item__controls">
              <div class="qty" aria-label="Quantity for ${escapeAttr(item.name)}">
                <button type="button" data-action="dec" data-key="${escapeAttr(item.key)}" aria-label="Decrease quantity" ${item.qty <= 1 ? "disabled" : ""}>−</button>
                <span>${item.qty}</span>
                <button type="button" data-action="inc" data-key="${escapeAttr(item.key)}" aria-label="Increase quantity" ${item.qty >= 10 ? "disabled" : ""}>+</button>
              </div>
              <button class="cart-item__remove" type="button" data-action="remove" data-key="${escapeAttr(item.key)}">Remove</button>
            </div>
          </div>
        </div>
      `).join("");

      shippingNote.textContent = ship === 0
        ? "Free delivery across India unlocked — thank you!"
        : "Add " + formatPrice(STORE_CONFIG.freeShipping - sub) + " more for free delivery.";
      cartSubtotal.textContent = formatPrice(sub);
      cartShippingCost.textContent = ship === 0 ? "Free" : formatPrice(ship);
      cartTotal.textContent = formatPrice(sub + ship);
      cartFooter.hidden = false;
    }
    updateWhatsappFloat();
  }

  /* =====================================================================
     WhatsApp messages
     ===================================================================== */
  function buildOrderMessage(order) {
    const lines = ["*" + STORE_NAME + "*", "", "*New Cash on Delivery Order*"];
    order.items.forEach((item, index) => {
      lines.push((index + 1) + ". " + item.name + " (Size: " + item.size + ") × " + item.qty + " — " + formatPrice(item.price * item.qty));
    });
    lines.push("", "Subtotal: " + formatPrice(order.subtotal));
    lines.push("Delivery: " + (order.shipping === 0 ? "Free" : formatPrice(order.shipping)));
    lines.push("*Total to pay on delivery: " + formatPrice(order.total) + "*");
    lines.push("Payment: Cash on Delivery");
    if (order.customer) {
      lines.push("", "*Delivery Details*");
      lines.push("Name: " + order.customer.name);
      lines.push("Phone: " + order.customer.phone);
      lines.push("Address: " + order.customer.address + ", " + order.customer.city + " - " + order.customer.pincode);
      if (order.customer.email) lines.push("Email: " + order.customer.email);
      if (order.customer.notes) lines.push("Notes: " + order.customer.notes);
    }
    lines.push("Order ID: " + order.orderId);
    lines.push("", "Please confirm my order and delivery date. Thank you!");
    return lines.join("\n");
  }

  function buildCancelMessage(order) {
    return [
      "Hello " + STORE_NAME + "!",
      "I would like to *CANCEL* my Cash on Delivery order.",
      "Order ID: " + order.orderId,
      "Name: " + ((order.customer && order.customer.name) || "-"),
      "Phone: " + ((order.customer && order.customer.phone) || "-"),
      "Amount: " + formatPrice(order.total),
      "Please confirm cancellation. Thank you."
    ].join("\n");
  }

  function updateWhatsappFloat() {
    let message;
    if (bag.length) {
      const sub = subtotal();
      const ship = shippingFor(sub);
      message = "Hello " + STORE_NAME + "! I'd like to order:\n" +
        bag.map((item, i) => (i + 1) + ". " + item.name + " (" + item.size + ") × " + item.qty).join("\n") +
        "\nSubtotal: " + formatPrice(sub) + "\nDelivery: " + (ship === 0 ? "Free" : formatPrice(ship)) +
        "\nTotal: " + formatPrice(sub + ship) + " (Cash on Delivery)";
    } else {
      message = defaultGreeting();
    }
    const url = whatsappUrl(message);
    whatsappFloat.href = url;
    cartWhatsapp.href = url;
    whatsappFloat.setAttribute("aria-label", bag.length ? "Order bag on WhatsApp" : "Chat with us on WhatsApp");
  }

  /* =====================================================================
     Layer (modal / drawer) management, focus trap & inert background
     ===================================================================== */
  const scrollLockDialogs = [productModal, sizeModal, cartDrawer, codModal].filter(Boolean);

  function isScrollLocked() {
    return openLayers.length > 0 ||
      !mobileNav.hidden ||
      scrollLockDialogs.some((el) => !el.hidden);
  }

  let scrollLockActive = false;

  function syncBodyScroll() {
    const lock = isScrollLocked();
    if (lock && !scrollLockActive) {
      const headerTop = header ? Math.round(header.getBoundingClientRect().top) : 0;
      document.documentElement.style.setProperty("--locked-header-top", Math.max(0, headerTop) + "px");
    }
    scrollLockActive = lock;
    document.documentElement.classList.toggle("no-scroll", lock);
    document.body.classList.toggle("no-scroll", lock);
  }

  function focusWithoutScroll(el) {
    if (!el || typeof el.focus !== "function") return;
    try { el.focus({ preventScroll: true }); } catch { el.focus(); }
  }

  function syncInert() {
    const lock = openLayers.length > 0;
    modalSiblings.forEach((el) => {
      if (lock) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }

  function showLayer(el, overlay, closeFn, initialFocus, options) {
    const opts = options || {};
    const existingIndex = openLayers.findIndex((entry) => entry.el === el);
    if (existingIndex !== -1) openLayers.splice(existingIndex, 1);
    let returnFocusEl = opts.returnFocus || document.activeElement;
    if (!opts.returnFocus && returnFocusEl && returnFocusEl.closest("#productModal, #cartDrawer, #codModal, #mobileNav")) {
      returnFocusEl = cartToggle;
    }
    openLayers.push({ el, overlay, closeFn, returnFocus: returnFocusEl });
    el.hidden = false;
    if (overlay) overlay.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add("is-open");
      if (overlay) overlay.classList.add("is-open");
    });
    syncBodyScroll();
    syncInert();
    if (initialFocus) focusWithoutScroll(initialFocus);
  }

  function hideLayer(el, overlay, options) {
    const opts = options || {};
    const index = openLayers.findIndex((entry) => entry.el === el);
    const removed = index !== -1 ? openLayers.splice(index, 1)[0] : null;
    el.classList.remove("is-open");
    if (overlay) overlay.classList.remove("is-open");
    setTimeout(() => {
      if (!el.classList.contains("is-open")) {
        el.hidden = true;
        if (overlay) overlay.hidden = true;
      }
      syncBodyScroll();
      syncInert();
    }, 380);
    syncBodyScroll();
    syncInert();

    if (!opts.skipFocusRestore) {
      const top = openLayers[openLayers.length - 1];
      const returnTarget = removed && removed.returnFocus;
      const canFocusReturn = returnTarget && document.contains(returnTarget) && !returnTarget.disabled &&
        typeof returnTarget.focus === "function";
      if (top) {
        if (canFocusReturn && top.el.contains(returnTarget)) focusWithoutScroll(returnTarget);
        else focusWithoutScroll(top.el);
      } else if (canFocusReturn && !returnTarget.closest("[hidden], #cartDrawer, #productModal, #codModal")) {
        focusWithoutScroll(returnTarget);
      } else {
        focusWithoutScroll(cartToggle);
      }
    }
  }

  function getFocusable(container) {
    return $$('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => !el.hidden && el.getClientRects().length > 0);
  }

  /* Extra touch guard for mobile WebViews / iOS where root overflow lock can be bypassed:
     swipes outside the active layer never move the page, and inner scrollers cannot chain out. */
  let touchStartX = 0;
  let touchStartY = 0;

  function getActiveScrollLayer() {
    const top = openLayers[openLayers.length - 1];
    if (top && !top.el.hidden) return top.el;
    if (!mobileNav.hidden) return mobileNav;
    return null;
  }

  function findInnerScroller(target, boundary) {
    let node = target;
    while (node && node !== boundary && node.nodeType === 1) {
      const style = window.getComputedStyle(node);
      if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
      node = node.parentElement;
    }
    return null;
  }

  document.addEventListener("touchstart", (event) => {
    const t = event.touches[0];
    if (t) {
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    }
  }, { passive: true });

  document.addEventListener("touchmove", (event) => {
    if (!isScrollLocked() || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;

    const layer = getActiveScrollLayer();
    if (!layer || !layer.contains(event.target)) {
      event.preventDefault();
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) return;

    const layerScrollable = /(auto|scroll)/.test(window.getComputedStyle(layer).overflowY) && layer.scrollHeight > layer.clientHeight + 1;
    const scroller = findInnerScroller(event.target, layer) || (layerScrollable ? layer : null);
    if (!scroller) {
      event.preventDefault();
      return;
    }
    const atTop = scroller.scrollTop <= 0;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    if ((dy > 0 && atTop) || (dy < 0 && atBottom)) event.preventDefault();
  }, { passive: false });

  document.addEventListener("wheel", (event) => {
    if (!isScrollLocked() || event.defaultPrevented) return;
    const layer = getActiveScrollLayer();
    if (!layer || !layer.contains(event.target)) {
      event.preventDefault();
      return;
    }
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const layerScrollable = /(auto|scroll)/.test(window.getComputedStyle(layer).overflowY) && layer.scrollHeight > layer.clientHeight + 1;
    const scroller = findInnerScroller(event.target, layer) || (layerScrollable ? layer : null);
    if (!scroller) {
      event.preventDefault();
      return;
    }
    const atTop = scroller.scrollTop <= 0;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    if ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) event.preventDefault();
  }, { passive: false });

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => { toast.hidden = true; }, 260);
    }, 3200);
  }

  /* =====================================================================
     Mobile navigation
     ===================================================================== */
  function updateMobileNavPosition() {
    if (header) {
      const bottom = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
      mobileNav.style.setProperty("--mobile-nav-top", bottom + "px");
    }
  }

  function openMobileNav() {
    mobileNav.hidden = false;
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
    syncBodyScroll();
    updateMobileNavPosition();
  }

  function closeMobileNav() {
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    syncBodyScroll();
  }

  /* =====================================================================
     Cart & product modals
     ===================================================================== */
  function openCart() {
    closeMobileNav();
    showLayer(cartDrawer, cartOverlay, closeCart, cartClose);
    cartToggle.setAttribute("aria-expanded", "true");
  }

  function closeCart(options) {
    hideLayer(cartDrawer, cartOverlay, options);
    cartToggle.setAttribute("aria-expanded", "false");
  }

  function updateDetailAddLabel() {
    if (!currentProduct) return;
    detailAdd.textContent = "Add to Bag · " + formatPrice(currentProduct.price * detailQtyValue);
  }

  function openDetail(card, options) {
    closeMobileNav();
    const detailOptions = options || {};
    currentProduct = {
      id: card.dataset.id,
      name: card.dataset.name,
      price: Number(card.dataset.price),
      image: card.dataset.image,
      category: card.querySelector(".product__category").textContent,
      description: card.dataset.description || "",
      details: (card.dataset.details || "").split("|").filter(Boolean),
      sizes: (card.dataset.sizes || "Free Size").split(",").map((s) => s.trim()).filter(Boolean),
      gallery: (card.dataset.gallery || card.dataset.image).split("|").filter(Boolean)
    };

    detailCategory.textContent = currentProduct.category;
    detailTitle.textContent = currentProduct.name;
    detailPrice.textContent = formatPrice(currentProduct.price);
    detailDescription.textContent = currentProduct.description;
    detailList.innerHTML = currentProduct.details.map((line) => "<li>" + escapeHtml(line) + "</li>").join("");

    const gallery = currentProduct.gallery;
    detailImage.src = gallery[0] || currentProduct.image;
    detailImage.alt = currentProduct.name;
    if (gallery.length > 1) {
      detailThumbs.hidden = false;
      detailThumbs.innerHTML = gallery.map((src, index) => `
        <button type="button" class="${index === 0 ? "is-active" : ""}" data-src="${escapeAttr(src)}" aria-label="View photo ${index + 1} of ${escapeHtml(currentProduct.name)}">
          <img src="${escapeAttr(src)}" alt="" />
        </button>
      `).join("");
    } else {
      detailThumbs.hidden = true;
      detailThumbs.innerHTML = "";
    }

    const freeSize = currentProduct.sizes.length === 1 && /free/i.test(currentProduct.sizes[0]);
    selectedSize = freeSize ? currentProduct.sizes[0] : "";
    sizeGuideOpen.hidden = freeSize;
    detailSizeLabel.textContent = freeSize ? "Size" : "Select Size";
    sizeError.hidden = true;
    detailSizes.innerHTML = currentProduct.sizes.map((size) => `
      <button type="button" class="size-option ${size === selectedSize ? "is-selected" : ""}"
        data-size="${escapeAttr(size)}" aria-pressed="${size === selectedSize}">${escapeHtml(size)}</button>
    `).join("");

    detailQtyValue = 1;
    detailQty.textContent = "1";
    updateDetailAddLabel();
    updateDetailWhatsapp();
    showLayer(productModal, detailOverlay, closeDetail, detailClose, {
      returnFocus: detailOptions.returnFocus || undefined
    });
  }

  function updateDetailWhatsapp() {
    if (!currentProduct) return;
    const sizeText = selectedSize ? " (Size: " + selectedSize + ")" : "";
    const msg = "Hello " + STORE_NAME + "! I'd like to know more about *" + currentProduct.name +
      "*" + sizeText + " — " + formatPrice(currentProduct.price) + ". Is Cash on Delivery available? Please also confirm metal/fabric details.";
    detailWhatsapp.href = whatsappUrl(msg);
  }

  function closeDetail(options) {
    hideLayer(productModal, detailOverlay, options);
  }

  function openSizeGuide() {
    showLayer(sizeModal, sizeOverlay, closeSizeGuide, sizeGuideClose);
  }

  function closeSizeGuide(options) {
    hideLayer(sizeModal, sizeOverlay, options);
  }

  /* =====================================================================
     Guest COD checkout — WhatsApp + owner dashboard sync
     ===================================================================== */
  function normalizeIndianPhone(raw) {
    let digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return digits;
  }

  function generateOrderId() {
    const d = new Date();
    const date = "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(6);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
    return "JJ-" + date + "-" + suffix;
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 9000);
    return fetch(url, Object.assign({}, options || {}, { signal: controller.signal }))
      .finally(() => clearTimeout(timer));
  }

  function readSavedProfile() {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    } catch {
      return null;
    }
  }

  function getVerifiedEmail() {
    return authSession && authSession.user && authSession.user.email
      ? String(authSession.user.email).trim().toLowerCase()
      : "";
  }

  function updateCodEmailHint() {
    if (!codEmailHint || !codEmailField) return;
    const verifiedEmail = getVerifiedEmail();
    const currentEmail = codEmailInput.value.trim().toLowerCase();
    const usingVerified = Boolean(verifiedEmail && currentEmail === verifiedEmail);
    codEmailField.classList.toggle("cod-email-field--verified", usingVerified);
    codEmailHint.textContent = usingVerified
      ? "Using your verified email — this order will sync automatically whenever you sign in with that email on any device."
      : verifiedEmail
        ? "Tip: use your verified email (" + verifiedEmail + ") to keep all your orders together on any device."
        : "Add your email to view and track this order from any other phone or computer — no password needed, just a one-time email code.";
  }

  function prefillCodForm() {
    const saved = readSavedProfile();
    const verifiedEmail = getVerifiedEmail();
    if (saved) {
      $("#codName").value = saved.name || "";
      $("#codPhone").value = saved.phone || "";
      $("#codAddress").value = saved.address || "";
      $("#codCity").value = saved.city || "";
      $("#codPincode").value = saved.pincode || "";
      codEmailInput.value = verifiedEmail || saved.email || "";
      codSaveDetails.checked = true;
    } else {
      codForm.reset();
      codSaveDetails.checked = false;
      const knownEmail = verifiedEmail || customerEmail.value.trim();
      if (knownEmail) codEmailInput.value = knownEmail;
    }
    updateCodEmailHint();
  }

  function renderCodTrackCard(order) {
    if (!codTrackCard) return;
    const email = order && order.customerEmail ? String(order.customerEmail).trim() : "";
    const verifiedEmail = getVerifiedEmail();
    codTrackCard.hidden = false;
    if (verifiedEmail) {
      codTrackTitle.textContent = "Synced to your verified email";
      codTrackText.textContent = "This order is linked to " + verifiedEmail + ". Verify that email in the Orders section on any other phone or computer to see its latest status.";
      codTrackSignInBtn.hidden = false;
      codTrackSignInBtn.textContent = "View my orders";
      codTrackSignInBtn.dataset.mode = "view";
    } else if (email) {
      codTrackTitle.textContent = "View this order on other devices";
      codTrackText.textContent = "We linked this order to " + email + ". On any other phone or computer, open Orders and verify that email with a one-time code — or sign in with it right now below.";
      codTrackSignInBtn.hidden = false;
      codTrackSignInBtn.textContent = "Sign in with this email to track";
      codTrackSignInBtn.dataset.mode = "signin";
    } else {
      codTrackTitle.textContent = "Saved on this device only";
      codTrackText.textContent = "You didn't add an email at checkout, so this order appears in this browser's Orders section. Next time, add your email at checkout to track it from any phone or computer.";
      codTrackSignInBtn.hidden = true;
    }
  }

  function openCod() {
    sanitizeBag();
    saveBag();
    renderBag();

    if (bag.length === 0) {
      showToast("Your bag is empty — add a piece first.");
      return;
    }
    closeCart({ skipFocusRestore: true });
    closeDetail({ skipFocusRestore: true });

    const sub = subtotal();
    const ship = shippingFor(sub);
    codSummary.innerHTML = bag.map((item) => `
      <div class="cod-summary__row">
        <span>${escapeHtml(item.name)} <small>(${escapeHtml(item.size)}) × ${item.qty}</small></span>
        <span>${formatPrice(item.price * item.qty)}</span>
      </div>
    `).join("") + `
      <div class="cod-summary__row"><span>Subtotal</span><span>${formatPrice(sub)}</span></div>
      <div class="cod-summary__row"><span>Delivery</span><span>${ship === 0 ? "Free" : formatPrice(ship)}</span></div>
      <div class="cod-summary__row cod-summary__total"><span>Payable on delivery</span><span>${formatPrice(sub + ship)}</span></div>
    `;
    codPlaceBtn.textContent = "Place Order · " + formatPrice(sub + ship);
    codFormError.hidden = true;
    prefillCodForm();
    codFormView.hidden = false;
    codSuccessView.hidden = true;
    showLayer(codModal, codOverlay, closeCod, $("#codName"), { returnFocus: cartToggle });
  }

  function closeCod(options) {
    hideLayer(codModal, codOverlay, options);
  }

  function orderFromServerShape(data) {
    return {
      orderId: data.order_id || data.orderId,
      date: data.created_at || data.date || new Date().toISOString(),
      items: Array.isArray(data.items) ? data.items : [],
      subtotal: Number(data.subtotal) || 0,
      shipping: Number(data.shipping) || 0,
      total: Number(data.total) || 0,
      paymentMethod: data.payment_method || data.paymentMethod || "Cash on Delivery",
      status: data.status || "placed",
      cancelledAt: data.cancelled_at || data.cancelledAt || null,
      customerEmail: data.customer_email || data.customerEmail || "",
      customer: data.customer || {}
    };
  }

  async function handleCodSubmit(event) {
    event.preventDefault();
    if (orderSubmissionInProgress) return;

    const emailValue = codEmailInput.value.trim();
    const customer = {
      name: $("#codName").value.trim(),
      phone: normalizeIndianPhone($("#codPhone").value),
      email: emailValue,
      address: $("#codAddress").value.trim(),
      city: $("#codCity").value.trim(),
      pincode: $("#codPincode").value.trim(),
      notes: $("#codNotes").value.trim()
    };

    let error = "";
    if (customer.name.length < 2) error = "Please enter your full name.";
    else if (!/^[6-9]\d{9}$/.test(customer.phone)) error = "Please enter a valid 10-digit Indian mobile number (starting with 6–9).";
    else if (emailValue && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailValue)) error = "Please enter a valid email address, or leave the email field empty.";
    else if (customer.address.length < 8) error = "Please enter your complete street address with house number and landmark.";
    else if (customer.city.length < 2) error = "Please enter your city or town.";
    else if (!/^[1-9]\d{5}$/.test(customer.pincode)) error = "Please enter a valid 6-digit Indian PIN code.";

    if (error) {
      codFormError.textContent = error;
      codFormError.hidden = false;
      return;
    }

    // Remember delivery details only if customer opted in
    try {
      if (codSaveDetails.checked) {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({
          name: customer.name, phone: customer.phone, email: customer.email,
          address: customer.address, city: customer.city, pincode: customer.pincode
        }));
      } else {
        localStorage.removeItem(PROFILE_KEY);
      }
    } catch { /* storage unavailable */ }

    orderSubmissionInProgress = true;
    codPlaceBtn.disabled = true;
    codFormError.hidden = true;

    const sub = subtotal();
    const ship = shippingFor(sub);
    const orderId = generateOrderId();
    const orderedItemsSnapshot = bag.map((item) => Object.assign({}, item));
    const orderPayload = {
      orderId,
      items: bag.map((item) => ({ id: item.id, size: item.size, qty: item.qty })),
      customer
    };
    let order = {
      orderId,
      date: new Date().toISOString(),
      items: orderedItemsSnapshot,
      subtotal: sub,
      shipping: ship,
      total: sub + ship,
      paymentMethod: "Cash on Delivery",
      status: "placed",
      cancelledAt: null,
      customerEmail: customer.email,
      customer
    };

    // Open WhatsApp immediately inside the user gesture so browsers don't block the popup
    const waUrl = whatsappUrl(buildOrderMessage(order));
    let waOpened = false;
    try {
      waOpened = Boolean(window.open(waUrl, "_blank", "noopener,noreferrer"));
    } catch {
      waOpened = false;
    }

    lastOrder = order;
    codOrderId.textContent = order.orderId;
    codOrderTotal.textContent = formatPrice(order.total);
    codWhatsappLink.href = waUrl;
    codOrderStorageMessage.textContent = waOpened
      ? "WhatsApp should now be open with your order message — press Send there. You can also tap the button below again."
      : "Tap the green WhatsApp button below to send your order details to our boutique right away.";
    codFormView.hidden = true;
    codSuccessView.hidden = false;

    try {
      // Best-effort background save to the boutique's server (validates prices & saves to dashboard DB)
      let savedToStore = false;
      if (location.protocol === "http:" || location.protocol === "https:") {
        try {
          const headers = { "Content-Type": "application/json" };
          if (authSession && authSession.access_token) headers.Authorization = "Bearer " + authSession.access_token;
          const response = await fetchWithTimeout("/api/orders", {
            method: "POST",
            headers,
            body: JSON.stringify(orderPayload)
          }, 10000);
          if (response.ok) {
            const data = await response.json();
            if (data && data.ok && data.order) {
              savedToStore = Boolean(data.savedToStore);
              const hasServerOrder = Boolean(data.order.order_id || data.order.created_at);
              const serverOrder = hasServerOrder ? orderFromServerShape(data.order) : data.order;
              order = Object.assign({}, order, serverOrder, {
                orderId: serverOrder.orderId || order.orderId,
                total: Number.isFinite(Number(serverOrder.total)) ? Number(serverOrder.total) : order.total,
                customer: customer
              });
            }
          }
        } catch (err) {
          console.warn("Order dashboard save skipped (using WhatsApp confirmation).", err);
        }
      }

      order.syncedToStore = savedToStore;
      lastOrder = order;
      codOrderId.textContent = order.orderId;
      codOrderTotal.textContent = formatPrice(order.total);
      const finalWaUrl = whatsappUrl(buildOrderMessage(order));
      codWhatsappLink.href = finalWaUrl;
      saveOrderLocally(order);
      renderOrders();

      const serverAssignedNewId = Boolean(savedToStore && order.orderId && order.orderId !== orderId);
      codOrderStorageMessage.textContent = serverAssignedNewId
        ? "Your order is saved in our boutique dashboard under Order ID " + order.orderId + " (shown above and in the green WhatsApp button below — use this button so the Order ID matches our records)."
        : savedToStore
          ? "Your order is also saved in our boutique dashboard. Please make sure you pressed Send in WhatsApp so we confirm it with you right away."
          : "Your order is saved in this browser's Orders section. Make sure you press Send on the WhatsApp message so our boutique receives and confirms it.";
      renderCodTrackCard(order);

      bag = [];
      saveBag();
      renderBag();
      showToast("Order " + order.orderId + " prepared — send on WhatsApp to confirm");
    } finally {
      orderSubmissionInProgress = false;
      codPlaceBtn.disabled = false;
      codPlaceBtn.textContent = "Place Order";
    }
  }

  /* =====================================================================
     Order history (local + optional cross-device verified account sync)
     ===================================================================== */
  function getLocalOrders() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistLocalOrders(orders) {
    localOrders = (Array.isArray(orders) ? orders : []).slice(0, 30);
    try { localStorage.setItem(ORDERS_KEY, JSON.stringify(localOrders)); } catch { /* storage unavailable */ }
  }

  function saveOrderLocally(order) {
    const orders = getLocalOrders().filter((o) => o.orderId !== order.orderId);
    orders.unshift(order);
    persistLocalOrders(orders);
  }

  function updateLocalOrderStatus(orderId, status, cancelledAt) {
    const updated = getLocalOrders().map((o) => o.orderId === orderId
      ? Object.assign({}, o, { status, cancelledAt: cancelledAt || null })
      : o);
    persistLocalOrders(updated);
  }

  function getMergedOrders() {
    const map = new Map();
    // Server orders first, then local overlay preserves customer details where server redacts nothing,
    // with server status winning when present.
    customerOrders.forEach((o) => map.set(o.orderId, o));
    localOrders.forEach((localOrder) => {
      const serverOrder = map.get(localOrder.orderId);
      if (serverOrder) {
        map.set(localOrder.orderId, Object.assign({}, localOrder, serverOrder, {
          customer: Object.keys(serverOrder.customer || {}).length ? serverOrder.customer : localOrder.customer,
          items: (serverOrder.items && serverOrder.items.length) ? serverOrder.items : localOrder.items
        }));
      } else {
        map.set(localOrder.orderId, localOrder);
      }
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  const STATUS_LABELS = {
    placed: "Placed",
    confirmed: "Confirmed",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled"
  };

  function renderOrders() {
    const orders = getMergedOrders();

    ordersStorageNote.textContent = authSession
      ? "Showing orders from this device and orders linked to your verified email."
      : "Showing orders saved on this browser. Your orders are also confirmed directly on WhatsApp.";

    clearOrdersBtn.hidden = localOrders.length === 0;

    if (orders.length === 0) {
      ordersList.innerHTML = "";
      ordersList.hidden = true;
      ordersEmpty.hidden = false;
      ordersEmpty.textContent = "No orders yet — add a piece from the collection to get started.";
      return;
    }

    ordersList.hidden = false;
    ordersEmpty.hidden = true;

    ordersList.innerHTML = orders.map((order) => {
      const date = new Date(order.date);
      const validDate = !Number.isNaN(date.getTime());
      const orderDate = validDate
        ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
        : "";
      const payment = order.paymentMethod || "Cash on Delivery";
      const status = STATUS_LABELS[order.status] ? order.status : "placed";
      const isCloudSynced = customerOrders.some((cloudOrder) => cloudOrder.orderId === order.orderId);
      const isCancelled = status === "cancelled";
      const canCancel = status === "placed" || status === "confirmed";
      const items = Array.isArray(order.items) ? order.items : [];
      const firstItem = items[0] || {};
      const catalogProduct = findCatalogProduct(firstItem.id, firstItem.name);
      const image = (catalogProduct && catalogProduct.image) || firstItem.image || "images/textiles.jpg";
      const cityLine = order.customer && order.customer.city
        ? '<p class="orders__item-payment">Deliver to: ' + escapeHtml(order.customer.city) + (order.customer.pincode ? " - " + escapeHtml(order.customer.pincode) : "") + "</p>"
        : "";
      const waHref = whatsappUrl(isCancelled ? buildCancelMessage(order) : buildOrderMessage(order));
      const waLabel = isCancelled ? "Confirm cancellation on WhatsApp" : "Send order details on WhatsApp";

      return `
        <div class="orders__item">
          <div class="orders__item-image">
            <img src="${escapeAttr(image)}" alt="${escapeAttr(firstItem.name || "Order item")}" loading="lazy" />
          </div>
          <div class="orders__item-header">
            <span class="orders__item-order">${escapeHtml(order.orderId)}</span>
            <span class="orders__item-date">${escapeHtml(orderDate)}</span>
          </div>
          <span class="orders__item-status status-${escapeAttr(status)}">${escapeHtml(STATUS_LABELS[status])}</span>
          <div class="orders__item-details">
            ${items.map((item) => `<p>${escapeHtml(item.name)} (${escapeHtml(item.size)}) × ${escapeHtml(item.qty)}</p>`).join("")}
            <p class="orders__item-payment">Payment: ${escapeHtml(payment)}</p>
            ${cityLine}
          </div>
          <span class="orders__item-total">${escapeHtml(formatPrice(order.total))}</span>
          <div class="orders__item-actions">
            <button class="btn btn--outline btn--full" type="button" data-order-action="buy-again" data-order-id="${escapeAttr(order.orderId)}">Buy Again</button>
            ${canCancel ? `<button class="btn btn--text btn--full" type="button" data-order-action="cancel" data-order-id="${escapeAttr(order.orderId)}">Cancel Order</button>` : ""}
            ${isCancelled ? `<button class="btn btn--text btn--full" type="button" data-order-action="remove" data-order-id="${escapeAttr(order.orderId)}">${isCloudSynced ? "Hide on This Device" : "Clear from This Device"}</button>` : ""}
            <a class="orders__item-wa" href="${escapeAttr(waHref)}" target="_blank" rel="noopener noreferrer">${waLabel}</a>
          </div>
        </div>
      `;
    }).join("");
  }

  function orderItemToBagItem(item) {
    if (!item || typeof item !== "object") return null;
    const product = findCatalogProduct(item.id, item.name);
    if (!product) return null;
    let size = typeof item.size === "string" ? item.size.trim() : "";
    if (!product.sizes.includes(size)) size = product.sizes[0];
    const qty = Math.min(10, Math.max(1, Math.floor(Number(item.qty) || 1)));
    return {
      key: product.id + "::" + size,
      id: product.id,
      name: product.name,     // current catalog name
      price: product.price,   // current catalog price (never stale order price)
      image: product.image,
      size,
      qty
    };
  }

  function handleBuyAgain(orderId) {
    const order = getMergedOrders().find((savedOrder) => savedOrder.orderId === orderId);
    if (!order || !Array.isArray(order.items) || order.items.length === 0) {
      showToast("The items from this order are unavailable.");
      return;
    }

    const items = order.items.map(orderItemToBagItem);
    const validItems = items.filter(Boolean);
    const skipped = items.length - validItems.length;

    if (validItems.length === 0) {
      showToast("None of these items are in the current collection.");
      return;
    }

    validItems.forEach((item) => {
      const existing = bag.find((bagItem) => bagItem.key === item.key);
      if (existing) existing.qty = Math.min(10, existing.qty + item.qty);
      else bag.push(item);
    });
    saveBag();
    renderBag();
    openCart();
    showToast(skipped > 0
      ? validItems.length + " item(s) added at current prices (" + skipped + " no longer available)."
      : "Items added back to your bag at current prices.");
  }

  async function handleCancelOrder(orderId) {
    const order = getMergedOrders().find((savedOrder) => savedOrder.orderId === orderId);
    if (!order) {
      showToast("This order was not found in your order history.");
      return;
    }
    if (order.status === "cancelled") {
      showToast("This order is already cancelled.");
      return;
    }
    if (order.status === "shipped" || order.status === "delivered") {
      showToast("This order is already on its way — please message us on WhatsApp.");
      return;
    }
    if (!window.confirm(
      "Cancel order " + orderId + " (" + formatPrice(order.total) + ")?\n\n" +
      "WhatsApp will open with a cancellation message — press Send in WhatsApp so our boutique confirms and cancels your order."
    )) return;

    let businessError = "";
    let cancelledInStore = false;

    if (location.protocol === "http:" || location.protocol === "https:") {
      try {
        const headers = { "Content-Type": "application/json" };
        if (authSession && authSession.access_token) headers.Authorization = "Bearer " + authSession.access_token;
        const response = await fetchWithTimeout("/api/orders/cancel", {
          method: "POST",
          headers,
          body: JSON.stringify({ orderId })
        }, 8000);
        const data = await response.json().catch(() => ({}));
        if (!response.ok && data.code === "not_cancellable") {
          businessError = data.error || "This order could not be cancelled here. Please message us on WhatsApp.";
        } else if (response.ok && data && data.cancelledInStore) {
          cancelledInStore = true;
        }
      } catch { /* offline or local file — notify on WhatsApp */ }
    }

    if (businessError) {
      showToast(businessError);
      return;
    }

    if (cancelledInStore) {
      const cancelledAt = new Date().toISOString();
      updateLocalOrderStatus(orderId, "cancelled", cancelledAt);
      customerOrders = customerOrders.map((savedOrder) => savedOrder.orderId === orderId
        ? Object.assign({}, savedOrder, { status: "cancelled", cancelledAt })
        : savedOrder);
      renderOrders();
    }

    // Always open WhatsApp so the boutique owner confirms guest cancellations personally
    const cancelUrl = whatsappUrl(buildCancelMessage(order));
    try { window.open(cancelUrl, "_blank", "noopener,noreferrer"); } catch { /* blocked */ }
    showToast(cancelledInStore
      ? "Order cancelled — press Send in WhatsApp to notify our boutique."
      : "Press Send in WhatsApp to complete your cancellation request — our boutique will confirm it.");
  }

  function handleRemoveOrder(orderId) {
    const order = getMergedOrders().find((savedOrder) => savedOrder.orderId === orderId);
    if (!order || order.status !== "cancelled") {
      showToast("Only cancelled orders can be removed from history.");
      return;
    }
    persistLocalOrders(getLocalOrders().filter((o) => o.orderId !== orderId));
    const isCloudSynced = customerOrders.some((o) => o.orderId === orderId);
    customerOrders = customerOrders.filter((o) => o.orderId !== orderId);
    renderOrders();
    // Boutique order records are never deleted from the server — only this browser's view is cleared.
    showToast(isCloudSynced
      ? "Hidden on this device for now — synced orders stay safe in your email history."
      : "Cleared from this device's order history.");
  }

  /* =====================================================================
     Optional Supabase email OTP sign-in (verified on server for sync)
     ===================================================================== */
  function setCustomerAuthMessage(message, isError) {
    customerAuthMessage.textContent = message || "";
    customerAuthMessage.classList.toggle("is-error", Boolean(isError));
  }

  function useLocalOrderStorage(message) {
    customerAuthReady = true;
    customerAuthForm.hidden = true;
    customerSignedIn.hidden = true;
    setCustomerAuthMessage(message || "Order sync is not enabled — orders are saved on this device.", false);
    renderOrders();
  }

  function updateCustomerAuthUi() {
    const signedIn = Boolean(authSession);
    customerAuthForm.hidden = signedIn;
    customerSignedIn.hidden = !signedIn;
    if (signedIn) {
      customerEmailDisplay.textContent = authSession.user.email || "";
      customerEmail.value = authSession.user.email || "";
      customerOtpRow.hidden = true;
      customerOtp.value = "";
      sendCustomerOtpBtn.textContent = "Send code";
      setCustomerAuthMessage("Your verified email orders and orders on this device appear below.", false);
    } else {
      customerEmailDisplay.textContent = "";
      sendCustomerOtpBtn.textContent = "Send code";
      setCustomerAuthMessage("Enter your email to receive a one-time sign-in code.", false);
    }
    if (signedIn && codEmailInput && !codEmailInput.value.trim()) {
      codEmailInput.value = getVerifiedEmail();
    }
    updateCodEmailHint();
    renderOrders();
  }

  async function loadCustomerOrders() {
    if (!authSession || !authSession.access_token) return false;
    if (!(location.protocol === "http:" || location.protocol === "https:")) return false;
    // Capture the session that started this request. If the customer signs out or switches
    // account while the request is in flight, its late response must never repaint orders.
    const requestSession = authSession;
    try {
      const response = await fetchWithTimeout("/api/my-orders", {
        method: "POST",
        headers: { Authorization: "Bearer " + requestSession.access_token }
      }, 10000);
      if (!response.ok) throw new Error("Could not load verified orders.");
      const data = await response.json();
      // A sign-out, account switch or token refresh superseded this request. Null is a
      // distinct "discarded" result so callers don't treat it as a failed refresh.
      if (authSession !== requestSession) return null;
      lastOrdersRefreshAt = Date.now();
      customerOrders = (data.orders || []).map(orderFromServerShape);
      renderOrders();
      return true;
    } catch (error) {
      console.warn("Could not load cross-device orders.", error);
      setCustomerAuthMessage("Couldn't refresh cross-device orders right now — showing orders on this device.", true);
      return false;
    }
  }

  let supabaseSdkPromise = null;
  function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return Promise.resolve(window.supabase);
    }
    if (supabaseSdkPromise) return supabaseSdkPromise;
    supabaseSdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      // Self-hosted, pinned @supabase/supabase-js@2.121.0 (official npm UMD build) — no third-party CDN needed.
      script.src = "/supabase.min.js";
      script.async = true;
      script.onload = () => {
        if (window.supabase && typeof window.supabase.createClient === "function") resolve(window.supabase);
        else reject(new Error("Sign-in library could not be loaded."));
      };
      script.onerror = () => {
        supabaseSdkPromise = null;
        reject(new Error("Sign-in library could not be loaded."));
      };
      document.head.appendChild(script);
    });
    return supabaseSdkPromise;
  }

  let otpCooldownTimer = null;
  let otpCooldownRemaining = 0;
  let otpSentForEmail = "";
  let lastOrdersRefreshAt = 0;

  function clearOtpCooldown() {
    if (otpCooldownTimer) clearInterval(otpCooldownTimer);
    otpCooldownTimer = null;
    otpCooldownRemaining = 0;
    if (sendCustomerOtpBtn) {
      sendCustomerOtpBtn.disabled = !customerAuthReady;
      sendCustomerOtpBtn.textContent = otpSentForEmail ? "Resend code" : "Send code";
    }
  }

  function startOtpCooldown(seconds) {
    if (otpCooldownTimer) clearInterval(otpCooldownTimer);
    otpCooldownRemaining = seconds;
    sendCustomerOtpBtn.disabled = true;
    sendCustomerOtpBtn.textContent = "Resend in " + otpCooldownRemaining + "s";
    otpCooldownTimer = setInterval(() => {
      otpCooldownRemaining -= 1;
      if (otpCooldownRemaining <= 0) clearOtpCooldown();
      else sendCustomerOtpBtn.textContent = "Resend in " + otpCooldownRemaining + "s";
    }, 1000);
  }

  async function initCustomerAuth() {
    if (!(location.protocol === "http:" || location.protocol === "https:")) {
      useLocalOrderStorage("You're viewing offline — orders are saved on this device. Cross-device email sign-in works on the hosted website.");
      return;
    }
    try {
      const response = await fetchWithTimeout("/api/customer-config", { headers: { Accept: "application/json" } }, 6000);
      if (!response.ok) throw new Error("Customer config could not be loaded.");
      const config = await response.json();
      if (config.configured === false || !config.url || !config.anonKey) {
        useLocalOrderStorage("Optional cross-device sign-in isn't set up yet — orders on this device are always shown above.");
        return;
      }
      await loadSupabaseSdk();

      const url = new URL(window.location.href);
      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
      const tokenHashParam = url.searchParams.get("token_hash");
      const codeParam = url.searchParams.get("code");
      const hadAuthReturn = Boolean(hashParams.get("access_token") || tokenHashParam || codeParam);
      let authReturnError = url.searchParams.get("error_description") || hashParams.get("error_description") || "";

      // Implicit flow keeps email magic links working even when opened on another phone/browser
      supabaseClient = window.supabase.createClient(config.url, config.anonKey, {
        auth: {
          flowType: "implicit",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true
        }
      });

      let linkedSession = null;
      if (tokenHashParam) {
        const { data, error } = await supabaseClient.auth.verifyOtp({ token_hash: tokenHashParam, type: url.searchParams.get("type") || "email" });
        if (error) authReturnError = error.message;
        else linkedSession = data.session;
      } else if (codeParam) {
        const { data, error } = await supabaseClient.auth.exchangeCodeForSession(codeParam);
        if (error) authReturnError = error.message;
        else linkedSession = data.session;
      }

      const { data, error } = await supabaseClient.auth.getSession();
      if (error && !linkedSession) throw error;
      authSession = linkedSession || data.session;

      if (!authSession && hashParams.get("access_token")) {
        const { data: setData, error: setErr } = await supabaseClient.auth.setSession({
          access_token: hashParams.get("access_token"),
          refresh_token: hashParams.get("refresh_token") || ""
        });
        if (setErr) authReturnError = setErr.message;
        else authSession = setData.session;
      }

      if (hadAuthReturn || authReturnError) {
        try { window.history.replaceState({}, document.title, window.location.pathname + "#orders"); } catch { /* ignore */ }
      }

      customerAuthReady = true;
      sendCustomerOtpBtn.disabled = otpCooldownRemaining > 0;
      verifyCustomerOtpBtn.disabled = false;
      updateCustomerAuthUi();
      supabaseClient.auth.onAuthStateChange((_event, session) => {
        authSession = session;
        customerOrders = [];
        updateCustomerAuthUi();
        if (session) setTimeout(() => loadCustomerOrders(), 0);
      });
      if (authSession) await loadCustomerOrders();

      if (authSession && hadAuthReturn) {
        setCustomerAuthMessage("Signed in from your email link — orders linked to " + (authSession.user.email || "your email") + " are shown above.", false);
        showToast("Email verified — cross-device orders loaded");
      } else if (authReturnError) {
        setCustomerAuthMessage("That email sign-in link could not be used (" + authReturnError + "). Enter your email below to get a fresh code.", true);
      }
      if (hadAuthReturn || authReturnError) {
        const ordersSection = document.getElementById("orders");
        if (ordersSection) setTimeout(() => ordersSection.scrollIntoView({ behavior: "smooth" }), 120);
      }
    } catch (error) {
      console.warn("Customer email sign-in unavailable.", error);
      supabaseClient = null;
      authSession = null;
      useLocalOrderStorage("Cross-device sign-in is unavailable right now — orders are still saved on this device.");
    }
  }

  async function sendCustomerOtp() {
    const email = customerEmail.value.trim().toLowerCase();
    if (!supabaseClient) {
      setCustomerAuthMessage("Email sign-in is not available right now.", true);
      return;
    }
    if (otpCooldownRemaining > 0) return;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setCustomerAuthMessage("Enter a valid email address first.", true);
      customerEmail.focus();
      return;
    }
    sendCustomerOtpBtn.disabled = true;
    sendCustomerOtpBtn.textContent = "Sending…";
    try {
      const { error } = await supabaseClient.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: window.location.origin
        }
      });
      if (error) throw error;
      otpSentForEmail = email;
      customerEmail.value = email;
      customerOtpRow.hidden = false;
      customerOtp.value = "";
      customerOtp.focus();
      setCustomerAuthMessage("Email sent to " + email + ". Enter the code from that email below — or tap the sign-in link inside it (works on any device). Check spam/promotions if you don't see it within a minute.", false);
      startOtpCooldown(60);
    } catch (error) {
      console.error("Could not send OTP.", error);
      const msg = error && error.message ? error.message : "";
      if ((error && error.status === 429) || /rate limit|too many|security purposes/i.test(msg)) {
        const secMatch = msg.match(/after\s+(\d+)\s+seconds?/i);
        const waitSecs = secMatch ? Math.max(5, Math.min(3600, Number(secMatch[1]))) : 60;
        otpSentForEmail = email;
        customerOtpRow.hidden = false;
        setCustomerAuthMessage("A code was already emailed to " + email + " moments ago — check your inbox/spam and enter that code below. You can request a new one in " + waitSecs + " seconds.", false);
        startOtpCooldown(waitSecs);
      } else {
        setCustomerAuthMessage(msg || "Could not send a code. Please try again shortly.", true);
        sendCustomerOtpBtn.disabled = !customerAuthReady;
        sendCustomerOtpBtn.textContent = otpSentForEmail ? "Resend code" : "Send code";
      }
    }
  }

  async function verifyCustomerEmail() {
    const email = customerEmail.value.trim().toLowerCase();
    const token = customerOtp.value.replace(/\s+/g, "");
    if (!supabaseClient) return;
    if (!email || token.length < 6) {
      setCustomerAuthMessage("Enter the code from your email (or open the sign-in link inside that email instead).", true);
      return;
    }
    verifyCustomerOtpBtn.disabled = true;
    verifyCustomerOtpBtn.textContent = "Verifying…";
    try {
      const { data, error } = await supabaseClient.auth.verifyOtp({ email, token, type: "email" });
      if (error) throw error;
      authSession = data.session;
      if (!authSession) throw new Error("Verification did not create a session.");
      otpSentForEmail = "";
      clearOtpCooldown();
      updateCustomerAuthUi();
      await loadCustomerOrders();
      showToast("Email verified — cross-device orders loaded");
    } catch (error) {
      console.error("Could not verify OTP.", error);
      const msg = error && error.message ? error.message : "";
      if (/expired|invalid|token|code/i.test(msg)) {
        setCustomerAuthMessage("That code is incorrect or has expired. Tap Resend code once the timer ends for a fresh one, or open the sign-in link in your latest email.", true);
      } else {
        setCustomerAuthMessage(msg || "That code could not be verified. Check it and try again.", true);
      }
    } finally {
      verifyCustomerOtpBtn.disabled = false;
      verifyCustomerOtpBtn.textContent = "Verify email";
    }
  }

  async function signOutCustomer() {
    if (!supabaseClient) return;
    customerSignOutBtn.disabled = true;
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;
      clearOtpCooldown();
      otpSentForEmail = "";
      authSession = null;
      customerOrders = [];
      updateCustomerAuthUi();
      setCustomerAuthMessage("Signed out. Orders placed on this device are still shown above.", false);
    } catch (error) {
      setCustomerAuthMessage("Could not sign out. Please try again.", true);
    } finally {
      customerSignOutBtn.disabled = false;
    }
  }

  /* =====================================================================
     Product filters & scroll reveal
     ===================================================================== */
  function revealEl(el) {
    el.classList.add("is-visible");
    if (revealObserver) revealObserver.unobserve(el);
  }

  function applyFilter(category) {
    let visible = 0;
    $$(".product").forEach((card) => {
      const tags = (card.dataset.tags || "").split(" ").filter(Boolean);
      const match = category === "all" || card.dataset.category === category || tags.includes(category);
      card.classList.toggle("is-hidden", !match);
      if (match) {
        visible++;
        revealEl(card); // ensure filtered-in cards are never stuck at opacity 0
      }
    });
    $("#emptyState").hidden = visible > 0;

    $$(".filter").forEach((btn) => {
      const active = btn.dataset.filter === category;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  /* =====================================================================
     Event bindings
     ===================================================================== */
  $$(".product__add, .product__title-btn, .product__media img").forEach((el) => {
    el.addEventListener("click", () => {
      const card = el.closest(".product");
      if (card) openDetail(card);
    });
  });

  $$(".filter").forEach((btn) => {
    btn.addEventListener("click", () => applyFilter(btn.dataset.filter));
  });

  $$("[data-footer-filter]").forEach((link) => {
    link.addEventListener("click", () => applyFilter(link.dataset.footerFilter));
  });

  detailClose.addEventListener("click", () => closeDetail());
  detailOverlay.addEventListener("click", () => closeDetail());
  sizeGuideOpen.addEventListener("click", openSizeGuide);
  sizeGuideClose.addEventListener("click", () => closeSizeGuide());
  sizeOverlay.addEventListener("click", () => closeSizeGuide());

  detailThumbs.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-src]");
    if (!btn) return;
    $$("button", detailThumbs).forEach((b) => b.classList.toggle("is-active", b === btn));
    detailImage.src = btn.dataset.src;
  });

  detailSizes.addEventListener("click", (event) => {
    const btn = event.target.closest(".size-option");
    if (!btn) return;
    selectedSize = btn.dataset.size;
    $$(".size-option", detailSizes).forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-selected", active);
      b.setAttribute("aria-pressed", String(active));
    });
    sizeError.hidden = true;
    updateDetailWhatsapp();
  });

  detailQtyDec.addEventListener("click", () => {
    detailQtyValue = Math.max(1, detailQtyValue - 1);
    detailQty.textContent = String(detailQtyValue);
    updateDetailAddLabel();
  });
  detailQtyInc.addEventListener("click", () => {
    detailQtyValue = Math.min(10, detailQtyValue + 1);
    detailQty.textContent = String(detailQtyValue);
    updateDetailAddLabel();
  });

  detailAdd.addEventListener("click", () => {
    if (!currentProduct) return;
    if (!selectedSize) {
      sizeError.hidden = false;
      const firstOption = detailSizes.querySelector(".size-option");
      if (firstOption) firstOption.focus();
      return;
    }
    addToBag(currentProduct, selectedSize, detailQtyValue);
    closeDetail({ skipFocusRestore: true });
    openCart();
  });

  cartToggle.addEventListener("click", openCart);
  cartClose.addEventListener("click", () => closeCart());
  cartOverlay.addEventListener("click", () => closeCart());

  cartItems.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const { action, key } = btn.dataset;
    if (action === "inc") changeQty(key, 1);
    if (action === "dec") changeQty(key, -1);
    if (action === "remove") removeFromBag(key);
  });

  checkoutBtn.addEventListener("click", openCod);

  // Capture-phase listener handles broken images without inline event handlers (CSP-safe)
  ordersList.addEventListener("error", (event) => {
    const img = event.target;
    if (img && img.tagName === "IMG" && !img.dataset.fallbackApplied) {
      img.dataset.fallbackApplied = "1";
      img.src = "images/textiles.jpg";
    }
  }, true);

  ordersList.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-order-action]");
    if (!btn) return;
    const action = btn.dataset.orderAction;
    if (action === "buy-again") handleBuyAgain(btn.dataset.orderId);
    if (action === "cancel") handleCancelOrder(btn.dataset.orderId);
    if (action === "remove") handleRemoveOrder(btn.dataset.orderId);
  });

  clearOrdersBtn.addEventListener("click", () => {
    if (!window.confirm("Clear order history stored on this browser? This does not cancel orders you already sent to the boutique.")) return;
    try { localStorage.removeItem(ORDERS_KEY); } catch { /* storage unavailable */ }
    persistLocalOrders([]);
    renderOrders();
    showToast("Cleared browser order history.");
  });

  // Keep order history in sync if orders are placed/cancelled/removed in another open tab
  window.addEventListener("storage", (event) => {
    if (event.key == null || event.key === ORDERS_KEY) {
      localOrders = getLocalOrders();
      renderOrders();
    }
  });

  codClose.addEventListener("click", () => closeCod());
  codOverlay.addEventListener("click", () => closeCod());
  codBackBtn.addEventListener("click", () => {
    closeCod({ skipFocusRestore: true });
    openCart();
  });
  codContinueBtn.addEventListener("click", () => closeCod());
  codForm.addEventListener("submit", handleCodSubmit);

  customerAuthForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!customerAuthReady || !supabaseClient) return;
    if (customerOtpRow.hidden) sendCustomerOtp();
    else verifyCustomerEmail();
  });
  sendCustomerOtpBtn.addEventListener("click", () => {
    if (!customerAuthReady || !supabaseClient) return;
    sendCustomerOtp();
  });
  customerEmail.addEventListener("input", () => {
    if (otpCooldownRemaining > 0) return;
    const currentEmail = customerEmail.value.trim().toLowerCase();
    if (otpSentForEmail && currentEmail !== otpSentForEmail) {
      customerOtpRow.hidden = true;
      customerOtp.value = "";
      sendCustomerOtpBtn.textContent = "Send code";
    }
    sendCustomerOtpBtn.disabled = !customerAuthReady;
  });
  customerSignOutBtn.addEventListener("click", signOutCustomer);
  codEmailInput.addEventListener("input", updateCodEmailHint);
  if (codTrackSignInBtn) {
    codTrackSignInBtn.addEventListener("click", () => {
      const email = lastOrder && lastOrder.customerEmail ? String(lastOrder.customerEmail).trim() : "";
      const mode = codTrackSignInBtn.dataset.mode;
      closeCod();
      if (mode === "signin" && email && !authSession) {
        customerEmail.value = email;
        customerEmail.dispatchEvent(new Event("input", { bubbles: true }));
        customerOtpRow.hidden = true;
        customerOtp.value = "";
      }
      const ordersSection = document.getElementById("orders");
      if (ordersSection) ordersSection.scrollIntoView({ behavior: "smooth" });
      if (mode === "signin" && email && !authSession) {
        setTimeout(() => { if (!authSession) customerEmail.focus({ preventScroll: true }); }, 450);
      }
    });
  }
  if (refreshCustomerOrdersBtn) {
    refreshCustomerOrdersBtn.addEventListener("click", async () => {
      refreshCustomerOrdersBtn.disabled = true;
      const result = await loadCustomerOrders();
      refreshCustomerOrdersBtn.disabled = false;
      // A newer session (or sign-out) superseded this request; that flow owns the UI feedback.
      if (result === null) return;
      showToast(result ? "Orders refreshed from your account" : "Could not refresh orders right now — please try again.");
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && authSession && Date.now() - lastOrdersRefreshAt > 15000) {
      loadCustomerOrders();
    }
  });

  menuToggle.addEventListener("click", () => {
    if (mobileNav.hidden) openMobileNav();
    else closeMobileNav();
  });

  $$(".mobile-nav a").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  document.addEventListener("click", (event) => {
    if (!mobileNav.hidden && !mobileNav.contains(event.target) && !menuToggle.contains(event.target)) {
      closeMobileNav();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const top = openLayers[openLayers.length - 1];
      if (top) {
        event.preventDefault();
        top.closeFn();
      } else if (!mobileNav.hidden) {
        closeMobileNav();
      }
      return;
    }
    if (event.key === "Tab") {
      const top = openLayers[openLayers.length - 1];
      if (!top) return;
      const focusable = getFocusable(top.el);
      if (focusable.length === 0) {
        event.preventDefault();
        top.el.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !top.el.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !top.el.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener("scroll", () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
    if (!mobileNav.hidden) updateMobileNavPosition();
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (!mobileNav.hidden) updateMobileNavPosition();
    if (window.innerWidth > 980 && !mobileNav.hidden) closeMobileNav();
  }, { passive: true });

  /* ---------- Scroll reveal ---------- */
  const revealItems = $$(".reveal");
  let revealObserver = null;

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) revealEl(entry.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -20px 0px" });
    revealItems.forEach((el) => revealObserver.observe(el));

    const checkReveals = () => {
      revealItems.forEach((el) => {
        if (el.classList.contains("is-visible") || el.classList.contains("is-hidden")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) revealEl(el);
      });
    };
    window.addEventListener("scroll", checkReveals, { passive: true });
    window.addEventListener("load", checkReveals);
    setTimeout(checkReveals, 300);
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Shared product navigation for showcase rails/cards ---------- */
  window.JJStore = {
    applyFilter,
    openProductById(id, options) {
      const opts = options || {};
      const card = document.querySelector('.product[data-id="' + id + '"]');
      if (!card) return false;

      if (opts.filter) {
        const filterBtn = document.querySelector('.filter[data-filter="' + opts.filter + '"]');
        if (filterBtn && !filterBtn.classList.contains("is-active")) filterBtn.click();
      }

      openDetail(card, { returnFocus: opts.returnFocus || undefined });
      return true;
    }
  };

  /* ---------- Initial boot ---------- */
  bag = loadBag();
  bag = sanitizeBag();
  saveBag();
  localOrders = getLocalOrders();
  $("#year").textContent = String(new Date().getFullYear());
  document.body.classList.remove("no-scroll");
  applyStoreConfig();
  renderBag();
  renderOrders();
  syncBodyScroll();
  syncInert();
  initCustomerAuth();
})();

/* =====================================================================
   MotionSites showcase layer — Verrel curved rail + Sapheira Gohona chapter
   Progressive enhancement only: never hijacks vertical page scroll/wheel,
   never duplicates .product cards, and opens real products via script.js.
   ===================================================================== */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const inrFormat = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });
  const clampNum = (v, a, b) => Math.max(a, Math.min(b, v));

  function openCatalogProduct(id, sourceEl) {
    if (!id) return;
    const card = document.querySelector('.product[data-id="' + id + '"]');
    if (!card) return;

    const source = sourceEl && sourceEl.closest ? sourceEl : null;
    const fromGahanalaya = Boolean(source && source.closest("#gahanalaya"));
    const inCanonicalCollection = Boolean(source && source.closest("#collection"));
    const store = window.JJStore;

    let filter = null;
    let returnFocus = null;
    let destination = null;
    let sectionHash = "";

    if (fromGahanalaya) {
      destination = document.getElementById("ghCollection");
      sectionHash = "#ghCollection";
      const indexButton = document.querySelector('.gh-list-btn[data-open-product="' + id + '"]');
      if (indexButton) {
        // Focus updates the cream index preview; preventScroll keeps the section jump explicit below.
        try { indexButton.focus({ preventScroll: true }); } catch { indexButton.focus(); }
        returnFocus = indexButton;
      }
    } else if (!inCanonicalCollection) {
      destination = document.getElementById("collection");
      sectionHash = "#collection";
      filter = card.dataset.category === "accessories" ? "accessories" : "clothing";
      returnFocus = card.querySelector(".product__title-btn") || card.querySelector(".product__add");
    }

    if (destination) {
      const scrollMargin = Number.parseFloat(window.getComputedStyle(destination).scrollMarginTop) || 84;
      const destinationTop = destination.getBoundingClientRect().top + window.scrollY - scrollMargin;
      const root = document.documentElement;
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, Math.max(0, destinationTop));
      root.style.scrollBehavior = previousScrollBehavior;

      if (sectionHash && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", sectionHash);
      }
    }

    card.classList.remove("is-spotlight");
    void card.offsetWidth;
    card.classList.add("is-spotlight");
    window.setTimeout(() => card.classList.remove("is-spotlight"), 2800);

    if (store && typeof store.openProductById === "function") {
      store.openProductById(id, { filter, returnFocus });
    } else {
      const trigger = card.querySelector(".product__title-btn") || card.querySelector(".product__add");
      if (trigger) trigger.click();
    }
  }

  /* Shared delegate for showcase buttons/cards opening the real detail modal */
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-product]");
    if (!trigger) return;
    event.preventDefault();
    openCatalogProduct(trigger.dataset.openProduct, trigger);
  });

  document.addEventListener("keydown", (event) => {
    const el = event.target.closest('[role="button"][data-open-product]');
    if (!el) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCatalogProduct(el.dataset.openProduct, el);
    }
  });

  /* =====================================================================
     1. Verrel curved brass rail (normal-flow, touch-friendly, non-jacking)
     ===================================================================== */
  const zone = document.getElementById("zone");
  if (zone) {
    const itemsEl = document.getElementById("railItems");
    const footLeft = document.getElementById("footLeft");
    const lName = document.getElementById("lName");
    const lPrice = document.getElementById("lPrice");
    const hintEl = document.getElementById("railHint");
    const thumb = document.getElementById("thumb");
    const progressEl = document.getElementById("progress");
    const railMain = document.getElementById("railMain");
    const railHi = document.getElementById("railHi");
    const railShadow = document.getElementById("railShadow");
    const railSvg = document.getElementById("railSvg");
    const prevBtn = document.getElementById("railPrev");
    const nextBtn = document.getElementById("railNext");

    if (itemsEl && thumb && progressEl) {
      const nodes = Array.from(itemsEl.querySelectorAll(".g"));
      const H = nodes.map((el, i) => {
        const id = el.dataset.productId || "";
        const card = document.querySelector('.product[data-id="' + id + '"]');
        const name = card ? card.dataset.name : (el.dataset.name || "");
        const price = card ? Number(card.dataset.price) : Number(el.dataset.price || 0);
        return {
          id, i, name, price,
          el,
          drop: el.querySelector(".drop"),
          sway: el.querySelector(".sway"),
          lift: el.querySelector(".lift"),
          wire: el.querySelector(".hanger-wire"),
          garment: el.querySelector(".garment"),
          tag: el.querySelector(".tag"),
          shadow: el.querySelector(".shadow"),
          hit: el.querySelector(".hit"),
          tilt: Number(el.dataset.tilt || 0),
          off: 0, a: 0, av: 0
        };
      }).filter((o) => o.el && o.sway && o.hit);

      let U = 1;
      let cfg = { top: 30, sag: 32, gap: 206, start: 168, cw: 152, ch: 196 };
      let cur = 0, target = 0, vel = 0, maxS = 0, spanW = 1, hov = -1, lastW = 0;
      let dragging = false, dragMoved = false, dragStartX = 0, dragStartY = 0, dragT = 0;
      let lastX = 0, lastT = 0, dragV = 0;
      let railInView = true;

      function scaleFactor() {
        const W = zone.clientWidth || window.innerWidth;
        return W <= 820 ? clampNum(W / 390, 0.94, 1.12) : U;
      }

      function readCfg() {
        const cs = getComputedStyle(zone);
        const num = (name, fallback) => {
          const v = parseFloat(cs.getPropertyValue(name));
          return Number.isFinite(v) ? v : fallback;
        };
        cfg = {
          top: num("--rail-top", 30),
          sag: num("--rail-sag", 32),
          gap: num("--gap", 206),
          start: num("--start", 168),
          cw: num("--cw", 152),
          ch: num("--ch", 196)
        };
      }

      function railY(x, W) {
        const half = Math.max(1, W / 2);
        const t = (x - W / 2) / half;
        return (cfg.top + cfg.sag * (1 - t * t)) * U;
      }

      function drawRail(W) {
        if (!(W > 0)) return;
        const y0 = railY(0, W);
        const yc = 2 * railY(W / 2, W) - y0;
        const h = Math.max(120, yc + 40);
        railSvg.setAttribute("viewBox", "0 0 " + W + " " + h.toFixed(1));
        railSvg.setAttribute("height", h.toFixed(1));
        const d = "M0 " + y0.toFixed(2) + " Q" + (W / 2).toFixed(2) + " " + yc.toFixed(2) + " " + W.toFixed(2) + " " + y0.toFixed(2);
        railMain.setAttribute("d", d);
        railMain.setAttribute("stroke-width", (5.2 * U).toFixed(2));
        railHi.setAttribute("d", "M0 " + (y0 - 1.3 * U).toFixed(2) + " Q" + (W / 2).toFixed(2) + " " + (yc - 1.3 * U).toFixed(2) + " " + W.toFixed(2) + " " + (y0 - 1.3 * U).toFixed(2));
        railHi.setAttribute("stroke-width", (1.1 * U).toFixed(2));
        railShadow.setAttribute("d", "M0 " + (y0 + 4 * U).toFixed(2) + " Q" + (W / 2).toFixed(2) + " " + (yc + 4 * U).toFixed(2) + " " + W.toFixed(2) + " " + (y0 + 4 * U).toFixed(2));
        railShadow.setAttribute("stroke-width", (3 * U).toFixed(2));
      }

      function bounds() {
        const W = zone.clientWidth || 1;
        const s = scaleFactor();
        spanW = (cfg.start * 2 + (H.length - 1) * cfg.gap) * s;
        maxS = Math.max(0, spanW - W);
        const pct = spanW > 0 ? clampNum((W / spanW) * 100, 14, 100) : 58;
        thumb.style.width = pct.toFixed(2) + "%";
        progressEl.setAttribute("aria-valuemin", "0");
        progressEl.setAttribute("aria-valuemax", "100");
      }

      function renderFrame(dt, immediate) {
        const W = zone.clientWidth;
        if (!(W > 0)) return;
        if (W !== lastW) { lastW = W; drawRail(W); bounds(); }
        const s = scaleFactor();
        target = clampNum(target, 0, maxS);
        const prev = cur;
        cur += (target - cur) * (immediate ? 1 : (1 - Math.pow(1 - 0.085, dt)));
        if (Math.abs(target - cur) < 0.01) cur = target;
        vel = dt > 0 ? (cur - prev) / dt : 0;

        const gap = cfg.gap * s, start = cfg.start * s;
        for (let i = 0; i < H.length; i++) {
          const o = H[i];
          const d = hov < 0 ? 0 : i - hov;
          const ad = Math.abs(d);
          const offT = (hov < 0 || d === 0) ? 0 : Math.sign(d) * [0, 44, 22, 8, 0][Math.min(ad, 4)] * s;
          o.off += (offT - o.off) * (immediate ? 1 : (1 - Math.pow(1 - 0.16, dt)));
          const x = start + i * gap - cur + o.off;
          const y = railY(x, W) - 2 * s;
          o.el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
          if (!reduceMotion) {
            const at = clampNum(-vel * 0.2, -7, 7);
            o.av += (at - o.a) * 0.05 * dt;
            o.av *= Math.pow(0.88, dt);
            o.a += o.av * dt;
            o.sway.style.transform = "rotate(" + o.a.toFixed(3) + "deg)";
          }
        }

        const p = maxS > 0 ? cur / maxS : 0;
        const thumbPct = parseFloat(thumb.style.width) || 42;
        thumb.style.left = (p * Math.max(0, 100 - thumbPct)).toFixed(2) + "%";
        progressEl.setAttribute("aria-valuenow", String(Math.round(p * 100)));
      }

      function layout() {
        const W = zone.clientWidth || window.innerWidth;
        U = W <= 820 ? 1 : clampNum(W / 1440, 0.8, 1.16);
        readCfg();
        const s = scaleFactor();
        const cw = cfg.cw * s, ch = cfg.ch * s, gap = cfg.gap * s;
        const barY = 36 * s;

        H.forEach((o) => {
          o.wire.style.left = (-80 * s) + "px";
          o.wire.style.top = (-20 * s) + "px";
          o.wire.style.width = (160 * s) + "px";
          o.wire.style.height = (76 * s) + "px";

          o.garment.style.width = cw.toFixed(1) + "px";
          o.garment.style.height = ch.toFixed(1) + "px";
          o.garment.style.left = (-cw / 2).toFixed(1) + "px";
          o.garment.style.top = (barY - 2 * s).toFixed(1) + "px";

          o.lift.style.transformOrigin = "0 " + barY.toFixed(1) + "px";

          const tagW = Math.max(52, 58 * s), tagH = Math.max(21, 24 * s);
          o.tag.style.width = tagW.toFixed(1) + "px";
          o.tag.style.height = tagH.toFixed(1) + "px";
          o.tag.style.left = (cw / 2 - tagW * 0.58).toFixed(1) + "px";
          o.tag.style.top = (barY + 12 * s).toFixed(1) + "px";
          o.tag.style.transform = "rotate(" + o.tilt + "deg)";
          o.tag.textContent = inrFormat.format(o.price);

          o.shadow.style.width = (cw * 0.92).toFixed(1) + "px";
          o.shadow.style.left = (-cw * 0.46).toFixed(1) + "px";
          o.shadow.style.top = (barY - 2 * s + ch + 22 * s).toFixed(1) + "px";
          o.shadow.style.height = (16 * s).toFixed(1) + "px";

          o.hit.style.left = (-gap * 0.45).toFixed(1) + "px";
          o.hit.style.width = (gap * 0.9).toFixed(1) + "px";
          o.hit.style.top = (-16 * s).toFixed(1) + "px";
          o.hit.style.height = (barY + ch + 34 * s).toFixed(1) + "px";
          o.hit.setAttribute("aria-label", "View " + o.name + " — " + inrFormat.format(o.price));
        });

        cur = clampNum(cur, 0, maxS);
        target = clampNum(target, 0, maxS);
        drawRail(W);
        bounds();
        renderFrame(1, true);
      }

      /* Main loop: only does physics work while rail is visible on screen */
      let lastNow = performance.now();
      function loop(now) {
        const dt = Math.min(3, (now - lastNow) / 16.667) || 1;
        lastNow = now;
        if (railInView && !document.hidden && !document.body.classList.contains("no-scroll")) {
          if (!reduceMotion || dragging) renderFrame(dt, reduceMotion);
        }
        requestAnimationFrame(loop);
      }

      /* Pointer drag (horizontal intent only; vertical touch/wheel stays native) */
      zone.addEventListener("dragstart", (event) => event.preventDefault());

      zone.addEventListener("pointerdown", (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        if (document.body.classList.contains("no-scroll")) return;
        dragging = true;
        dragMoved = false;
        dragStartX = lastX = event.clientX;
        dragStartY = event.clientY;
        dragT = target;
        dragV = 0;
        lastT = performance.now();
      });

      window.addEventListener("pointermove", (event) => {
        if (!dragging) return;
        const dx = event.clientX - dragStartX;
        const dy = event.clientY - dragStartY;
        if (!dragMoved) {
          if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
            dragging = false;
            zone.classList.remove("dragging");
            return;
          }
          if (Math.abs(dx) > 6) {
            dragMoved = true;
            zone.classList.add("dragging");
            setHover(-1);
          }
        }
        if (!dragMoved) return;
        if (event.cancelable && event.pointerType === "mouse") event.preventDefault();
        target = dragT - dx * 1.12;
        const now = performance.now();
        const instV = ((lastX - event.clientX) / Math.max(1, now - lastT)) * 16.67;
        dragV = dragV * 0.5 + instV * 0.5;
        lastX = event.clientX;
        lastT = now;
        if (reduceMotion) renderFrame(1, true);
      }, { passive: false });

      function endDrag() {
        if (!dragging) return;
        dragging = false;
        zone.classList.remove("dragging");
        if (dragMoved) {
          target = clampNum(target + dragV * 18, 0, maxS);
          if (reduceMotion) renderFrame(1, true);
        }
        setTimeout(() => { dragMoved = false; }, 0);
      }

      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", () => {
        dragging = false;
        dragMoved = false;
        zone.classList.remove("dragging");
      });

      /* Trackpad horizontal two-finger swipe inside zone only */
      zone.addEventListener("wheel", (event) => {
        if (document.body.classList.contains("no-scroll")) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 2) {
          event.preventDefault();
          target = clampNum(target + event.deltaX, 0, maxS);
          if (reduceMotion) renderFrame(1, true);
        }
      }, { passive: false });

      /* Hover, focus, labels & click */
      function setHover(i) {
        if (hov === i) return;
        if (hov >= 0 && H[hov]) H[hov].el.classList.remove("hov");
        hov = i;
        if (i >= 0 && H[i]) {
          H[i].el.classList.add("hov");
          if (lName) lName.textContent = H[i].name;
          if (lPrice) lPrice.textContent = inrFormat.format(H[i].price);
          if (footLeft) footLeft.classList.add("on");
        } else if (footLeft) {
          footLeft.classList.remove("on");
        }
      }

      H.forEach((o, i) => {
        if (!o.hit) return;
        o.hit.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "mouse" && !dragging && !document.body.classList.contains("no-scroll")) setHover(i);
        });
        o.hit.addEventListener("pointerleave", (event) => {
          if (event.pointerType === "mouse" && hov === i && document.activeElement !== o.hit) setHover(-1);
        });
        o.hit.addEventListener("focus", () => { o.el.classList.add("is-focus"); setHover(i); });
        o.hit.addEventListener("blur", () => { o.el.classList.remove("is-focus"); if (hov === i) setHover(-1); });
        o.hit.addEventListener("click", (event) => {
          if (dragMoved) { event.preventDefault(); return; }
          openCatalogProduct(o.id, o.hit);
        });
        o.hit.addEventListener("keydown", (event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            stepRail(event.key === "ArrowRight" ? 1 : -1);
          }
        });
      });

      function stepRail(dir) {
        const s = scaleFactor();
        const stepPx = Math.min(zone.clientWidth * 0.25, cfg.gap * s * 1.6);
        target = clampNum(target + dir * stepPx, 0, maxS);
        if (!reduceMotion) H.forEach((o) => { o.av += dir * 0.9; });
        if (reduceMotion) renderFrame(1, true);
      }

      if (prevBtn) prevBtn.addEventListener("click", () => stepRail(-1));
      if (nextBtn) nextBtn.addEventListener("click", () => stepRail(1));

      progressEl.addEventListener("click", (event) => {
        const rect = progressEl.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = clampNum((event.clientX - rect.left) / rect.width, 0, 1);
        target = ratio * maxS;
        if (reduceMotion) renderFrame(1, true);
      });
      progressEl.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End") {
          event.preventDefault();
          if (event.key === "Home") target = 0;
          else if (event.key === "End") target = maxS;
          else target = clampNum(target + (event.key === "ArrowRight" ? 1 : -1) * zone.clientWidth * 0.25, 0, maxS);
          if (reduceMotion) renderFrame(1, true);
        }
      });

      if (window.matchMedia("(hover: none)").matches && hintEl) {
        hintEl.textContent = "Swipe sideways along the rail · tap a piece for details";
      }

      if ("IntersectionObserver" in window) {
        const railObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => { railInView = entry.isIntersecting; });
        }, { rootMargin: "120px 0px 120px 0px" });
        railObserver.observe(zone);
      }

      let resizeTimer = null;
      window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(layout, 80);
      }, { passive: true });

      layout();
      requestAnimationFrame(loop);

      /* Intro drop + pendulum impulse (WAAPI backwards fill: never hides on failure) */
      if (!reduceMotion && typeof Element.prototype.animate === "function") {
        H.forEach((o, i) => {
          if (o.drop) {
            o.drop.animate([
              { transform: "translateY(-38px)", opacity: 0 },
              { transform: "none", opacity: 1 }
            ], { duration: 640, delay: i * 65, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" });
          }
          setTimeout(() => { if (!dragging) o.av += (i % 2 ? 1 : -1) * 1.5; }, i * 65 + 430);
        });
      }
    }
  }

  /* Hero headline word reveal (Verrel blur-up words) */
  const heroTitle = document.getElementById("hero-title");
  if (heroTitle && !reduceMotion && typeof Element.prototype.animate === "function") {
    heroTitle.querySelectorAll(".w").forEach((w, i) => {
      w.animate([
        { filter: "blur(10px)", opacity: 0, transform: "translateY(8px)" },
        { filter: "blur(0)", opacity: 1, transform: "none" }
      ], { duration: 820, delay: 50 + i * 105, easing: "cubic-bezier(.25,.8,.3,1)", fill: "backwards" });
    });
  }

  /* =====================================================================
     2. Sapheira Gahanalaya chapter — normal-flow scroll choreography
     ===================================================================== */
  const ghWorld = document.getElementById("gahanalaya");
  if (ghWorld) {
    /* In-view section choreography */
    const revealSections = Array.from(ghWorld.querySelectorAll(".gh-index, .gh-cards, .gh-craft"));
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealSections.forEach((s) => s.classList.add("in-view"));
    } else {
      const secObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            secObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
      revealSections.forEach((s) => secObserver.observe(s));
    }

    /* Interactive piece list -> vitrine preview */
    const listBtns = Array.from(ghWorld.querySelectorAll(".gh-list-btn"));
    const previewImg = document.getElementById("ghPreviewImg");
    const previewName = document.getElementById("ghPreviewName");
    const previewPrice = document.getElementById("ghPreviewPrice");
    const previewFrame = document.getElementById("ghPreviewFrame");
    const previewOpen = document.getElementById("ghPreviewOpen");
    let activePreview = -1;

    function setPreview(idx) {
      const btn = listBtns[idx];
      if (!btn || !previewImg) return;
      listBtns.forEach((b, j) => {
        const li = b.closest("li");
        if (li) li.classList.toggle("is-current", j === idx);
        b.setAttribute("aria-pressed", String(j === idx));
      });
      if (activePreview === idx) return;
      activePreview = idx;
      previewImg.src = btn.dataset.preview || previewImg.src;
      previewImg.alt = btn.dataset.title || "";
      if (previewFrame) previewFrame.style.backgroundColor = btn.dataset.bg || "#EFEBE4";
      if (previewName) previewName.textContent = btn.dataset.title || "";
      if (previewPrice) previewPrice.textContent = btn.dataset.price || "";
      if (previewOpen) previewOpen.dataset.openProduct = btn.dataset.openProduct || "";
      if (!reduceMotion && typeof previewImg.animate === "function") {
        previewImg.animate([{ opacity: 0.35, transform: "scale(1.03)" }, { opacity: 1, transform: "scale(1)" }], {
          duration: 380, easing: "cubic-bezier(.22,1,.36,1)"
        });
      }
    }

    listBtns.forEach((btn, idx) => {
      btn.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "mouse") setPreview(idx);
      });
      btn.addEventListener("focus", () => setPreview(idx));
    });
    if (listBtns.length) setPreview(0);

    /* Scroll progress for the G2 headline colour fill */
    const ghIndex = ghWorld.querySelector(".gh-index");
    const headlineLines = ghIndex ? Array.from(ghIndex.querySelectorAll(".gh-headline > div")) : [];
    const hexToRgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    const GREY = hexToRgb("#BEB7AB"), INK = hexToRgb("#141210"), ACCENT = hexToRgb("#96702B");
    const mixRgb = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    function updateGhScroll() {
      if (ghIndex && headlineLines.length) {
        const r = ghIndex.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const u = reduceMotion ? 1 : clampNum((vh * 0.88 - r.top) / (vh * 0.6), 0, 1);
        headlineLines.forEach((ln, i) => {
          const t = easeOut(clampNum((u - i * 0.1) / 0.34, 0, 1));
          const targetRgb = ln.dataset.c === "accent" ? ACCENT : INK;
          ln.style.color = mixRgb(GREY, targetRgb, t);
        });
      }
    }

    let ghScrollTicking = false;
    function onGhScroll() {
      if (ghScrollTicking) return;
      ghScrollTicking = true;
      requestAnimationFrame(() => { ghScrollTicking = false; updateGhScroll(); });
    }
    window.addEventListener("scroll", onGhScroll, { passive: true });
    window.addEventListener("resize", onGhScroll, { passive: true });
    updateGhScroll();

    /* Smooth scroll buttons for hero scroll cue */
    ghWorld.querySelectorAll("[data-scroll-to]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dest = document.querySelector(btn.dataset.scrollTo);
        if (dest) dest.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    });
  }
})();

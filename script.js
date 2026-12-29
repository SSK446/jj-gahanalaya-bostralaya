/* JJ Gahanalaya and Bostralaya — interactions */
(function () {
  "use strict";

  const STORAGE_KEY = "jj_gahanalaya_bag_v1";
  const ORDERS_KEY = "jj_gahanalaya_orders_v1";
  const FREE_SHIPPING = 10000;
  const SHIPPING_FEE = 150;
  const WHATSAPP_NUMBER = "919864012345"; // Placeholder: replace with your WhatsApp number (country code, digits only)
  const STORE_NAME = "JJ Gahanalaya and Bostralaya";

  // Razorpay (online payment) — order creation (/api/create-order) and
  // signature verification (/api/verify-payment) run on the site backend.
  // The publishable key id is fetched from /api/config; the secret never
  // reaches the frontend.

  const inr = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const formatPrice = (amount) => inr.format(Number(amount));
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => ({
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
  const shippingNote = $("#shippingNote");
  const checkoutBtn = $("#checkoutBtn");
  const cartWhatsapp = $("#cartWhatsapp");
  const whatsappFloat = $("#whatsappFloat");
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
  const detailSizes = $("#detailSizes");
  const sizeError = $("#sizeError");
  const detailQty = $("#detailQty");
  const detailAdd = $("#detailAdd");
  const detailList = $("#detailList");
  const detailWhatsapp = $("#detailWhatsapp");

  const sizeOverlay = $("#sizeOverlay");
  const sizeModal = $("#sizeModal");
  const sizeGuideOpen = $("#sizeGuideOpen");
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
  const codWhatsappLink = $("#codWhatsappLink");
  const codContinueBtn = $("#codContinueBtn");

  const razorpayCheckoutBtn = $("#razorpayCheckoutBtn");
  const razorpayOverlay = $("#razorpayOverlay");
  const razorpayModal = $("#razorpayModal");
  const razorpayClose = $("#razorpayClose");
  const razorpayFormView = $("#razorpayFormView");
  const razorpaySuccessView = $("#razorpaySuccessView");
  const razorpaySummary = $("#razorpaySummary");
  const razorpayPayBtn = $("#razorpayPayBtn");
  const razorpayBackBtn = $("#razorpayBackBtn");
  const razorpayOrderId = $("#razorpayOrderId");
  const razorpayOrderTotal = $("#razorpayOrderTotal");
  const razorpayWhatsappLink = $("#razorpayWhatsappLink");
  const razorpayContinueBtn = $("#razorpayContinueBtn");
  const razorpayError = $("#razorpayError");

  let bag = loadBag();
  let currentProduct = null;
  let selectedSize = "";
  let detailQtyValue = 1;
  let lastOrder = null;
  let toastTimer;
  let lastFocus = null;
  let razorpayPaid = false;

  /* ---------- Bag & order storage ---------- */
  function loadBag() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item.key === "string" && Number(item.qty) > 0)
        : [];
    } catch {
      return [];
    }
  }

  function saveBag() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bag)); } catch { /* storage unavailable */ }
  }

  function saveOrder(order) {
    try {
      const existing = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      const orders = Array.isArray(existing) ? existing : [];
      orders.unshift(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
    } catch { /* storage unavailable */ }
  }

  function subtotal() {
    return bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function shippingFor(amount) {
    return amount === 0 || amount >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  }

  /* ---------- WhatsApp helpers ---------- */
  function whatsappUrl(message) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  }

  function bagMessage(customer, paymentMethod) {
    const lines = ["*" + STORE_NAME + "*", "", "*Order Details*"];
    bag.forEach((item, index) => {
      lines.push((index + 1) + ". " + item.name + " (Size: " + item.size + ") × " + item.qty + " — " + formatPrice(item.price * item.qty));
    });
    const sub = subtotal();
    const ship = shippingFor(sub);
    lines.push("", "Subtotal: " + formatPrice(sub));
    lines.push("Delivery: " + (ship === 0 ? "Free" : formatPrice(ship)));
    lines.push("*Total: " + formatPrice(sub + ship) + "*");
    lines.push("Payment: " + (paymentMethod || "Cash on Delivery"));
    if (customer) {
      lines.push("", "*Delivery Details*");
      lines.push("Name: " + customer.name);
      lines.push("Phone: " + customer.phone);
      lines.push("Address: " + customer.address + ", " + customer.city + " - " + customer.pincode);
      if (customer.notes) lines.push("Notes: " + customer.notes);
      lines.push("Order ID: " + customer.orderId);
    }
    lines.push("", "Please confirm my order. Thank you!");
    return lines.join("\n");
  }

  function updateWhatsappFloat() {
    let message;
    if (bag.length) {
      const payMethod = (lastOrder && lastOrder.paymentMethod) || "Cash on Delivery";
      message = bagMessage(null, payMethod);
    } else {
      message = "Hello " + STORE_NAME + "! I would like to enquire about your Mekhela Sador and Assamese gahana.";
    }
    const url = whatsappUrl(message);
    whatsappFloat.href = url;
    cartWhatsapp.href = url;
    whatsappFloat.setAttribute("aria-label", bag.length ? "Order bag on WhatsApp" : "Chat with us on WhatsApp");
  }

  /* ---------- Bag rendering ---------- */
  function addToBag(product, size, qty) {
    const key = product.id + "::" + size;
    const existing = bag.find((item) => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      bag.push({
        key,
        id: product.id,
        name: product.name,
        price: Number(product.price),
        image: product.image,
        size,
        qty
      });
    }
    saveBag();
    renderBag();
    showToast(product.name + " (" + size + ") added to your bag");
  }

  function changeQty(key, delta) {
    const item = bag.find((entry) => entry.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) bag = bag.filter((entry) => entry.key !== key);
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
                <button type="button" data-action="dec" data-key="${escapeAttr(item.key)}" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" data-action="inc" data-key="${escapeAttr(item.key)}" aria-label="Increase quantity">+</button>
              </div>
              <button class="cart-item__remove" type="button" data-action="remove" data-key="${escapeAttr(item.key)}">Remove</button>
            </div>
          </div>
        </div>
      `).join("");

      shippingNote.textContent = ship === 0
        ? "Free delivery across India unlocked — thank you!"
        : "Add " + formatPrice(FREE_SHIPPING - sub) + " more for free delivery (otherwise " + formatPrice(SHIPPING_FEE) + ").";
      cartSubtotal.textContent = formatPrice(sub);
      cartFooter.hidden = false;
    }
    updateWhatsappFloat();
  }

  /* ---------- Layer management ---------- */
  function syncBodyScroll() {
    const anyOpen = !cartDrawer.hidden || !productModal.hidden || !sizeModal.hidden ||
      !codModal.hidden || !razorpayModal.hidden || !mobileNav.hidden;
    document.body.classList.toggle("no-scroll", anyOpen);
  }

  function rememberFocus() { lastFocus = document.activeElement; }
  function restoreFocus() {
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    lastFocus = null;
  }

  function showLayer(el, overlay) {
    rememberFocus();
    el.hidden = false;
    if (overlay) overlay.hidden = false;
    requestAnimationFrame(() => {
      el.classList.add("is-open");
      if (overlay) overlay.classList.add("is-open");
    });
    syncBodyScroll();
  }

  function hideLayer(el, overlay) {
    el.classList.remove("is-open");
    if (overlay) overlay.classList.remove("is-open");
    setTimeout(() => {
      if (!el.classList.contains("is-open")) {
        el.hidden = true;
        if (overlay) overlay.hidden = true;
        syncBodyScroll(); // fix: always release page scrolling after close
      }
    }, 400);
    restoreFocus();
  }

  function openCart() {
    closeMobileNav();
    showLayer(cartDrawer, cartOverlay);
    cartToggle.setAttribute("aria-expanded", "true");
    cartClose.focus();
  }

  function closeCart() {
    hideLayer(cartDrawer, cartOverlay);
    cartToggle.setAttribute("aria-expanded", "false");
  }

  function closeMobileNav() {
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    syncBodyScroll();
  }

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => { toast.hidden = true; }, 260);
    }, 2800);
  }

  /* ---------- Product detail ---------- */
  function openDetail(card) {
    closeMobileNav();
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
    detailList.innerHTML = currentProduct.details
      .map((line) => "<li>" + escapeHtml(line) + "</li>").join("");

    const gallery = currentProduct.gallery;
    detailImage.src = gallery[0];
    detailImage.alt = currentProduct.name;
    detailThumbs.innerHTML = gallery.map((src, index) => `
      <button type="button" class="${index === 0 ? "is-active" : ""}" data-src="${escapeAttr(src)}" aria-label="View photo ${index + 1} of ${escapeHtml(currentProduct.name)}">
        <img src="${escapeAttr(src)}" alt="" />
      </button>
    `).join("");
    detailThumbs.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        detailThumbs.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        detailImage.src = btn.dataset.src;
      });
    });

    const freeSize = currentProduct.sizes.length === 1 && /free/i.test(currentProduct.sizes[0]);
    selectedSize = freeSize ? currentProduct.sizes[0] : "";
    sizeError.hidden = true;
    detailSizes.innerHTML = currentProduct.sizes.map((size) => `
      <button type="button" class="size-option ${size === selectedSize ? "is-selected" : ""}"
        data-size="${escapeAttr(size)}" aria-pressed="${size === selectedSize}">${escapeHtml(size)}</button>
    `).join("");
    detailSizes.querySelectorAll(".size-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSize = btn.dataset.size;
        detailSizes.querySelectorAll(".size-option").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-selected", active);
          b.setAttribute("aria-pressed", String(active));
        });
        sizeError.hidden = true;
        updateDetailWhatsapp();
      });
    });

    detailQtyValue = 1;
    detailQty.textContent = "1";
    detailAdd.textContent = "Add to Bag · " + formatPrice(currentProduct.price);
    updateDetailWhatsapp();
    showLayer(productModal, detailOverlay);
    detailClose.focus();
  }

  function updateDetailWhatsapp() {
    if (!currentProduct) return;
    const sizeText = selectedSize ? " (Size: " + selectedSize + ")" : "";
    const msg = "Hello " + STORE_NAME + "! I'd like to know more about *" + currentProduct.name +
      "*" + sizeText + " — " + formatPrice(currentProduct.price) + ". Is Cash on Delivery available?";
    detailWhatsapp.href = whatsappUrl(msg);
  }

  function closeDetail() {
    hideLayer(productModal, detailOverlay);
  }

  function openSizeGuide() {
    showLayer(sizeModal, sizeOverlay);
    sizeGuideClose.focus();
  }

  function closeSizeGuide() {
    hideLayer(sizeModal, sizeOverlay);
  }

  /* ---------- COD checkout ---------- */
  function openCod() {
    if (bag.length === 0) {
      showToast("Your bag is empty — add a piece first.");
      return;
    }
    closeCart();
    closeDetail();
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
    codForm.reset();
    codFormView.hidden = false;
    codSuccessView.hidden = true;
    showLayer(codModal, codOverlay);
    $("#codName").focus();
  }

  function closeCod() {
    hideLayer(codModal, codOverlay);
  }

  function generateOrderId() {
    const d = new Date();
    const date = "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return "JJ-" + date + "-" + rand;
  }

  function handleCodSubmit(event) {
    event.preventDefault();
    const customer = {
      name: $("#codName").value.trim(),
      phone: $("#codPhone").value.trim().replace(/^\+?91[\s-]?/, ""),
      address: $("#codAddress").value.trim(),
      city: $("#codCity").value.trim(),
      pincode: $("#codPincode").value.trim(),
      notes: $("#codNotes").value.trim()
    };

    let error = "";
    if (customer.name.length < 2) error = "Please enter your full name.";
    else if (!/^[6-9]\d{9}$/.test(customer.phone)) error = "Please enter a valid 10-digit Indian mobile number.";
    else if (customer.address.length < 8) error = "Please enter your complete street address.";
    else if (customer.city.length < 2) error = "Please enter your city.";
    else if (!/^\d{6}$/.test(customer.pincode)) error = "Please enter a valid 6-digit PIN code.";

    if (error) {
      codFormError.textContent = error;
      codFormError.hidden = false;
      return;
    }

    const sub = subtotal();
    const ship = shippingFor(sub);
    const order = {
      orderId: generateOrderId(),
      date: new Date().toISOString(),
      items: bag.map((item) => ({
        name: item.name, size: item.size, qty: item.qty, price: item.price
      })),
      subtotal: sub,
      shipping: ship,
      total: sub + ship,
      paymentMethod: "Cash on Delivery",
      customer
    };
    saveOrder(order);
    lastOrder = order;

    codOrderId.textContent = order.orderId;
    codOrderTotal.textContent = formatPrice(order.total);
    codWhatsappLink.href = whatsappUrl(bagMessage(Object.assign({}, customer, { orderId: order.orderId }), order.paymentMethod));

    bag = [];
    saveBag();
    renderBag();

    codFormView.hidden = true;
    codSuccessView.hidden = false;
    showToast("Order placed — Cash on Delivery");
    codContinueBtn.focus();
  }

  /* ---------- Razorpay online payment ---------- */
  function renderRazorpaySummary() {
    const sub = subtotal();
    const ship = shippingFor(sub);
    razorpaySummary.innerHTML = bag.map((item) => `
      <div class="cod-summary__row">
        <span>${escapeHtml(item.name)} <small>(${escapeHtml(item.size)}) × ${item.qty}</small></span>
        <span>${formatPrice(item.price * item.qty)}</span>
      </div>
    `).join("") + `
      <div class="cod-summary__row"><span>Subtotal</span><span>${formatPrice(sub)}</span></div>
      <div class="cod-summary__row"><span>Delivery</span><span>${ship === 0 ? "Free" : formatPrice(ship)}</span></div>
      <div class="cod-summary__row cod-summary__total"><span>Payable online</span><span>${formatPrice(sub + ship)}</span></div>
    `;
    razorpayPayBtn.textContent = "Pay Online · " + formatPrice(sub + ship);
  }

  function renderOrders() {
    const orders = JSON.parse(localStorage.getItem('jj_gahanalaya_orders_v1') || '[]');
    const ordersList = document.getElementById('ordersList');
    const ordersEmpty = document.getElementById('ordersEmpty');

    // Product image mapping - matches product data-image values to product names
    const productImages = {
      'Padmini Cotton × Eri Silk Mising Mekhela Sador': 'images/mising-mekhela.jpg',
      'Toss Muga Cotton Kesa Pat Mekhela Sador': 'images/toss-muga-mekhela.jpg',
      'Nuni Silk & Cotton Toss Mekhela Sador': 'images/toss-collection.jpg',
      'White & Blue AC Cotton Mekhela Sador': 'images/ac-cotton-mekhela.jpg',
      'Lokaparo Gahana Set (Red Green Golden)': 'images/lokaparo-set.jpg',
      'Hilikha Muthi Kharu / Gam Kharu Pair': 'images/muthi-kharu.jpg',
      'Red Meenakari Junbiri Gahana Set': 'images/junbiri-set.jpg'
    };

    if (orders.length === 0) {
      ordersList.hidden = true;
      ordersEmpty.hidden = false;
      return;
    }

    ordersList.hidden = false;
    ordersEmpty.hidden = true;

    ordersList.innerHTML = orders.map((order, index) => {
      const date = new Date(order.date);
      const orderDate = `${date.getDate()} ${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
      const items = order.items.map((item) => `${item.name} (${item.size}) × ${item.qty}`).join(', ');
      const payment = order.paymentMethod || 'Cash on Delivery';
      const image = productImages[order.items[0] ? order.items[0].name : ''] || 'images/heritage.jpg';
      
      return `
        <div class="orders__item">
          <div class="orders__item-image">
            <img src="${image}" alt="${order.items[0] ? order.items[0].name : 'Order Item'}" loading="lazy">
          </div>
          <div class="orders__item-header">
            <span class="orders__item-order">Order #${order.orderId}</span>
            <span class="orders__item-date">${orderDate}</span>
          </div>
          <div class="orders__item-details">
            <p>${order.items.map((item) => `${item.name} (${item.size}) × ${item.qty}`).join(', ')}</p>
            <p class="orders__item-payment">Payment: ${payment}</p>
          </div>
          <span class="orders__item-total">${formatPrice(order.total)}</span>
        </div>
      `;
    }).join("");
  }

  function openRazorpayCheckout() {
    if (bag.length === 0) {
      showToast("Your bag is empty — add a piece first.");
      return;
    }
    razorpayPaid = false;
    hideRazorpayError();
    closeCart();
    closeDetail();
    renderRazorpaySummary();
    razorpayFormView.hidden = false;
    razorpaySuccessView.hidden = true;
    showLayer(razorpayModal, razorpayOverlay);
    razorpayPayBtn.focus();
  }

  function closeRazorpay() {
    hideLayer(razorpayModal, razorpayOverlay);
  }

  function finishRazorpayOrder(order) {
    const message = whatsappUrl(bagMessage(null, order.paymentMethod));
    saveOrder(order);
    lastOrder = order;
    bag = [];
    saveBag();
    renderBag();
    razorpayPaid = true;
    razorpayOrderId.textContent = order.orderId;
    razorpayOrderTotal.textContent = formatPrice(order.total);
    razorpayWhatsappLink.href = message;
    razorpayFormView.hidden = true;
    razorpaySuccessView.hidden = false;
    showToast("Order placed via Razorpay — thank you!");
  }

  function setRazorpayError(message) {
    razorpayError.textContent = message;
    razorpayError.hidden = false;
  }

  function hideRazorpayError() {
    razorpayError.hidden = true;
    razorpayError.textContent = "";
  }

  function readPaymentResponse(response, fallbackMessage) {
    return response.text().then((text) => {
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        if (response.status === 403) {
          throw new Error("Payment API returned 403 Forbidden. Run the site with its Node backend and make sure /api requests reach it.");
        }
        throw new Error("Payment server returned an invalid response (HTTP " + response.status + ").");
      }
      if (!response.ok) {
        throw new Error(data && data.error ? data.error : fallbackMessage);
      }
      return data;
    });
  }

  function handleRazorpayPay() {
    if (!window.Razorpay) {
      setRazorpayError("Razorpay checkout could not load — check your internet connection.");
      return;
    }
    if (bag.length === 0) {
      closeRazorpay();
      return;
    }
    const sub = subtotal();
    const ship = shippingFor(sub);
    const total = sub + ship;
    const orderId = generateOrderId();
    const amount = Math.round(total * 100);
    hideRazorpayError();
    fetch("/api/config")
      .then((res) => readPaymentResponse(res, "Could not load Razorpay configuration."))
      .then((cfg) => {
        if (!cfg || !cfg.razorpayKeyId) throw new Error("Razorpay key id unavailable.");
        return fetch("/api/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: amount, currency: "INR", receipt: orderId })
        }).then((res) => readPaymentResponse(res, "Could not create the payment order."))
          .then((order) => ({ keyId: cfg.razorpayKeyId, order: order }));
      })
      .then(({ keyId, order }) => {
        const rzp = new window.Razorpay({
          key: keyId,
          amount: order.amount,
          currency: order.currency || "INR",
          name: STORE_NAME,
          description: "Order " + orderId,
          order_id: order.order_id,
          theme: { color: "#332C26" },
          handler: function (response) {
            const verifyPayload = {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            };
            fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(verifyPayload)
            }).then((res) => readPaymentResponse(res, "Payment verification failed.")).then((data) => {
              if (!data || data.verified !== true) throw new Error("Payment verification failed.");
              const verifiedOrder = {
                orderId: orderId,
                date: new Date().toISOString(),
                items: bag.map((item) => ({
                  name: item.name, size: item.size, qty: item.qty, price: item.price
                })),
                subtotal: sub,
                shipping: ship,
                total: total,
                paymentMethod: "Online · Razorpay",
                payment: {
                  razorpayPaymentId: response.razorpay_payment_id || "",
                  razorpayOrderId: response.razorpay_order_id || ""
                }
              };
              finishRazorpayOrder(verifiedOrder);
            }).catch((err) => {
              const paymentId = response.razorpay_payment_id || "unavailable";
              const razorpayOrderId = response.razorpay_order_id || order.order_id;
              setRazorpayError(
                "Razorpay returned a payment response, but our server could not verify it. " +
                "Do not pay again until you check the Razorpay dashboard. " +
                "Payment ID: " + paymentId + ". Razorpay Order ID: " + razorpayOrderId +
                ". Details: " + (err.message || "Signature verification failed.")
              );
            });
          },
          modal: {
            ondismiss: function () {
              if (!razorpayPaid) closeRazorpay();
            }
          }
        });
        rzp.on("payment.failed", function () {
          setRazorpayError("Payment failed. Please try again.");
        });
        rzp.open();
      })
      .catch((err) => {
        setRazorpayError(err.message || "Could not start the Razorpay checkout.");
      });
  }

  /* ---------- Product filters ---------- */
  function applyFilter(category) {
    let visible = 0;
    $$(".product").forEach((card) => {
      const tags = (card.dataset.tags || "").split(" ").filter(Boolean);
      const match = category === "all" ||
        card.dataset.category === category ||
        tags.includes(category);
      card.classList.toggle("is-hidden", !match);
      if (match) visible++;
    });
    $("#emptyState").hidden = visible > 0;

    $$(".filter").forEach((btn) => {
      const active = btn.dataset.filter === category;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  /* ---------- Events ---------- */
  $$(".product__add, .product__title-btn, .product__media img").forEach((el) => {
    el.addEventListener("click", () => openDetail(el.closest(".product")));
  });

  $$(".filter").forEach((btn) => {
    btn.addEventListener("click", () => applyFilter(btn.dataset.filter));
  });

  $$("[data-footer-filter]").forEach((link) => {
    link.addEventListener("click", () => applyFilter(link.dataset.footerFilter));
  });

  detailClose.addEventListener("click", closeDetail);
  detailOverlay.addEventListener("click", closeDetail);
  sizeGuideOpen.addEventListener("click", openSizeGuide);
  sizeGuideClose.addEventListener("click", closeSizeGuide);
  sizeOverlay.addEventListener("click", closeSizeGuide);

  $("#detailQtyDec").addEventListener("click", () => {
    detailQtyValue = Math.max(1, detailQtyValue - 1);
    detailQty.textContent = String(detailQtyValue);
  });
  $("#detailQtyInc").addEventListener("click", () => {
    detailQtyValue = Math.min(10, detailQtyValue + 1);
    detailQty.textContent = String(detailQtyValue);
  });

  detailAdd.addEventListener("click", () => {
    if (!currentProduct) return;
    if (!selectedSize) {
      sizeError.hidden = false;
      detailSizes.querySelector(".size-option").focus();
      return;
    }
    addToBag(currentProduct, selectedSize, detailQtyValue);
    closeDetail();
    openCart();
  });

  cartToggle.addEventListener("click", openCart);
  cartClose.addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);

  cartItems.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const { action, key } = btn.dataset;
    if (action === "inc") changeQty(key, 1);
    if (action === "dec") changeQty(key, -1);
    if (action === "remove") removeFromBag(key);
  });

  checkoutBtn.addEventListener("click", openCod);

  razorpayCheckoutBtn.addEventListener("click", openRazorpayCheckout);
  razorpayClose.addEventListener("click", closeRazorpay);
  razorpayOverlay.addEventListener("click", closeRazorpay);
  razorpayPayBtn.addEventListener("click", handleRazorpayPay);
  razorpayBackBtn.addEventListener("click", closeRazorpay);
  razorpayContinueBtn.addEventListener("click", closeRazorpay);

  codClose.addEventListener("click", closeCod);
  codOverlay.addEventListener("click", closeCod);
  codBackBtn.addEventListener("click", () => { closeCod(); openCart(); });
  codContinueBtn.addEventListener("click", closeCod);
  codForm.addEventListener("submit", handleCodSubmit);

  menuToggle.addEventListener("click", () => {
    const willOpen = mobileNav.hidden;
    mobileNav.hidden = !willOpen;
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    syncBodyScroll();
  });

  $$(".mobile-nav a").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!codModal.hidden) closeCod();
    else if (!razorpayModal.hidden) closeRazorpay();
    else if (!sizeModal.hidden) closeSizeGuide();
    else if (!productModal.hidden) closeDetail();
    else if (!cartDrawer.hidden) closeCart();
    else if (!mobileNav.hidden) closeMobileNav();
  });

  window.addEventListener("scroll", () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }, { passive: true });

  /* ---------- Scroll reveal ---------- */
  const revealItems = $$(".reveal");
  let revealObserver = null;
  const reveal = (el) => {
    el.classList.add("is-visible");
    if (revealObserver) revealObserver.unobserve(el);
  };

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) reveal(entry.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -20px 0px" });
    revealItems.forEach((el) => revealObserver.observe(el));

    const checkReveals = () => {
      revealItems.forEach((el) => {
        if (el.classList.contains("is-visible")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) reveal(el);
      });
    };
    window.addEventListener("scroll", checkReveals, { passive: true });
    window.addEventListener("load", checkReveals);
  } else {
    revealItems.forEach(reveal);
  }

  $("#year").textContent = String(new Date().getFullYear());
  document.body.classList.remove("no-scroll");
  syncBodyScroll();
  renderBag();
  renderOrders();
})();

/* JJ Gahanalaya and Bostralaya — interactions */
(function () {
  "use strict";

  const STORAGE_KEY = "jj_gahanalaya_bag_v1";
  const ORDERS_KEY = "jj_gahanalaya_orders_v1";
  const FREE_SHIPPING = 10000;
  const SHIPPING_FEE = 150;
  const WHATSAPP_NUMBER = "919864012345"; // Placeholder: replace with your WhatsApp number (country code, digits only)
  const STORE_NAME = "JJ Gahanalaya and Bostralaya";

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
  const ordersList = $("#ordersList");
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

  let bag = loadBag();
  let currentProduct = null;
  let selectedSize = "";
  let detailQtyValue = 1;
  let lastOrder = null;
  let toastTimer;
  let lastFocus = null;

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
      message = "Hello " + STORE_NAME + "! I would like to enquire about your Mekhela Sador and Assamese gohona.";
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
      !codModal.hidden || !mobileNav.hidden;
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
      items: bag.map((item) => Object.assign({}, item)),
      subtotal: sub,
      shipping: ship,
      total: sub + ship,
      paymentMethod: "Cash on Delivery",
      customer
    };
    saveOrder(order);
    lastOrder = order;
    renderOrders();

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

  function orderItemToBagItem(item) {
    if (!item || typeof item.name !== "string" || typeof item.size !== "string") return null;
    const product = $$(".product").find((card) => card.dataset.name === item.name);
    const id = item.id || (product && product.dataset.id);
    const qty = Number(item.qty);
    const price = Number(item.price);
    if (!id || !Number.isInteger(qty) || qty < 1 || !Number.isFinite(price) || price < 0) return null;

    return {
      key: typeof item.key === "string" ? item.key : id + "::" + item.size,
      id: id,
      name: item.name,
      price: price,
      image: item.image || (product && product.dataset.image) || "",
      size: item.size,
      qty: qty
    };
  }

  function handleBuyAgain(orderId) {
    let order;
    try {
      const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      if (!Array.isArray(orders)) throw new Error("Saved orders are not valid.");
      order = orders.find((savedOrder) => savedOrder.orderId === orderId);
    } catch (error) {
      console.error("Could not load the saved COD order.", error);
      showToast("Could not load this order. Please try again.");
      return;
    }

    if (!order || !Array.isArray(order.items) || order.items.length === 0) {
      showToast("The items from this order are unavailable.");
      return;
    }

    const items = order.items.map(orderItemToBagItem);
    if (items.some((item) => !item)) {
      showToast("Some items from this order are no longer available.");
      return;
    }
    items.forEach((item) => {
      const existing = bag.find((bagItem) => bagItem.key === item.key);
      if (existing) existing.qty += item.qty;
      else bag.push(item);
    });
    saveBag();
    renderBag();
    openCart();
    showToast("Order items added back to your bag.");
  }

  function handleCancelOrder(orderId) {
    let orders;
    try {
      orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      if (!Array.isArray(orders)) throw new Error("Saved orders are not valid.");
    } catch (error) {
      console.error("Could not load saved COD orders.", error);
      showToast("Could not load your order history. Please try again.");
      return;
    }

    const order = orders.find((savedOrder) => savedOrder.orderId === orderId);
    if (!order) {
      showToast("This order was not found in your browser's history.");
      return;
    }
    if (order.status === "cancelled") {
      showToast("This order is already cancelled.");
      return;
    }
    if (!window.confirm(
      "Mark order " + orderId + " as cancelled in this browser? This does not notify the store or update an order shared on WhatsApp."
    )) return;

    try {
      const updatedOrders = orders.map((savedOrder) => savedOrder.orderId === orderId
        ? Object.assign({}, savedOrder, { status: "cancelled", cancelledAt: new Date().toISOString() })
        : savedOrder);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));
    } catch (error) {
      console.error("Could not update the saved COD order status.", error);
      showToast("Could not update this order. Please try again.");
      return;
    }

    renderOrders();
    showToast("Order marked as cancelled.");
  }

  function handleRemoveOrder(orderId) {
    let orders;
    try {
      orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      if (!Array.isArray(orders)) throw new Error("Saved orders are not valid.");
    } catch (error) {
      console.error("Could not load saved COD orders.", error);
      showToast("Could not load your order history. Please try again.");
      return;
    }

    const order = orders.find((savedOrder) => savedOrder.orderId === orderId);
    if (!order || order.status !== "cancelled") {
      showToast("Only cancelled orders can be removed.");
      return;
    }
    if (!window.confirm("Permanently remove cancelled order " + orderId + " from your history?")) return;

    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(
        orders.filter((savedOrder) => savedOrder.orderId !== orderId)
      ));
    } catch (error) {
      console.error("Could not remove the cancelled COD order.", error);
      showToast("Could not remove this order. Please try again.");
      return;
    }

    renderOrders();
    showToast("Cancelled order removed from your history.");
  }

  function renderOrders() {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const ordersEmpty = document.getElementById('ordersEmpty');

    // Product image mapping - matches product data-image values to product names
    const productImages = {
      'Padmini Cotton × Eri Silk Mising Mekhela Sador': 'images/mising-mekhela.jpg',
      'Toss Muga Cotton Kesa Pat Mekhela Sador': 'images/toss-muga-mekhela.jpg',
      'Nuni Silk & Cotton Toss Mekhela Sador': 'images/toss-collection.jpg',
      'White & Blue AC Cotton Mekhela Sador': 'images/ac-cotton-mekhela.jpg',
      'Lokaparo Gohona Set (Red Green Golden)': 'images/lokaparo-set.jpg',
      'Hilikha Muthi Kharu / Gam Kharu Pair': 'images/muthi-kharu.jpg',
      'Red Meenakari Junbiri Gohona Set': 'images/junbiri-set.jpg'
    };

    if (orders.length === 0) {
      ordersList.hidden = true;
      ordersEmpty.hidden = false;
      return;
    }

    ordersList.hidden = false;
    ordersEmpty.hidden = true;

    ordersList.innerHTML = orders.map((order) => {
      const date = new Date(order.date);
      const orderDate = `${date.getDate()} ${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
      const payment = order.paymentMethod || 'Cash on Delivery';
      const isCancelled = order.status === "cancelled";
      const firstItem = order.items[0];
      const product = firstItem && $$(".product").find((card) => card.dataset.name === firstItem.name);
      const image = (firstItem && firstItem.image) ||
        (product && product.dataset.image) ||
        productImages[firstItem ? firstItem.name : ''] ||
        'images/heritage.jpg';
      
      return `
        <div class="orders__item">
          <div class="orders__item-image">
            <img src="${image}" alt="${order.items[0] ? order.items[0].name : 'Order Item'}" loading="lazy">
          </div>
          <div class="orders__item-header">
            <span class="orders__item-order">Order #${order.orderId}</span>
            <span class="orders__item-date">${orderDate}</span>
          </div>
          ${isCancelled ? '<p class="orders__item-status orders__item-status--cancelled" role="status">Cancelled</p>' : ''}
          <div class="orders__item-details">
            <p>${order.items.map((item) => `${item.name} (${item.size}) × ${item.qty}`).join(', ')}</p>
            <p class="orders__item-payment">Payment: ${payment}</p>
          </div>
          <span class="orders__item-total">${formatPrice(order.total)}</span>
          <div class="orders__item-actions">
            <button class="btn btn--outline btn--full" type="button" data-order-action="buy-again" data-order-id="${escapeAttr(order.orderId)}">Buy Again</button>
            ${isCancelled
              ? `<button class="btn btn--text btn--full" type="button" data-order-action="remove" data-order-id="${escapeAttr(order.orderId)}">Remove from history</button>`
              : `<button class="btn btn--text btn--full" type="button" data-order-action="cancel" data-order-id="${escapeAttr(order.orderId)}">Cancel Order</button>`}
          </div>
        </div>
      `;
    }).join("");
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

  ordersList.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-order-action]");
    if (!btn) return;
    if (btn.dataset.orderAction === "buy-again") handleBuyAgain(btn.dataset.orderId);
    if (btn.dataset.orderAction === "cancel") handleCancelOrder(btn.dataset.orderId);
    if (btn.dataset.orderAction === "remove") handleRemoveOrder(btn.dataset.orderId);
  });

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

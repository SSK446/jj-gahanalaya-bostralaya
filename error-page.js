/* JJ Gahanalaya and Bostralaya — progressive enhancement for custom error pages.
 * Works under CSP script-src 'self' (no inline scripts). Every control is also a working
 * plain link so the pages remain usable even if this file cannot load.
 */
(function () {
  "use strict";

  function onClick(selector, handler) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].addEventListener("click", handler);
    }
  }

  // Try Again / Reload: force a real reload (also clears stale error state on 5xx pages).
  onClick("[data-error-reload]", function (event) {
    event.preventDefault();
    window.location.reload();
  });

  // Go Back: only shown when browser history has an earlier page to return to.
  var backLinks = document.querySelectorAll("[data-error-back]");
  if (window.history && window.history.length > 1) {
    for (var b = 0; b < backLinks.length; b++) {
      backLinks[b].hidden = false;
    }
  }
  onClick("[data-error-back]", function (event) {
    if (!window.history || window.history.length <= 1) return; // let href="/" fallback run
    event.preventDefault();
    window.history.back();
  });

  // Show the requested path safely via textContent only (never innerHTML — no XSS risk).
  var pathBoxes = document.querySelectorAll("[data-requested-path]");
  if (pathBoxes.length) {
    var raw = String(window.location.pathname || "") + String(window.location.search || "");
    try {
      raw = decodeURIComponent(raw);
    } catch (e) { /* keep raw percent-encoded text if URI encoding is malformed */ }
    // Strip invisible control characters, collapse whitespace, cap length.
    raw = raw.replace(/[\u0000-\u001F\u007F-\u009F]/g, "").replace(/\s+/g, " ").trim();
    if (raw.length > 96) raw = raw.slice(0, 96) + "\u2026";
    for (var p = 0; p < pathBoxes.length; p++) {
      var target = pathBoxes[p].querySelector("[data-path-text]");
      if (target && raw && raw !== "/404.html") {
        target.textContent = raw;
        pathBoxes[p].hidden = false;
      }
    }
  }

  // Offline indicator: warn shoppers if their own internet connection dropped.
  var offlineBanners = document.querySelectorAll("[data-offline-banner]");
  function syncConnectivity() {
    var offline = typeof navigator.onLine === "boolean" && !navigator.onLine;
    for (var i = 0; i < offlineBanners.length; i++) {
      offlineBanners[i].hidden = !offline;
    }
  }
  syncConnectivity();
  window.addEventListener("online", syncConnectivity);
  window.addEventListener("offline", syncConnectivity);

  // Keep footer year current without inline scripts.
  var year = String(new Date().getFullYear());
  var yearNodes = document.querySelectorAll("[data-current-year]");
  for (var y = 0; y < yearNodes.length; y++) {
    yearNodes[y].textContent = year;
  }
})();

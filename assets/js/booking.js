/* ==========================================================================
   InvuBook "Book Now" bridge
   --------------------------------------------------------------------------
   The InvuBook embed script (book.invubook.com/api/embed.js, data-mode="popup")
   is included on every page just before this file.

   Every element on the site with the attribute  data-book  (header button,
   hero buttons, sidebars, floating button, etc.) opens the InvuBook pop-up:
     1. If the embed exposes a JavaScript API (window.InvuBook.open etc.) it is used.
     2. Otherwise the embed's own "Book now" launcher button is found and clicked.
     3. If InvuBook hasn't loaded (blocked or offline), a fallback pop-up
        with the phone number is shown so the visitor is never stuck.

   The embed's own floating launcher is hidden by default because the site
   already has a floating Book Now button. Set hideLauncher to false to show it.
   ========================================================================== */

window.HLO_BOOKING = {
  hideLauncher: true,
  phone: "(203) 378-9462",
  phoneHref: "tel:+12033789462"
};

(function () {
  "use strict";
  var cfg = window.HLO_BOOKING;
  var launcher = null;

  /* 1. Public API, if the embed provides one */
  function apiOpen(service) {
    var names = ["InvuBook", "Invubook", "invubook", "InvuBookEmbed", "invubookEmbed", "IVB"];
    var methods = ["open", "openPopup", "show", "launch"];
    for (var i = 0; i < names.length; i++) {
      var obj = window[names[i]];
      if (!obj) continue;
      for (var j = 0; j < methods.length; j++) {
        if (typeof obj[methods[j]] === "function") {
          try { obj[methods[j]](service ? { service: service } : undefined); return true; } catch (e) { /* try next */ }
        }
      }
      if (typeof obj === "function") { try { obj("open"); return true; } catch (e) { /* ignore */ } }
    }
    return false;
  }

  /* 2. Find the launcher the embed injected (anything outside the site's own markup) */
  function isSiteNode(el) {
    while (el && el.parentElement && el.parentElement !== document.body) el = el.parentElement;
    return !el || el.hasAttribute("data-hlo") || /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(el.tagName);
  }
  function findLauncher() {
    if (launcher && document.body.contains(launcher)) return launcher;
    var clickables = document.querySelectorAll("button, a, [role=button], [class*='invubook' i], [id*='invubook' i]");
    var fallback = null;
    for (var i = 0; i < clickables.length; i++) {
      var el = clickables[i];
      if (el.hasAttribute("data-book") || isSiteNode(el) || el.tagName === "IFRAME") continue;
      if (/book/i.test(el.textContent || "") || /invubook/i.test((el.id || "") + " " + (el.getAttribute("class") || ""))) { launcher = el; return el; }
      if (!fallback && /^(BUTTON|A)$/.test(el.tagName)) fallback = el;
    }
    if (!fallback) {
      /* launcher rendered inside an open shadow root */
      var kids = document.body.children;
      for (var k = 0; k < kids.length; k++) {
        var sr = kids[k].shadowRoot;
        if (!sr || kids[k].hasAttribute("data-hlo")) continue;
        var b = sr.querySelector("button, a, [role=button]");
        if (b) { launcher = kids[k]; launcher._hloClick = b; return launcher; }
      }
    }
    launcher = fallback;
    return launcher;
  }
  function hideLauncher() {
    if (!cfg.hideLauncher) return;
    var el = findLauncher();
    if (el && !el.classList.contains("hlo-ivb-launcher")) el.classList.add("hlo-ivb-launcher");
  }

  /* 3. Fallback pop-up */
  function fallbackModal() {
    var modal = document.getElementById("bookModal");
    var root = document.body.getAttribute("data-root") || "";
    modal.querySelector(".book-modal-body").innerHTML =
      '<div class="book-fallback"><span class="eyebrow">Appointments</span><h3>Book your visit</h3>' +
      '<p>Online booking is loading or temporarily unavailable. Call us and we will find a time that suits you, or send a request and we will get back to you.</p>' +
      '<div class="btn-group"><a class="btn btn-primary" href="' + cfg.phoneHref + '">Call ' + cfg.phone + '</a>' +
      '<a class="btn btn-outline" href="' + root + 'contact/">Send a request</a></div></div>';
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  window.openInvuBook = function (service) {
    if (document.body.classList.contains("nav-open")) document.body.classList.remove("nav-open");
    if (apiOpen(service)) return;
    var el = findLauncher();
    if (el) { (el._hloClick || el).click(); return; }
    fallbackModal();
  };
  window.closeInvuBook = function () {
    var modal = document.getElementById("bookModal");
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
  };

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-book]");
    if (trigger) { e.preventDefault(); window.openInvuBook(trigger.getAttribute("data-book") || ""); return; }
    if (e.target.closest("[data-book-close]")) window.closeInvuBook();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") window.closeInvuBook(); });

  /* The embed may build its launcher after load; watch for it */
  if ("MutationObserver" in window) {
    var mo = new MutationObserver(hideLauncher);
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
  window.addEventListener("load", hideLauncher);
  hideLauncher();
})();

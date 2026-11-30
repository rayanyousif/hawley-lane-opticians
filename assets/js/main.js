/* Hawley Lane Opticians — site scripts */
(function () {
  "use strict";
  var doc = document, body = doc.body;

  /* Sticky header shadow + floating buttons */
  var header = doc.querySelector(".site-header");
  var floatBook = doc.querySelector(".float-book");
  var toTop = doc.querySelector(".to-top");
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 20);
    if (floatBook) floatBook.classList.toggle("is-visible", y > 500);
    if (toTop) toTop.classList.toggle("is-visible", y > 900);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* Mobile drawer */
  var toggle = doc.querySelector(".nav-toggle");
  function closeNav() { body.classList.remove("nav-open"); if (toggle) toggle.setAttribute("aria-expanded", "false"); }
  if (toggle) toggle.addEventListener("click", function () {
    var open = body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  doc.querySelectorAll("[data-close-nav]").forEach(function (el) { el.addEventListener("click", closeNav); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") closeNav(); });

  /* Hero slider */
  var slider = doc.querySelector(".hero-slider");
  if (slider) {
    var slides = slider.querySelectorAll(".hero-slide");
    var dotsWrap = doc.querySelector(".hero-dots");
    var current = 0, timer = null, DELAY = 6500;
    slides.forEach(function (_, i) {
      var b = doc.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show slide " + (i + 1));
      b.addEventListener("click", function () { go(i, true); });
      dotsWrap.appendChild(b);
    });
    var dots = dotsWrap.querySelectorAll("button");
    function go(i, user) {
      slides[current].classList.remove("is-active");
      dots[current].classList.remove("is-active");
      current = (i + slides.length) % slides.length;
      slides[current].classList.add("is-active");
      void dots[current].offsetWidth;
      dots[current].classList.add("is-active");
      if (user) restart();
    }
    function restart() { clearInterval(timer); timer = setInterval(function () { go(current + 1); }, DELAY); }
    dots[0].classList.add("is-active");
    var prev = doc.querySelector("[data-hero-prev]"), next = doc.querySelector("[data-hero-next]");
    if (prev) prev.addEventListener("click", function () { go(current - 1, true); });
    if (next) next.addEventListener("click", function () { go(current + 1, true); });
    var sx = null;
    slider.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1), true);
      sx = null;
    });
    restart();
  }

  /* Scroll-snap carousels */
  doc.querySelectorAll("[data-carousel]").forEach(function (wrap) {
    var track = wrap.querySelector(".carousel");
    var step = function () { var c = track.firstElementChild; return c ? c.getBoundingClientRect().width + 24 : 300; };
    var p = wrap.querySelector("[data-prev]"), n = wrap.querySelector("[data-next]");
    if (p) p.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (n) n.addEventListener("click", function () {
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 5) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: step(), behavior: "smooth" });
    });
    var auto = setInterval(function () { if (n && !wrap.matches(":hover")) n.click(); }, 5000);
    track.addEventListener("pointerdown", function () { clearInterval(auto); });
  });

  /* Tabs */
  doc.querySelectorAll("[data-tabs]").forEach(function (tabs) {
    var btns = tabs.querySelectorAll(".tab-btn"), panels = tabs.querySelectorAll(".tab-panel");
    btns.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        btns.forEach(function (b) { b.setAttribute("aria-selected", "false"); });
        panels.forEach(function (p) { p.classList.remove("is-active"); });
        btn.setAttribute("aria-selected", "true");
        panels[i].classList.add("is-active");
      });
    });
  });

  /* Accordion */
  doc.querySelectorAll(".acc-item").forEach(function (item) {
    var btn = item.querySelector(".acc-btn"), panel = item.querySelector(".acc-panel");
    btn.addEventListener("click", function () {
      var open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      panel.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
    });
  });

  /* Reveal on scroll */
  var revealEls = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else { revealEls.forEach(function (el) { el.classList.add("is-in"); }); }

  /* Footer year */
  doc.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Contact forms -> mailer.php (AJAX with graceful fallback) */
  doc.querySelectorAll("form[data-ajax]").forEach(function (form) {
    var ts = form.querySelector("input[name=form_ts]");
    if (ts) ts.value = Math.floor(Date.now() / 1000);
    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData) return;
      e.preventDefault();
      var status = form.querySelector(".form-status");
      var btn = form.querySelector("button[type=submit]");
      var label = btn ? btn.innerHTML : "";
      if (btn) { btn.disabled = true; btn.innerHTML = "Sending…"; }
      status.className = "form-status";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { "X-Requested-With": "XMLHttpRequest", "Accept": "application/json" } })
        .then(function (r) { return r.json().catch(function () { return { ok: false, message: "Unexpected server response." }; }); })
        .then(function (res) {
          status.textContent = res.message || (res.ok ? "Thank you. We'll be in touch shortly." : "Something went wrong. Please call us.");
          status.classList.add(res.ok ? "ok" : "err");
          if (res.ok) { form.reset(); if (ts) ts.value = Math.floor(Date.now() / 1000); if (res.redirect) window.location.href = new URL(res.redirect, form.action).href; }
        })
        .catch(function () { status.textContent = "We couldn't send your message. Please call us instead."; status.classList.add("err"); })
        .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = label; } });
    });
  });
})();

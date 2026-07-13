/* Shared site script — index + case-study pages. Zero dependencies.
   Every element lookup is guarded so this file is safe to include on
   pages that don't have the homepage's sections. */
(function () {
  "use strict";

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Theme toggle (works for any #themeToggle / #themeToggleM) ---- */
  function toggleTheme() {
    var html = document.documentElement;
    var next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  }
  ["themeToggle", "themeToggleM"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", toggleTheme);
  });

  /* ---- Mobile menu (homepage only; no-op elsewhere) ---- */
  var menuBtn = document.getElementById("menuBtn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", open);
    });
    document.querySelectorAll("#mobileNav a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("menu-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---- Header shadow + scroll-to-top button ---- */
  var header = document.querySelector(".site-header");
  var scrollBtn = document.getElementById("scrollTop");
  if (header || scrollBtn) {
    var onScroll = function () {
      if (header) header.classList.toggle("scrolled", window.scrollY > 10);
      if (scrollBtn) scrollBtn.classList.toggle("show", window.scrollY > 420);
    };
    document.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---- Scroll reveal ---- */
  var revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if (reduced || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      }, { threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---- KPI counters ---- */
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduced || !("IntersectionObserver" in window)) { el.textContent = target; return; }
    var seen = false;
    var o = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !seen) {
          seen = true;
          var start = null;
          (function step(ts) {
            if (!start) start = ts;
            var p = Math.min((ts - start) / 1100, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
          })(performance.now());
        }
      });
    }, { threshold: 0.6 });
    o.observe(el);
  });

  /* ---- Project filters + live counts (homepage only) ---- */
  var filters = document.getElementById("filters");
  if (filters) {
    var items = document.querySelectorAll(".project-item");
    filters.querySelectorAll("button").forEach(function (btn) {
      var f = btn.getAttribute("data-filter");
      var n = f === "all"
        ? items.length
        : document.querySelectorAll('.project-item[data-cat="' + f + '"]').length;
      var c = btn.querySelector(".count");
      if (c) c.textContent = n;
    });
    filters.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var active = filters.querySelector(".active");
      if (active) active.classList.remove("active");
      btn.classList.add("active");
      var f = btn.getAttribute("data-filter");
      items.forEach(function (it) {
        it.classList.toggle("hide", !(f === "all" || it.getAttribute("data-cat") === f));
      });
    });
  }

  /* ---- Subtle 3D tilt on portfolio cards + panel (hover pointers only) ---- */
  if (!reduced && matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".grid .card, .panel").forEach(function (el) {
      var max = el.classList.contains("panel") ? 6 : 5;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var rx = (((e.clientY - r.top) / r.height) - 0.5) * -2 * max;
        var ry = (((e.clientX - r.left) / r.width) - 0.5) * 2 * max;
        el.style.transform =
          "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateY(-4px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---- Image modal for certificate previews (any .preview-link) ---- */
  var modal = document.getElementById("imageModal");
  if (modal) {
    var modalImg = document.getElementById("modalImg");
    var modalCaption = document.getElementById("modalCaption");
    document.querySelectorAll(".preview-link").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        if (modalImg) modalImg.src = link.getAttribute("href");
        if (modalCaption) modalCaption.textContent = link.getAttribute("title") || "";
        modal.classList.add("open");
      });
    });
    var closeModal = function () { modal.classList.remove("open"); };
    var closeBtn = modal.querySelector(".close");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  }

  /* ---- Contact form -> prefilled email (no backend) ---- */
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      location.href = "mailto:miraj.ahmed.works@gmail.com" +
        "?subject=" + encodeURIComponent(f.subject.value) +
        "&body=" + encodeURIComponent(f.message.value + "\n\n" + f.name.value + " (" + f.email.value + ")");
    });
  }

  /* ---- kidPeek: pops up behind hovered project/cert cards ---- */
  var kidPeek = document.getElementById("kidPeek");
  if (kidPeek && matchMedia("(hover: hover)").matches && !reduced) {
    var kidSay = document.getElementById("kidPeekSay");
    var activeCard = null;
    function placePeek(card) {
      var r = card.getBoundingClientRect();
      var w = kidPeek.offsetWidth || 70;
      var h = kidPeek.offsetHeight || 96;
      var left = r.left + r.width * 0.16;
      var top = r.top - h + 18;
      if (top < 6) top = 6;
      left = Math.max(6, Math.min(left, window.innerWidth - w - 6));
      kidPeek.style.left = left + "px";
      kidPeek.style.top = top + "px";
    }
    function showPeek(card) {
      activeCard = card;
      if (kidSay) kidSay.textContent = card.closest("#certs") ? "press to make it big!" : "press to open!";
      placePeek(card);
      requestAnimationFrame(function () { kidPeek.classList.add("show"); });
    }
    function hidePeek() { activeCard = null; kidPeek.classList.remove("show"); }
    document.querySelectorAll("#certs .card, #work .card").forEach(function (card) {
      card.addEventListener("pointerenter", function () { showPeek(card); });
      card.addEventListener("pointerleave", hidePeek);
    });
    var reposition = function () { if (activeCard) placePeek(activeCard); };
    window.addEventListener("scroll", reposition, { passive: true });
    window.addEventListener("resize", reposition);
  }

})();
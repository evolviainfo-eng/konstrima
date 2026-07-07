/* ============================================================
   KONSTRIMA — motion & interaction
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mqMobile = window.matchMedia("(max-width: 820px)");

  /* ---------- year ---------- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Lenis smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({
      duration: 1.1,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      syncTouch: false
    });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* ---------- smooth in-page anchors ---------- */
  var NAV_OFFSET = 74;
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(el, { offset: -NAV_OFFSET });
      else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ---------- nav scrolled state ---------- */
  var nav = document.getElementById("nav");
  function onScroll() {
    if (window.scrollY > 24) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  var burger = document.getElementById("burger");
  var navMobile = document.getElementById("navMobile");
  function closeMenu() {
    if (!navMobile) return;
    navMobile.classList.remove("open");
    navMobile.hidden = true;
    burger.setAttribute("aria-expanded", "false");
  }
  if (burger) {
    burger.addEventListener("click", function () {
      var open = burger.getAttribute("aria-expanded") === "true";
      if (open) { closeMenu(); }
      else {
        navMobile.hidden = false;
        navMobile.classList.add("open");
        burger.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          var sibs = Array.prototype.slice.call(el.parentElement.children).filter(function (c) {
            return c.hasAttribute("data-reveal");
          });
          var i = Math.max(0, sibs.indexOf(el));
          el.style.transitionDelay = Math.min(i * 70, 350) + "ms";
          el.classList.add("is-in");
          io.unobserve(el);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    // safety: force reveal anything still hidden after load
    window.addEventListener("load", function () {
      setTimeout(function () {
        reveals.forEach(function (el) {
          if (!el.classList.contains("is-in")) {
            var r = el.getBoundingClientRect();
            if (r.top < window.innerHeight) el.classList.add("is-in");
          }
        });
      }, 1200);
    });
  }

  /* ---------- ENERGY FLOW signature (scrub) ---------- */
  var flowTrack = document.querySelector(".flow-track");
  var flowDiagram = document.getElementById("flowDiagram");
  var nodes = Array.prototype.slice.call(document.querySelectorAll(".flow-node"));

  function setFlow(p) {
    if (!flowDiagram) return;
    flowDiagram.style.setProperty("--p", p.toFixed(4));
    flowDiagram.style.setProperty("--spark", p > 0.01 && p < 0.99 ? 1 : 0);
    // activate nodes progressively
    for (var i = 0; i < nodes.length; i++) {
      var threshold = i / (nodes.length - 1);
      // give the first node an early trigger
      var trig = i === 0 ? 0.02 : threshold * 0.9;
      if (p >= trig) nodes[i].classList.add("is-live");
      else nodes[i].classList.remove("is-live");
    }
  }

  if (flowTrack && window.gsap && window.ScrollTrigger && !reduce && !mqMobile.matches) {
    // desktop: pin-length scrub via sticky stage
    flowTrack.style.minHeight = "260vh";
    ScrollTrigger.create({
      trigger: flowTrack,
      start: "top top",
      end: "bottom bottom",
      onUpdate: function (self) { setFlow(self.progress); },
      onRefresh: function (self) { setFlow(self.progress); }
    });
  } else if (flowTrack && window.gsap && window.ScrollTrigger && !reduce) {
    // mobile: draw the vertical line as the section scrolls through
    ScrollTrigger.create({
      trigger: flowDiagram,
      start: "top 78%",
      end: "bottom 60%",
      scrub: true,
      onUpdate: function (self) { setFlow(self.progress); }
    });
  } else {
    // reduced motion / no gsap: everything on
    setFlow(1);
  }

  // re-evaluate flow layout on breakpoint change
  mqMobile.addEventListener("change", function () {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  /* ---------- projects: show more ---------- */
  var projMore = document.getElementById("projMore");
  var projGrid = document.getElementById("projGrid");
  if (projMore && projGrid) {
    projMore.addEventListener("click", function () {
      projGrid.classList.add("show-all");
      projMore.hidden = true;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }

  /* ---------- FAQ: smooth open (single) ---------- */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll(".faq-item"));
  faqItems.forEach(function (item) {
    var body = item.querySelector(".faq-body");
    var summary = item.querySelector("summary");
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      var isOpen = item.hasAttribute("open");
      // close others
      faqItems.forEach(function (o) {
        if (o !== item && o.hasAttribute("open")) {
          animateFaq(o, o.querySelector(".faq-body"), false);
        }
      });
      animateFaq(item, body, !isOpen);
    });
  });
  function animateFaq(item, body, open) {
    if (open) {
      item.setAttribute("open", "");
      if (reduce) return;
      var h = body.scrollHeight;
      body.style.height = "0px";
      requestAnimationFrame(function () {
        body.style.transition = "height .4s cubic-bezier(.16,1,.3,1)";
        body.style.height = h + "px";
      });
      var clearOpen = function () {
        // rest state → CSS height:auto (keeps content visible even if a frame is missed)
        body.style.height = ""; body.style.transition = "";
      };
      body.addEventListener("transitionend", function te() {
        clearOpen(); body.removeEventListener("transitionend", te);
      });
      setTimeout(clearOpen, 480); // safety: never leave it stuck at 0
    } else {
      if (reduce) { item.removeAttribute("open"); return; }
      var hh = body.scrollHeight;
      body.style.height = hh + "px";
      body.style.transition = "height .32s cubic-bezier(.16,1,.3,1)";
      requestAnimationFrame(function () { body.style.height = "0px"; });
      var closeDone = function () {
        item.removeAttribute("open");
        body.style.height = ""; body.style.transition = "";
      };
      body.addEventListener("transitionend", function te() {
        closeDone(); body.removeEventListener("transitionend", te);
      });
      setTimeout(closeDone, 420); // safety fallback
    }
  }

  /* ---------- sticky mobile call bar ---------- */
  var callbar = document.getElementById("callbar");
  var hero = document.getElementById("hero");
  var contact = document.getElementById("kontaktai");
  if (callbar && hero) {
    var cbObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // show once hero is gone, hide over contact/footer
        if (en.target === hero) {
          if (!en.isIntersecting) callbar.classList.add("show");
          else callbar.classList.remove("show");
        }
        if (en.target === contact && en.isIntersecting) {
          callbar.classList.remove("show");
        }
      });
    }, { threshold: 0.02 });
    cbObserver.observe(hero);
    if (contact) cbObserver.observe(contact);
  }

  /* ---------- contact form ---------- */
  var form = document.getElementById("leadForm");
  if (form) {
    var doneBox = document.getElementById("formDone");
    var doneMsg = document.getElementById("formDoneMsg");
    var submitBtn = document.getElementById("leadSubmit");

    function markInvalid(input, bad) {
      input.closest(".field").classList.toggle("invalid", bad);
    }
    form.querySelectorAll("input,textarea").forEach(function (inp) {
      inp.addEventListener("blur", function () {
        if (inp.required) markInvalid(inp, !inp.value.trim());
      });
      inp.addEventListener("input", function () {
        if (inp.closest(".field").classList.contains("invalid")) markInvalid(inp, !inp.value.trim());
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.name.value.trim();
      var phone = form.phone.value.trim();
      var msg = form.message.value.trim();
      var bad = false;
      if (!name) { markInvalid(form.name, true); bad = true; }
      if (!phone) { markInvalid(form.phone, true); bad = true; }
      if (bad) {
        var firstBad = form.querySelector(".field.invalid input");
        if (firstBad) firstBad.focus();
        return;
      }

      var endpoint = form.getAttribute("data-endpoint");
      submitBtn.disabled = true;
      submitBtn.textContent = "Siunčiama…";

      function showDone(text) {
        form.querySelectorAll(".field, .form-fine, #leadSubmit").forEach(function (el) {
          el.style.display = "none";
        });
        doneMsg.textContent = text;
        doneBox.hidden = false;
      }

      if (endpoint) {
        fetch(endpoint, {
          method: "POST",
          headers: { "Accept": "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ name: name, phone: phone, message: msg })
        }).then(function (r) {
          if (r.ok) showDone("Susisieksime per 1 darbo dieną.");
          else fallbackMail();
        }).catch(fallbackMail);
      } else {
        fallbackMail();
      }

      function fallbackMail() {
        var subject = encodeURIComponent("Užklausa iš svetainės — " + name);
        var body = encodeURIComponent(
          "Vardas: " + name + "\nTelefonas: " + phone + "\n\nŽinutė:\n" + (msg || "—")
        );
        window.location.href = "mailto:mbkonstrima@inbox.lt?subject=" + subject + "&body=" + body;
        showDone("Atsidarė jūsų el. pašto programa — išsiųskite paruoštą laišką, ir mes atsakysime.");
      }
    });
  }

  /* ---------- refresh ScrollTrigger after images/fonts load ---------- */
  window.addEventListener("load", function () {
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }
})();

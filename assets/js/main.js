/* RVI Group — site behaviour */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sticky header shadow + back-to-top ---------- */
  var header = document.querySelector(".site-top");
  var toTop = document.querySelector(".to-top");
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 10);
    if (toTop) toTop.classList.toggle("is-visible", y > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    });
    // On small screens, the first tap on a parent item opens its submenu.
    nav.querySelectorAll(".nav__item.has-dropdown > .nav__link").forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (window.innerWidth > 960) return;
        var item = link.parentElement;
        if (!item.classList.contains("is-open")) {
          e.preventDefault();
          item.classList.add("is-open");
        }
      });
    });
  }

  /* ---------- Hero slider ---------- */
  var hero = document.querySelector(".hero");
  if (hero && hero.querySelectorAll(".slide").length > 1 && hero.querySelector("[data-prev]")) {
    var slides = hero.querySelectorAll(".slide");
    var dots = hero.querySelectorAll(".hero__dot");
    var capTitle = hero.querySelector("[data-caption-title]");
    var capSub = hero.querySelector("[data-caption-sub]");
    var current = 0;
    var timer = null;

    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        s.classList.toggle("is-active", n === current);
        s.setAttribute("aria-hidden", String(n !== current));
      });
      dots.forEach(function (d, n) {
        d.classList.toggle("is-active", n === current);
        d.setAttribute("aria-current", n === current ? "true" : "false");
      });
      var s = slides[current];
      hero.classList.toggle("on-light", s.hasAttribute("data-light"));
      if (capTitle) capTitle.textContent = s.getAttribute("data-cap-title") || "";
      if (capSub) capSub.textContent = s.getAttribute("data-cap-sub") || "";
    }
    function play() {
      if (reduceMotion) return;
      stop();
      timer = setInterval(function () { show(current + 1); }, 6500);
    }
    function stop() { if (timer) clearInterval(timer); timer = null; }

    hero.querySelector("[data-prev]").addEventListener("click", function () { show(current - 1); play(); });
    hero.querySelector("[data-next]").addEventListener("click", function () { show(current + 1); play(); });
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); play(); }); });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", play);
    hero.addEventListener("focusin", stop);

    // Swipe support
    var startX = null;
    hero.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); play(); }
      startX = null;
    });

    show(0);
    play();
  }

  /* ---------- Counters ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduceMotion || target === 0) { el.textContent = target; return; }
    var dur = 1800, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Reveal on scroll + counters trigger ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  var counterEls = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        if (en.target.hasAttribute("data-count")) countUp(en.target);
        else en.target.classList.add("is-visible");
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
    counterEls.forEach(function (el) { el.textContent = "0"; io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Enquiry form: opens the visitor's mail app ---------- */
  var form = document.querySelector("[data-enquiry]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var f = new FormData(form);
      var subject = "Website enquiry: " + (f.get("service") || "General") + " (" + f.get("name") + ")";
      var body =
        "Name: " + f.get("name") + "\n" +
        "Phone: " + (f.get("phone") || "-") + "\n" +
        "Email: " + f.get("email") + "\n" +
        "Interested in: " + (f.get("service") || "-") + "\n\n" +
        f.get("message");
      window.location.href = "mailto:info@rviindia.com?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- Careers form (opens the visitor's email app) ---------- */
  var career = document.querySelector("[data-career]");
  if (career) {
    career.addEventListener("submit", function (e) {
      e.preventDefault();
      var cv = career.querySelector('[name="resume"]');
      cv.setCustomValidity("");
      if (cv.files[0] && cv.files[0].size > 5 * 1024 * 1024) cv.setCustomValidity("Please choose a file under 5 MB.");
      if (!career.reportValidity()) return;
      var f = new FormData(career);
      var body =
        "Name: " + f.get("name") + "\n" +
        "Phone: " + f.get("phone") + "\n" +
        "Email: " + f.get("email") + "\n" +
        "Area of interest: " + f.get("area") + "\n" +
        "Resume: " + cv.files[0].name + " (please find attached)\n\n" +
        f.get("message");
      window.location.href = "mailto:info@rviindia.com?subject=" +
        encodeURIComponent("Job application: " + f.get("area") + " (" + f.get("name") + ")") +
        "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- Testimonials: dots and auto-play once there are two or more ---------- */
  var testi = document.querySelector("[data-testimonials]");
  var quotes = testi ? testi.querySelectorAll(".testi__item") : [];
  if (quotes.length > 1) {
    var dotBox = document.createElement("div");
    var current = 0, paused = false;
    dotBox.className = "testi__dots";
    var showQuote = function (n) {
      current = n;
      quotes.forEach(function (el, k) { el.classList.toggle("is-active", k === n); });
      Array.prototype.forEach.call(dotBox.children, function (d, k) {
        d.classList.toggle("is-active", k === n);
        d.setAttribute("aria-current", String(k === n));
      });
    };
    quotes.forEach(function (el, k) {
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Testimonial " + (k + 1));
      d.addEventListener("click", function () { showQuote(k); });
      dotBox.appendChild(d);
    });
    testi.appendChild(dotBox);
    showQuote(0);
    ["mouseenter", "focusin"].forEach(function (e) { testi.addEventListener(e, function () { paused = true; }); });
    ["mouseleave", "focusout"].forEach(function (e) { testi.addEventListener(e, function () { paused = false; }); });
    if (!reduceMotion) setInterval(function () { if (!paused) showQuote((current + 1) % quotes.length); }, 8000);
  }

  /* ---------- Sector rows: "details will be updated soon" ---------- */
  var dlg = document.getElementById("sector-dialog");
  if (dlg) {
    var dlgTitle = dlg.querySelector("[data-soon-title]");
    document.querySelectorAll("[data-sector]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        dlgTitle.textContent = btn.getAttribute("data-sector");
        if (typeof dlg.showModal === "function") dlg.showModal();
        else alert(btn.getAttribute("data-sector") + ": details will be updated soon.");
      });
    });
    // Close when clicking the backdrop
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Login / Sign Up ----------
     Accounts are kept in this browser's localStorage (no server yet).
     Passwords are stored only as salted SHA-256 hashes. */
  var authBox = document.querySelector("[data-auth]");
  if (authBox) {
    var USERS_KEY = "rvi_users", SESSION_KEY = "rvi_session";
    var readUsers = function () {
      try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; } catch (err) { return {}; }
    };
    var saveUsers = function (u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); };
    var currentUser = function () {
      var email = localStorage.getItem(SESSION_KEY);
      var u = email && readUsers()[email];
      return u ? { email: email, name: u.name } : null;
    };
    var toHex = function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    };
    var hashPassword = function (password, salt) {
      if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("no-crypto"));
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + password)).then(toHex);
    };
    var newSalt = function () {
      var a = new Uint8Array(16);
      crypto.getRandomValues(a);
      return toHex(a);
    };
    var esc = function (s) {
      return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
    };
    var authBoxHTML = authBox.innerHTML;

    var renderNav = function () {
      var user = currentUser();
      if (!user) { authBox.innerHTML = authBoxHTML; return; }
      authBox.innerHTML = '<span class="nav__user">Hi, <span>' + esc(user.name.split(" ")[0]) + '</span></span>' +
        '<button type="button" class="nav__logout" data-auth-logout>Log out</button>';
    };

    var dialog = document.createElement("dialog");
    dialog.className = "auth-dialog";
    dialog.setAttribute("aria-label", "Login or sign up");
    dialog.innerHTML =
      '<div class="auth-dialog__inner">' +
        '<button type="button" class="auth-dialog__close" aria-label="Close" data-auth-close>&times;</button>' +
        '<div class="auth-tabs" role="tablist">' +
          '<button type="button" role="tab" data-auth-tab="login">Login</button>' +
          '<button type="button" role="tab" data-auth-tab="signup">Sign Up</button>' +
        '</div>' +
        '<form class="auth-form" data-auth-form="login" novalidate>' +
          '<h2>Welcome back</h2><p>Log in to your RVI Group account.</p>' +
          '<label for="login-email">Email</label><input id="login-email" name="email" type="email" autocomplete="email" required>' +
          '<label for="login-password">Password</label><input id="login-password" name="password" type="password" autocomplete="current-password" required>' +
          '<p class="auth-msg" role="alert"></p>' +
          '<button class="btn" type="submit">Login</button>' +
          '<p class="auth-switch">New here? <button type="button" data-auth-tab="signup">Create an account</button></p>' +
        '</form>' +
        '<form class="auth-form" data-auth-form="signup" novalidate>' +
          '<h2>Create an account</h2><p>Sign up to stay connected with RVI Group.</p>' +
          '<label for="signup-name">Full name</label><input id="signup-name" name="name" type="text" autocomplete="name" required>' +
          '<label for="signup-email">Email</label><input id="signup-email" name="email" type="email" autocomplete="email" required>' +
          '<label for="signup-phone">Phone number</label><input id="signup-phone" name="phone" type="tel" placeholder="+91 98765 43210" autocomplete="tel" inputmode="tel" required>' +
          '<label for="signup-location">Location</label><input id="signup-location" name="location" type="text" placeholder="City, State" autocomplete="address-level2" required>' +
          '<label for="signup-password">Password</label><input id="signup-password" name="password" type="password" autocomplete="new-password" minlength="8" required>' +
          '<label for="signup-confirm">Confirm password</label><input id="signup-confirm" name="confirm" type="password" autocomplete="new-password" required>' +
          '<p class="auth-msg" role="alert"></p>' +
          '<button class="btn" type="submit">Sign Up</button>' +
          '<p class="auth-switch">Already have an account? <button type="button" data-auth-tab="login">Log in</button></p>' +
        '</form>' +
      '</div>';
    document.body.appendChild(dialog);

    var forms = {
      login: dialog.querySelector('[data-auth-form="login"]'),
      signup: dialog.querySelector('[data-auth-form="signup"]')
    };
    var setMsg = function (form, text, ok) {
      var m = form.querySelector(".auth-msg");
      m.textContent = text || "";
      m.classList.toggle("is-ok", !!ok);
    };
    var showTab = function (tab) {
      Object.keys(forms).forEach(function (k) {
        forms[k].hidden = k !== tab;
        setMsg(forms[k], "");
      });
      dialog.querySelectorAll(".auth-tabs [data-auth-tab]").forEach(function (b) {
        b.setAttribute("aria-selected", String(b.getAttribute("data-auth-tab") === tab));
      });
      var first = forms[tab].querySelector("input");
      if (first && dialog.open) first.focus();
    };
    var openAuth = function (tab) {
      // Close the mobile menu if it is open
      if (nav && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      showTab(tab === "signup" ? "signup" : "login");
    };
    var closeAuth = function () {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      if (/^#(login|signup)$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    };

    document.addEventListener("click", function (e) {
      var opener = e.target.closest("[data-auth-open]");
      if (opener) { e.preventDefault(); openAuth(opener.getAttribute("data-auth-open")); return; }
      if (e.target.closest("[data-auth-logout]")) {
        localStorage.removeItem(SESSION_KEY);
        renderNav();
      }
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target.closest("[data-auth-close]")) { closeAuth(); return; }
      var tab = e.target.closest("[data-auth-tab]");
      if (tab) showTab(tab.getAttribute("data-auth-tab"));
    });

    var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };

    forms.signup.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = new FormData(forms.signup);
      var name = String(f.get("name") || "").trim();
      var email = String(f.get("email") || "").trim().toLowerCase();
      var phone = String(f.get("phone") || "").trim();
      var place = String(f.get("location") || "").trim();
      var pw = String(f.get("password") || ""), confirm = String(f.get("confirm") || "");
      if (!name) return setMsg(forms.signup, "Please enter your name.");
      if (!emailOk(email)) return setMsg(forms.signup, "Please enter a valid email address.");
      var digits = phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13 || /[^\d\s+()-]/.test(phone)) return setMsg(forms.signup, "Please enter a valid phone number.");
      if (!place) return setMsg(forms.signup, "Please enter your location.");
      if (pw.length < 8) return setMsg(forms.signup, "Password must be at least 8 characters.");
      if (pw !== confirm) return setMsg(forms.signup, "Passwords do not match.");
      var users = readUsers();
      if (users[email]) return setMsg(forms.signup, "An account with this email already exists. Please log in.");
      var salt = newSalt();
      hashPassword(pw, salt).then(function (hash) {
        users[email] = { name: name, phone: phone, location: place, salt: salt, hash: hash, created: new Date().toISOString() };
        saveUsers(users);
        localStorage.setItem(SESSION_KEY, email);
        forms.signup.reset();
        renderNav();
        setMsg(forms.signup, "Account created. You are now logged in.", true);
        setTimeout(closeAuth, 900);
      }).catch(function () {
        setMsg(forms.signup, "Sign up is not available in this browser. Please open the site over http://localhost or https.");
      });
    });

    forms.login.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = new FormData(forms.login);
      var email = String(f.get("email") || "").trim().toLowerCase();
      var pw = String(f.get("password") || "");
      if (!emailOk(email) || !pw) return setMsg(forms.login, "Please enter your email and password.");
      var u = readUsers()[email];
      var check = u ? hashPassword(pw, u.salt) : Promise.resolve(null);
      check.then(function (hash) {
        if (!u || hash !== u.hash) return setMsg(forms.login, "Incorrect email or password.");
        localStorage.setItem(SESSION_KEY, email);
        forms.login.reset();
        renderNav();
        setMsg(forms.login, "Welcome back, " + u.name.split(" ")[0] + "!", true);
        setTimeout(closeAuth, 700);
      }).catch(function () {
        setMsg(forms.login, "Login is not available in this browser. Please open the site over http://localhost or https.");
      });
    });

    // Keep tabs in sync when logging in/out in another tab
    window.addEventListener("storage", function (e) { if (e.key === SESSION_KEY || e.key === USERS_KEY) renderNav(); });

    renderNav();
    if (location.hash === "#login" || location.hash === "#signup") openAuth(location.hash.slice(1));
  }

  /* ---------- Floating LinkedIn button (left edge, middle of screen) ---------- */
  if (!document.querySelector(".li-float")) {
    var li = document.createElement("a");
    li.className = "li-float";
    li.href = "https://www.linkedin.com/company/rvigroupindia/";
    li.target = "_blank";
    li.rel = "noopener";
    li.title = "Follow us on LinkedIn";
    li.setAttribute("aria-label", "RVI Group on LinkedIn");
    li.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 9h3.700v11.500H4zM5.850 3.300a2.100 2.100 0 110 4.200 2.100 2.100 0 010-4.200zM10 9h3.500v1.600c.5-.9 1.700-1.900 3.500-1.900 3.700 0 4.400 2.400 4.400 5.600v6.200h-3.700V15c0-1.300 0-3-1.800-3s-2.100 1.400-2.100 2.900v5.600H10z"/></svg>';
    document.body.appendChild(li);
  }


  /* ---------- Client logo slideshow ---------- */
  var show = document.querySelector("[data-logo-show]");
  if (show) {
    var slides = show.querySelectorAll(".logos--show li"), dotsBox = show.querySelector(".logo-show__dots"), cur = 0, timer;
    var dots = Array.prototype.map.call(slides, function (s, i) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", "Show " + s.querySelector("img").alt);
      b.addEventListener("click", function () { go(i); restart(); });
      dotsBox.appendChild(b); return b;
    });
    function go(i) {
      slides[cur].classList.remove("is-on"); dots[cur].classList.remove("is-on");
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add("is-on"); dots[cur].classList.add("is-on");
    }
    function restart() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 2800); }
    go(0); restart();
    show.addEventListener("mouseenter", function () { clearInterval(timer); });
    show.addEventListener("mouseleave", restart);
  }

  /* ---------- Year in footer ---------- */
  var yr = document.querySelector("[data-year]");
  if (yr) yr.textContent = new Date().getFullYear();
})();

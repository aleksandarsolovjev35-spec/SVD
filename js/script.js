(function () {
  "use strict";

  /* ---------- Smooth page transitions, without a loading screen ---------- */
  var pageTransitionTimer = null;
  var pageTransitioning = false;
  var nativePageTransitions = typeof document.startViewTransition === "function" &&
    window.CSS && window.CSS.supports && window.CSS.supports("view-transition-name", "none");

  /* Cross-document View Transitions preserve normal link history and need no
     JavaScript navigation. Older browsers use the small fade fallback below. */
  if (nativePageTransitions) document.documentElement.classList.add("native-page-transitions");

  function isInternalPageLink(link) {
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return false;
    var url;
    try { url = new URL(link.href, window.location.href); } catch (err) { return false; }
    return url.origin === window.location.origin && /\.html$/.test(url.pathname);
  }

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest ? event.target.closest("a[href]") : null;
    if (!isInternalPageLink(link)) return;
    if (nativePageTransitions || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    event.preventDefault();
    if (pageTransitioning) return;
    pageTransitioning = true;
    document.body.classList.add("is-page-leaving");
    pageTransitionTimer = setTimeout(function () {
      /* assign() deliberately creates a normal history entry. */
      window.location.assign(link.href);
    }, 180);
  });

  window.addEventListener("pagehide", function () {
    if (!nativePageTransitions) document.body.classList.add("is-page-leaving");
  });

  window.addEventListener("pageshow", function () {
    pageTransitioning = false;
    clearTimeout(pageTransitionTimer);
    document.body.classList.remove("is-page-leaving");
  });

  /* ---------- Burger menu ---------- */
  var burgerBtn = document.getElementById("burgerBtn");
  var navLinks = document.getElementById("navLinks");
  if (burgerBtn && navLinks) {
    burgerBtn.addEventListener("click", function () {
      burgerBtn.classList.toggle("is-open");
      navLinks.classList.toggle("is-open");
    });
    navLinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        burgerBtn.classList.remove("is-open");
        navLinks.classList.remove("is-open");
      });
    });
  }

  /* ---------- Active page highlighting in the main navigation ---------- */
  var sections = document.querySelectorAll(".section[id]");
  var navAnchors = document.querySelectorAll('[data-nav]');
  var pageId = document.body.getAttribute("data-page") || "";

  function isCurrentPageLink(link, id) {
    var href = link.getAttribute("href") || "";
    return link.getAttribute("data-page") === id || href === "#" + id || href === id + ".html";
  }

  function setActive(id) {
    navAnchors.forEach(function (a) {
      a.classList.toggle("is-active", isCurrentPageLink(a, id));
    });
  }

  if (pageId) {
    setActive(pageId);
  } else if ("IntersectionObserver" in window && sections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var revealObserver = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Fit each standalone page into one screen ---------- */
  function fitSingleScreen() {
    var section = document.querySelector("main > section");
    if (!section) return;
    var target = section.querySelector(".container");
    if (!target) return;

    target.style.zoom = "1";

    function contentFits() {
      var bounds = section.getBoundingClientRect();
      var elements = [target].concat(Array.prototype.slice.call(target.querySelectorAll("*")));
      for (var i = 0; i < elements.length; i++) {
        var el = elements[i];
        if (el.classList.contains("floral-corner") || el.classList.contains("hp-field") ||
            el.closest(".hp-field") || el.closest("[hidden]")) continue;
        var style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        var rect = el.getBoundingClientRect();
        /* A collapsed illustration is missing content, not an empty spacer. */
        if (!rect.width || !rect.height) {
          if (el.tagName === "IMG") return false;
          continue;
        }
        if (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1 ||
            rect.left < bounds.left - 1 || rect.right > bounds.right + 1) return false;
      }
      return true;
    }

    if (contentFits()) {
      target.style.zoom = "";
      target.removeAttribute("data-fit-zoom");
      return;
    }

    for (var zoom = 0.95; zoom >= 0.4; zoom -= 0.05) {
      target.style.zoom = zoom.toFixed(2);
      if (contentFits()) {
        target.setAttribute("data-fit-zoom", zoom.toFixed(2));
        return;
      }
    }
    target.style.zoom = "0.4";
    target.setAttribute("data-fit-zoom", "0.4");
  }

  window.fitSingleScreen = fitSingleScreen;
  window.addEventListener("load", fitSingleScreen);
  var fitTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitSingleScreen, 100);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSingleScreen);
  fitSingleScreen();

  /* ---------- Countdown timer ---------- */
  var weddingDate = new Date("2027-04-17T17:00:00+03:00").getTime();
  var elDays = document.getElementById("cd-days");
  var elHours = document.getElementById("cd-hours");
  var elMins = document.getElementById("cd-mins");
  var elSecs = document.getElementById("cd-secs");

  function pad(n) { return String(n).padStart(2, "0"); }

  function updateCountdown() {
    var now = Date.now();
    var diff = weddingDate - now;
    if (diff < 0) diff = 0;
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    var hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    var mins = Math.floor((diff / (1000 * 60)) % 60);
    var secs = Math.floor((diff / 1000) % 60);
    if (elDays) elDays.textContent = pad(days);
    if (elHours) elHours.textContent = pad(hours);
    if (elMins) elMins.textContent = pad(mins);
    if (elSecs) elSecs.textContent = pad(secs);
  }
  if (elDays) {
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  /* =========================================================
     RSVP FORM — modern accessible implementation
     ========================================================= */
  var rsvpForm = document.getElementById("rsvpForm");

  if (rsvpForm) {
    var COUPLE_EMAIL = "anastasia.ivan.wedding@example.com";
    var DRAFT_KEY = "wedding_rsvp_draft";
    var MAX_GUESTS = 10;

    var countField = document.getElementById("countField");
    var namesField = document.getElementById("namesField");
    var guestCountInput = document.getElementById("guestCount");
    var countMinus = document.getElementById("countMinus");
    var countPlus = document.getElementById("countPlus");
    var guestNamesWrap = document.getElementById("guestNames");
    var wishInput = document.getElementById("guestWish");
    var wishCounter = document.getElementById("wishCounter");
    var submitBtn = document.getElementById("submitBtn");
    var formStatus = document.getElementById("formStatus");
    var rsvpThanks = document.getElementById("rsvpThanks");
    var rsvpThanksText = document.getElementById("rsvpThanksText");
    var editAnswerBtn = document.getElementById("editAnswer");

    /* ---- Show/hide guest count & names depending on attendance ---- */
    function isAttendingYes() {
      var checked = rsvpForm.querySelector('input[name="attending"]:checked');
      return !checked || checked.value === "yes";
    }
    function toggleAttendingFields() {
      var isYes = isAttendingYes();
      if (countField) countField.hidden = !isYes;
      if (namesField) namesField.hidden = !isYes;
    }
    rsvpForm.querySelectorAll('input[name="attending"]').forEach(function (r) {
      r.addEventListener("change", function () {
        toggleAttendingFields();
        saveDraft();
      });
    });
    toggleAttendingFields();

    /* ---- Guest name rows kept in sync with the guest counter ---- */
    function buildGuestRow(index, value) {
      var row = document.createElement("div");
      row.className = "guest-names__row";

      var input = document.createElement("input");
      input.type = "text";
      input.name = "guest" + index;
      input.placeholder = index + ". Имя гостя";
      input.autocomplete = "off";
      input.value = value || "";
      input.addEventListener("input", saveDraft);
      row.appendChild(input);

      if (index > 1) {
        var removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "guest-remove";
        removeBtn.setAttribute("aria-label", "Убрать гостя " + index);
        removeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
        removeBtn.addEventListener("click", function () {
          var count = Math.max(1, getGuestCount() - 1);
          setGuestCount(count, true);
        });
        row.appendChild(removeBtn);
      }
      return row;
    }

    function getGuestNameValues() {
      return Array.prototype.map.call(
        guestNamesWrap.querySelectorAll("input"),
        function (inp) { return inp.value; }
      );
    }

    function renderGuestRows(count, values) {
      guestNamesWrap.innerHTML = "";
      for (var i = 1; i <= count; i++) {
        guestNamesWrap.appendChild(buildGuestRow(i, values[i - 1]));
      }
    }

    function getGuestCount() {
      return Math.min(MAX_GUESTS, Math.max(1, parseInt(guestCountInput.value, 10) || 1));
    }

    function setGuestCount(count, focusLast) {
      count = Math.min(MAX_GUESTS, Math.max(1, count));
      var values = getGuestNameValues();
      guestCountInput.value = count;
      renderGuestRows(count, values);
      fitSingleScreen();
      if (focusLast) {
        var inputs = guestNamesWrap.querySelectorAll("input");
        if (inputs.length) inputs[inputs.length - 1].focus();
      }
      saveDraft();
    }

    if (guestCountInput && guestNamesWrap) {
      renderGuestRows(getGuestCount(), getGuestNameValues());
      guestCountInput.addEventListener("input", function () {
        setGuestCount(getGuestCount());
      });
      if (countMinus) countMinus.addEventListener("click", function () { setGuestCount(getGuestCount() - 1); });
      if (countPlus) countPlus.addEventListener("click", function () { setGuestCount(getGuestCount() + 1, true); });
    }

    /* ---- Live character counter for the wish textarea ---- */
    if (wishInput && wishCounter) {
      var maxLen = parseInt(wishInput.getAttribute("maxlength"), 10) || 300;
      function updateWishCounter() {
        var len = wishInput.value.length;
        wishCounter.textContent = len + " / " + maxLen;
        wishCounter.classList.toggle("is-warning", len > maxLen * 0.9);
      }
      wishInput.addEventListener("input", function () { updateWishCounter(); saveDraft(); });
      updateWishCounter();
    }

    /* ---- Inline validation ---- */
    function setFieldError(input, errorEl, message) {
      var wrap = input.closest(".rsvp-form__field");
      if (message) {
        if (wrap) wrap.classList.add("has-error");
        if (errorEl) { errorEl.textContent = message; errorEl.hidden = false; }
        input.setAttribute("aria-invalid", "true");
      } else {
        if (wrap) wrap.classList.remove("has-error");
        if (errorEl) { errorEl.textContent = ""; errorEl.hidden = true; }
        input.removeAttribute("aria-invalid");
      }
    }

    var nameInput = document.getElementById("guestName");
    var nameError = document.getElementById("guestNameError");
    var phoneInput = document.getElementById("guestPhone");
    var phoneError = document.getElementById("guestPhoneError");
    var emailInput = document.getElementById("guestEmail");
    var emailError = document.getElementById("guestEmailError");

    var PHONE_RE = /^[+]?[\d\s()\-]{7,20}$/;
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function validateName() {
      var val = nameInput.value.trim();
      if (!val) {
        setFieldError(nameInput, nameError, "Пожалуйста, укажите ваше имя.");
        return false;
      }
      if (val.length < 2) {
        setFieldError(nameInput, nameError, "Имя слишком короткое.");
        return false;
      }
      setFieldError(nameInput, nameError, "");
      return true;
    }

    function validatePhone() {
      var val = phoneInput.value.trim();
      if (val && !PHONE_RE.test(val)) {
        setFieldError(phoneInput, phoneError, "Проверьте формат телефона.");
        return false;
      }
      setFieldError(phoneInput, phoneError, "");
      return true;
    }

    function validateEmail() {
      var val = emailInput.value.trim();
      if (val && !EMAIL_RE.test(val)) {
        setFieldError(emailInput, emailError, "Проверьте формат e-mail.");
        return false;
      }
      setFieldError(emailInput, emailError, "");
      return true;
    }

    function validateContactPresence() {
      var hasContact = phoneInput.value.trim() || emailInput.value.trim();
      var isYes = isAttendingYes();
      if (isYes && !hasContact) {
        setFieldError(phoneInput, phoneError, "Оставьте телефон или e-mail, чтобы мы могли с вами связаться.");
        return false;
      }
      return true;
    }

    if (nameInput) nameInput.addEventListener("blur", validateName);
    if (phoneInput) phoneInput.addEventListener("blur", function () { validatePhone(); validateContactPresence(); });
    if (emailInput) emailInput.addEventListener("blur", function () { validateEmail(); validateContactPresence(); });

    function showFormStatus(message) {
      if (!formStatus) return;
      if (message) {
        formStatus.textContent = message;
        formStatus.hidden = false;
        formStatus.classList.add("is-error");
      } else {
        formStatus.hidden = true;
        formStatus.classList.remove("is-error");
      }
    }

    function validateAll() {
      var validName = validateName();
      var validPhone = validatePhone();
      var validEmail = validateEmail();
      var validContact = validateContactPresence();
      return validName && validPhone && validEmail && validContact;
    }

    /* ---- Draft autosave / restore (so guests never lose progress) ---- */
    function saveDraft() {
      try {
        var data = new FormData(rsvpForm);
        var draft = {
          attending: data.get("attending"),
          name: data.get("name") || "",
          phone: data.get("phone") || "",
          email: data.get("email") || "",
          count: getGuestCount(),
          guestNames: getGuestNameValues(),
          wish: data.get("wish") || ""
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch (err) { /* storage may be unavailable — ignore */ }
    }

    var saveTimer = null;
    function scheduleSaveDraft() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveDraft, 400);
    }
    [nameInput, phoneInput, emailInput].forEach(function (el) {
      if (el) el.addEventListener("input", scheduleSaveDraft);
    });

    function restoreDraft() {
      var raw;
      try { raw = localStorage.getItem(DRAFT_KEY); } catch (err) { return; }
      if (!raw) return;
      var draft;
      try { draft = JSON.parse(raw); } catch (err) { return; }
      if (!draft) return;

      if (draft.attending) {
        var radio = rsvpForm.querySelector('input[name="attending"][value="' + draft.attending + '"]');
        if (radio) radio.checked = true;
      }
      if (nameInput && draft.name) nameInput.value = draft.name;
      if (phoneInput && draft.phone) phoneInput.value = draft.phone;
      if (emailInput && draft.email) emailInput.value = draft.email;
      if (wishInput && draft.wish) {
        wishInput.value = draft.wish;
        wishInput.dispatchEvent(new Event("input"));
      }
      if (draft.count && guestNamesWrap) {
        renderGuestRows(Math.min(MAX_GUESTS, draft.count), draft.guestNames || []);
        if (guestCountInput) guestCountInput.value = Math.min(MAX_GUESTS, draft.count);
      }
      toggleAttendingFields();
    }
    restoreDraft();

    function clearDraft() {
      try { localStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
    }

    /* ---- Submit ---- */
    rsvpForm.addEventListener("submit", function (e) {
      e.preventDefault();

      // Honeypot: if the hidden field got filled, silently drop the "submission"
      var honeypot = document.getElementById("company");
      if (honeypot && honeypot.value) return;

      showFormStatus("");
      if (!validateAll()) {
        showFormStatus("Пожалуйста, проверьте поля, отмеченные ниже.");
        var firstInvalid = rsvpForm.querySelector(".has-error input, .has-error textarea");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var isYes = isAttendingYes();
      var name = nameInput.value.trim();
      var phone = phoneInput.value.trim();
      var email = emailInput.value.trim();
      var count = getGuestCount();
      var guestNames = getGuestNameValues().map(function (v) { return v.trim(); }).filter(Boolean);
      var wish = wishInput.value.trim();
      var attendingLabel = isYes ? "Буду(ем) на празднике" : "К сожалению, не смогу(ем) присутствовать";

      // Loading state — protects against double submits and gives feedback
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      var label = submitBtn.querySelector(".btn__label");
      var originalLabel = label ? label.textContent : "";
      if (label) label.textContent = "Отправляем…";

      var lines = [
        "Ответ на приглашение — Анастасия и Иван, 17 апреля 2027",
        "",
        "Имя: " + name,
        "Телефон: " + (phone || "—"),
        "E-mail: " + (email || "—"),
        "Статус: " + attendingLabel
      ];
      if (isYes) {
        lines.push("Количество гостей: " + count + " чел.");
        if (guestNames.length) lines.push("Имена гостей: " + guestNames.join(", "));
      }
      if (wish) {
        lines.push("");
        lines.push("Пожелание: " + wish);
      }

      try {
        var stored = JSON.parse(localStorage.getItem("wedding_rsvp") || "[]");
        stored.push({
          name: name, phone: phone, email: email, attending: attendingLabel,
          count: count, guestNames: guestNames, wish: wish, ts: new Date().toISOString()
        });
        localStorage.setItem("wedding_rsvp", JSON.stringify(stored));
      } catch (err) { /* ignore storage errors */ }

      var subject = encodeURIComponent("RSVP: " + name + " — " + attendingLabel);
      var body = encodeURIComponent(lines.join("\n"));
      var mailtoLink = "mailto:" + COUPLE_EMAIL + "?subject=" + subject + "&body=" + body;

      setTimeout(function () {
        clearDraft();
        rsvpForm.hidden = true;
        if (rsvpThanks) {
          if (rsvpThanksText) {
            rsvpThanksText.textContent = isYes
              ? "Мы получили ваш ответ и очень ждём встречи с вами."
              : "Спасибо, что предупредили — нам будет вас не хватать!";
          }
          rsvpThanks.hidden = false;
          rsvpThanks.focus();
        }

        var w = window.open(mailtoLink, "_blank");
        if (!w) window.location.href = mailtoLink;

        submitBtn.disabled = false;
        submitBtn.removeAttribute("aria-busy");
        if (label) label.textContent = originalLabel;
      }, 500);
    });

    if (editAnswerBtn) {
      editAnswerBtn.addEventListener("click", function () {
        rsvpThanks.hidden = true;
        rsvpForm.hidden = false;
        if (nameInput) nameInput.focus();
      });
    }

    /* Keep the form on one screen as its fields appear or disappear. */
    var rsvpWrap = document.querySelector(".rsvp__form-wrap") || (rsvpForm && rsvpForm.parentElement) || rsvpForm;
    if (rsvpWrap && "MutationObserver" in window) {
      var rsvpObserver = new MutationObserver(function () { fitSingleScreen(); });
      rsvpObserver.observe(rsvpWrap, {
        attributes: true,
        attributeFilter: ["hidden"],
        childList: true,
        subtree: true
      });
    }
  }
})();

/* =========================================================================
   DYWORKS 디와이웍스 — 공통 동작 스크립트
   (설정은 assets/js/config.js 에서 바꾸시면 됩니다. 이 파일은 그대로 두세요)
   ========================================================================= */
(function () {
  "use strict";

  var CFG = window.DYWORKS_CONFIG || {};
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 값 읽기: "pricing.stayFrom" → CFG.pricing.stayFrom */
  function pick(path) {
    return path.split(".").reduce(function (o, k) {
      return (o == null ? undefined : o[k]);
    }, CFG);
  }

  /* =====================================================================
     1. 설정값을 화면에 반영
     ===================================================================== */
  function bindConfig() {
    $$("[data-cfg]").forEach(function (el) {
      var val = pick(el.getAttribute("data-cfg"));
      if (val === undefined || val === null || val === "") return;
      var attr = el.getAttribute("data-cfg-attr");
      if (attr) {
        if (attr === "tel") el.setAttribute("href", "tel:" + qualifyingTel(val));
        else el.setAttribute(attr, val);
      } else {
        el.textContent = val;
      }
    });

    /* 전화 걸기 링크 */
    var tel = CFG.contact && CFG.contact.phoneTel ? CFG.contact.phoneTel : "";
    $$("[data-tel]").forEach(function (el) {
      if (tel) el.setAttribute("href", "tel:" + qualifyingTel(tel));
    });

    /* 상담 채널 (카카오톡 채널 → 없으면 네이버 톡톡) */
    var chat = chatLink();
    $$("[data-chat-link]").forEach(function (el) {
      el.setAttribute("href", chat.url);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
      el.setAttribute("data-chat-kind", chat.kind);
    });
    $$("[data-chat-label]").forEach(function (el) {
      el.textContent = chat.label;
    });
    $$("[data-chat-icon]").forEach(function (el) {
      el.className = el.className.replace(/fab__btn--\w+/g, "").trim() + (chat.kind === "kakao" ? " fab__btn--kakao" : " fab__btn--naver");
    });

    /* 메인 영상 (Vimeo) 주소 */
    var vimeoId = (CFG.links && CFG.links.vimeoId) ? String(CFG.links.vimeoId).replace(/[^0-9]/g, "") : "";
    if (vimeoId) {
      $$("iframe[data-vimeo]").forEach(function (f) {
        f.setAttribute("data-src", "https://player.vimeo.com/video/" + vimeoId +
          "?background=1&autoplay=1&loop=1&muted=1&autopause=0");
      });
    }

    /* 결제 링크가 설정되어 있으면 신청 버튼 문구 변경 */
    if (paymentUrl()) {
      var payLabel = (CFG.payment && CFG.payment.bisangjuLabel) || "비상주오피스 신청하기";
      $$("[data-payment-cta]").forEach(function (el) { el.textContent = payLabel; });
    }

    var yearEl = $("#year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  function qualifyingTel(v) {
    return String(v).replace(/[^0-9+]/g, "");
  }

  function chatLink() {
    var links = CFG.links || {};
    if (links.kakaoChannel && links.kakaoChannel.trim()) {
      return { url: links.kakaoChannel.trim(), kind: "kakao", label: "카카오톡 채널 상담" };
    }
    return {
      url: links.naverTalk || "http://talk.naver.com/W1AHBNW",
      kind: "naver",
      label: "네이버 톡톡 상담"
    };
  }

  /* =====================================================================
     2. 헤더 · 스크롤 진행률
     ===================================================================== */
  function initHeader() {
    var header = $(".site-header");
    var bar = $(".scroll-progress");
    if (!header) return;

    var ticking = false;
    function update() {
      var y = window.scrollY || window.pageYOffset;
      header.classList.toggle("is-stuck", y > 8);
      if (bar) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = "scaleX(" + (h > 0 ? Math.min(y / h, 1) : 0) + ")";
      }
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();

    /* 모바일 메뉴 */
    var burger = $(".burger");
    var menu = $("#mobile-menu");
    if (burger && menu) {
      var setMenu = function (open) {
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        menu.classList.toggle("is-open", open);
        document.body.classList.toggle("is-locked", open);
      };
      burger.addEventListener("click", function () {
        setMenu(burger.getAttribute("aria-expanded") !== "true");
      });
      $$("a", menu).forEach(function (a) {
        a.addEventListener("click", function () { setMenu(false); });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setMenu(false);
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth >= 1000) setMenu(false);
      });
    }
  }

  /* =====================================================================
     3. 스크롤 등장 애니메이션
     ===================================================================== */
  function initReveal() {
    var items = $$("[data-reveal]");
    if (!items.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* =====================================================================
     4. 메인 히어로 슬라이드
     ===================================================================== */
  function initHero() {
    var hero = $(".hero");
    if (!hero) return;
    var slides = $$(".hero__slide", hero);
    if (slides.length < 2) return;
    var dots = $$(".hero__dot", hero);
    var captions = $$(".hero__caption-item", hero);
    var index = 0;
    var timer = null;
    var DURATION = 7000;

    function show(i, manual) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle("is-active", n === index); });
      dots.forEach(function (d, n) {
        d.classList.remove("is-active");
        void d.offsetWidth; /* 애니메이션 재시작 */
        d.classList.toggle("is-active", n === index);
        d.setAttribute("aria-selected", n === index ? "true" : "false");
      });
      captions.forEach(function (c, n) { c.hidden = n !== index; });
      if (manual) restart();
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () { show(index + 1); }, DURATION);
    }

    dots.forEach(function (d, n) {
      d.addEventListener("click", function () { show(n, true); });
    });
    var prev = $(".hero__arrow--prev", hero);
    var next = $(".hero__arrow--next", hero);
    if (prev) prev.addEventListener("click", function () { show(index - 1, true); });
    if (next) next.addEventListener("click", function () { show(index + 1, true); });

    hero.addEventListener("mouseenter", function () { clearInterval(timer); });
    hero.addEventListener("mouseleave", restart);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearInterval(timer); else restart();
    });

    /* 모바일 스와이프 */
    var sx = 0, sy = 0, moved = false;
    hero.addEventListener("touchstart", function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false;
    }, { passive: true });
    hero.addEventListener("touchmove", function (e) {
      if (Math.abs(e.touches[0].clientX - sx) > 12) moved = true;
    }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (!moved) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 46) show(index + (dx < 0 ? 1 : -1), true);
    });

    show(0);
    restart();
  }

  /* =====================================================================
     5. 16장 가로 갤러리 (자동 흐름 + 드래그/스와이프)
     ===================================================================== */
  function initGallery() {
    var gallery = $(".gallery");
    if (!gallery) return;
    var track = $(".gallery__track", gallery);
    var viewport = $(".gallery__viewport", gallery);
    if (!track || !viewport) return;

    /* 무한 반복을 위해 한 벌 복제 */
    var items = $$(".gallery__item", track);
    items.forEach(function (item) {
      var clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });

    var offset = 0, half = 0, speed = reduceMotion ? 0 : 0.42;
    var dragging = false, startX = 0, startOffset = 0, lastX = 0, velocity = 0;
    var pausedUntil = 0;
    var visible = true;

    function measure() { half = track.scrollWidth / 2; }
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    function wrap() {
      if (!half) return;
      while (offset >= half) offset -= half;
      while (offset < 0) offset += half;
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(now - last, 48); last = now;
      if (!dragging && visible && now > pausedUntil) {
        offset += speed * (dt / 16.67);
        wrap();
      }
      if (dragging) {
        /* 드래그 중에는 pointermove 에서 위치를 갱신 */
      }
      track.style.transform = "translate3d(" + (-offset) + "px,0,0)";
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function down(x) {
      dragging = true; startX = x; lastX = x; startOffset = offset; velocity = 0;
      viewport.classList.add("is-dragging");
      track.style.transition = "none";
    }
    function move(x) {
      if (!dragging) return;
      velocity = x - lastX; lastX = x;
      offset = startOffset - (x - startX);
      wrap();
    }
    function up() {
      if (!dragging) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (Math.abs(velocity) > 2) pausedUntil = performance.now() + 1800;
    }

    viewport.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      down(e.clientX);
      if (viewport.setPointerCapture) { try { viewport.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    viewport.addEventListener("pointermove", function (e) {
      if (dragging) { move(e.clientX); e.preventDefault(); }
    });
    viewport.addEventListener("pointerup", up);
    viewport.addEventListener("pointercancel", up);
    viewport.addEventListener("pointerleave", up);

    /* 마우스로 끌 때 이미지 선택 방지 */
    viewport.addEventListener("dragstart", function (e) { e.preventDefault(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0 }).observe(gallery);
    }
  }

  /* =====================================================================
     6. FAQ 아코디언
     ===================================================================== */
  function initFaq() {
    $$(".faq").forEach(function (faq) {
      var items = $$(".faq__item", faq);
      items.forEach(function (item) {
        var btn = $(".faq__q", item);
        var panel = $(".faq__panel", item);
        if (!btn || !panel) return;
        if (!panel.id) panel.id = "faq-panel-" + Math.random().toString(36).slice(2, 8);
        btn.setAttribute("aria-controls", panel.id);
        btn.setAttribute("aria-expanded", item.classList.contains("is-open") ? "true" : "false");

        btn.addEventListener("click", function () {
          var willOpen = !item.classList.contains("is-open");
          items.forEach(function (other) {
            if (other === item) return;
            other.classList.remove("is-open");
            var ob = $(".faq__q", other);
            if (ob) ob.setAttribute("aria-expanded", "false");
          });
          item.classList.toggle("is-open", willOpen);
          btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });
      });
    });
  }

  /* =====================================================================
     7. 상담 문의 모달 · 폼
        - 입주·공간·일반 문의 : 구글 폼(formResponse)으로 바로 전송
        - 비상주오피스 신청   : Apps Script 웹앱(구글 시트+드라이브)으로 전송
     ===================================================================== */
  var GOOGLE_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSergCQiXEnF8oPNjiB131nVs6AyO0hogSjugX_1P6V6bQucxg/formResponse";
  var MAX_FILES = 5;
  var MAX_IMAGE_SIDE = 1600;
  var IMAGE_QUALITY = 0.78;
  var MAX_FILE_BYTES = 10 * 1024 * 1024;
  var MAX_TOTAL_CHARS = 22000000;

  var PRESETS = {
    "상주오피스 입주 문의": {
      type: "상주오피스 입주 문의",
      mode: "inquiry",
      desc: "인원과 업무 방식만 알려주시면 지금 비어 있는 독립실 기준으로 안내드립니다."
    },
    "비상주오피스 신청": {
      type: "비상주오피스 신청",
      mode: "bisang",
      desc: "사업자등록 주소로 사용할 비상주오피스 신청서입니다. 서류는 사진으로 찍어 올리시면 자동으로 압축되어 전송됩니다."
    },
    "회의실·공간 대관 문의": {
      type: "회의실·공간 대관 문의",
      mode: "inquiry",
      desc: "이용하실 날짜와 인원을 적어 주시면 바로 예약 가능 여부를 확인해 드립니다."
    },
    "일일 이용권 문의": {
      type: "일일 이용권 문의",
      mode: "inquiry",
      desc: "방문하실 날짜를 알려주시면 워크라운지·독립실 이용 가능 여부를 확인해 드립니다."
    },
    "DY 멤버십 문의": {
      type: "DY 멤버십 문의",
      mode: "inquiry",
      desc: "한 달 단위로 워크라운지와 독립실을 이용하시는 DY 멤버십 문의입니다. 이용 기간과 업무 방식을 알려주시면 자세히 안내드립니다."
    },
    "가맹 문의": {
      type: "가맹 문의",
      mode: "inquiry",
      desc: "희망 지역과 공간 규모를 알려주시면 예상 비용을 구체적으로 안내해 드립니다."
    },
    "일반 문의": {
      type: "일반 문의",
      mode: "inquiry",
      desc: "궁금하신 내용을 남겨 주시면 확인 후 빠르게 연락드리겠습니다."
    }
  };

  var fileStore = {};

  function initModal() {
    var modal = $("#inquiry-modal");
    if (!modal) return;
    var dialog = $(".modal__dialog", modal);
    var lastFocus = null;

    function open(presetKey) {
      var preset = PRESETS[presetKey] || PRESETS["일반 문의"];
      var mode = preset.mode || "inquiry";
      var title = $("[data-modal-title]", modal);
      var desc = $("[data-modal-desc]", modal);
      if (title) title.textContent = preset.type;
      if (desc) desc.textContent = preset.desc;

      modal.setAttribute("data-mode", mode);
      $$(".modal__pane", modal).forEach(function (pane) {
        pane.hidden = pane.getAttribute("data-pane") !== mode;
      });
      var pane = $('.modal__pane[data-pane="' + mode + '"]', modal) || modal;
      $$(".js-form", pane).forEach(function (form) { resetForm(form); });
      var typeField = $('input[name="inquiryType"]', pane);
      if (typeField) typeField.value = preset.type;

      lastFocus = document.activeElement;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-locked");
      if (dialog) dialog.scrollTop = 0;
      var first = $('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea', pane);
      window.setTimeout(function () { if (first) first.focus(); }, 260);
    }

    function close() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      if (!document.body.classList.contains("is-locked")) return;
      /* 모바일 메뉴가 함께 열려 있지 않을 때만 스크롤 복구 */
      var menuOpen = $("#mobile-menu") && $("#mobile-menu").classList.contains("is-open");
      if (!menuOpen) document.body.classList.remove("is-locked");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    $$("[data-form-open]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var key = btn.getAttribute("data-form-open");
        /* 비상주 결제 링크가 설정되어 있으면 그 링크로 이동 */
        if (key === "비상주오피스 신청" && paymentUrl()) {
          window.open(paymentUrl(), "_blank", "noopener");
          return;
        }
        open(key);
      });
    });

    $$("[data-modal-close]", modal).forEach(function (el) {
      el.addEventListener("click", close);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) close();
      if (e.key === "Tab" && modal.classList.contains("is-open")) {
        /* 간단한 포커스 가두기 */
        var f = $$('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', dialog)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    window.DYWORKS_OPEN_FORM = open;

    /* ?apply=1 또는 #apply 로 접속 시 비상주 신청 모달 자동 오픈 */
    try {
      var params = new URLSearchParams(window.location.search);
      var applyParam = params.get("apply");
      if (applyParam === "1" || applyParam === "bisangju" || window.location.hash === "#apply") {
        open("비상주오피스 신청");
      } else if (applyParam === "inquiry") {
        open("상주오피스 입주 문의");
      }
    } catch (err) {}
  }

  function paymentUrl() {
    var p = CFG.payment || {};
    return p.bisangjuUrl && p.bisangjuUrl.trim() ? p.bisangjuUrl.trim() : "";
  }

  function inquiryAction() {
    var f = CFG.form || {};
    return f.inquiryFormUrl && f.inquiryFormUrl.trim() ? f.inquiryFormUrl.trim() : GOOGLE_FORM_URL;
  }

  function bisangAction() {
    var f = CFG.form || {};
    return f.bisangjuScriptUrl && f.bisangjuScriptUrl.trim() ? f.bisangjuScriptUrl.trim() : "";
  }

  function inquiryScript() {
    var f = CFG.form || {};
    return f.inquiryScriptUrl && f.inquiryScriptUrl.trim() ? f.inquiryScriptUrl.trim() : "";
  }

  function resetForm(form) {
    if (!form) return;
    form.reset();
    form.hidden = false;
    var btn = $('button[type="submit"]', form);
    if (btn) {
      btn.disabled = false;
      btn.textContent = btn.getAttribute("data-label") || "보내기";
    }
    var result = form.parentNode.querySelector(".form-result");
    if (result) result.classList.remove("is-visible");
    $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$(".field--group.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$(".consent", form).forEach(function (c) { c.style.color = ""; });
    $$("[aria-invalid]", form).forEach(function (f) { f.removeAttribute("aria-invalid"); });
    $$("[data-file-error]", form).forEach(function (e) { e.style.display = ""; });
    var st = $(".form__status", form);
    if (st) { st.textContent = ""; st.className = "form__status"; }
    var fileInput = $('input[type="file"]', form);
    if (fileInput) {
      fileStore[fileInput.id] = [];
      renderFileList(fileInput);
    }
    syncChips(form);
  }

  /* ---------------- 입력 검증 ---------------- */
  function validate(form) {
    var ok = true;

    $$("[aria-invalid]", form).forEach(function (el) { el.removeAttribute("aria-invalid"); });
    $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$(".field--group.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$(".consent", form).forEach(function (c) { c.style.color = ""; });

    function fail(el) {
      ok = false;
      el.setAttribute("aria-invalid", "true");
      var box = el.closest(".field") || el.closest(".field--group") || el.closest(".consent");
      if (box && box.classList.contains("consent")) box.style.color = "#c62f2f";
      else if (box) box.classList.add("has-error");
      var fe = el.closest(".form__section");
      if (el.type === "file" && fe) {
        var feBox = $("[data-file-error]", fe);
        if (feBox) feBox.style.display = "block";
      }
    }

    $$("input, textarea, select", form).forEach(function (input) {
      if (input.type === "hidden" || input.type === "radio" || input.type === "file") return;
      if (input.name === "botcheck") return;
      var val = (input.value || "").trim();
      if (input.type === "checkbox") {
        if (input.required && !input.checked) fail(input);
        return;
      }
      if (input.required && !val) { fail(input); return; }
      if (!val) return;
      if (input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) { fail(input); return; }
      if ((input.type === "tel" || input.name === "phone") && !/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(val.replace(/\s/g, ""))) { fail(input); }
    });

    $$("[data-required-group]", form).forEach(function (fs) {
      var name = fs.getAttribute("data-required-group");
      if (!$$('input[name="' + name + '"]:checked', form).length) {
        ok = false;
        fs.classList.add("has-error");
      }
    });

    var fileInput = $('input[type="file"][required]', form);
    if (fileInput && !(fileStore[fileInput.id] || []).length) {
      ok = false;
      var sec = fileInput.closest(".form__section");
      var err = sec ? $("[data-file-error]", sec) : null;
      if (err) err.style.display = "block";
      fileInput.setAttribute("aria-invalid", "true");
    }

    if (!ok) {
      var first = $('[aria-invalid="true"]', form) || $(".field.has-error input, .field.has-error select, .field.has-error textarea", form);
      if (first && first.focus) first.focus();
      var sec2 = $(".field.has-error, .field--group.has-error", form);
      if (sec2 && sec2.scrollIntoView) sec2.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }
    return ok;
  }

  /* ---------------- 칩(체크박스) UI ---------------- */
  function syncChips(form) {
    if (!form) return;
    $$(".chip", form).forEach(function (label) {
      var input = $("input", label);
      label.classList.toggle("is-on", !!(input && input.checked));
    });
    $$("fieldset[data-max]", form).forEach(function (fs) {
      var max = parseInt(fs.getAttribute("data-max"), 10) || 0;
      var inputs = $$('input[type="checkbox"]', fs);
      var checked = inputs.filter(function (i) { return i.checked; });
      var full = max > 0 && checked.length >= max;
      inputs.forEach(function (i) {
        if (i.checked) { i.disabled = false; return; }
        i.disabled = full;
        var lbl = i.closest(".chip");
        if (lbl) lbl.classList.toggle("is-off", full);
      });
      var fold = fs.closest(".fold");
      var counter = fold ? $("[data-count]", fold) : null;
      if (counter) counter.textContent = checked.length + "/" + max;
    });
  }

  function initChips() {
    $$(".chip input").forEach(function (input) {
      input.addEventListener("change", function () {
        syncChips(input.form);
        if (input.hasAttribute("data-other-toggle")) syncOther(input);
      });
    });
    $$(".js-form").forEach(syncChips);
  }

  function syncOther(input) {
    var fs = input.closest("fieldset");
    var box = fs ? $("[data-other-input]", fs) : null;
    if (!box) return;
    box.hidden = !input.checked;
    if (input.checked && box.focus) box.focus();
  }

  /* ---------------- 파일 첨부 ---------------- */
  function initFileFields() {
    $$('input[type="file"]').forEach(function (input) {
      input.addEventListener("change", function () {
        var key = input.id || "files";
        var cur = fileStore[key] || [];
        var picked = Array.prototype.slice.call(input.files || []);
        var status = input.form ? $(".form__status", input.form) : null;
        var dropped = 0;
        picked.forEach(function (f) {
          var dup = cur.some(function (c) { return c.name === f.name && c.size === f.size; });
          if (dup) return;
          if (cur.length < MAX_FILES) cur.push(f);
          else dropped++;
        });
        if (dropped && status) {
          status.className = "form__status form__status--info";
          status.textContent = "파일은 최대 " + MAX_FILES + "개까지 첨부할 수 있습니다. " + dropped + "개는 제외되었습니다.";
        }
        fileStore[key] = cur;
        input.value = "";
        renderFileList(input);
      });
    });
  }

  function renderFileList(input) {
    if (!input) return;
    var key = input.id || "files";
    var files = fileStore[key] || [];
    var sec = input.closest(".form__section") || input.closest(".field");
    var box = sec ? $("[data-file-list]", sec) : null;
    if (!box) return;
    box.innerHTML = "";
    files.forEach(function (f, idx) {
      var row = document.createElement("div");
      row.className = "file-list__item";
      var info = document.createElement("span");
      info.className = "file-list__info";
      info.innerHTML = "<strong></strong><em></em>";
      $("strong", info).textContent = f.name;
      $("em", info).textContent = formatSize(f.size) + (/^image\//.test(f.type) ? " · 전송 시 자동 압축" : "");
      var del = document.createElement("button");
      del.type = "button";
      del.className = "file-list__del";
      del.setAttribute("aria-label", f.name + " 삭제");
      del.textContent = "×";
      del.addEventListener("click", function () {
        files.splice(idx, 1);
        fileStore[key] = files;
        renderFileList(input);
      });
      row.appendChild(info);
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  function formatSize(bytes) {
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + "MB";
    return Math.max(1, Math.round(bytes / 1024)) + "KB";
  }

  function initCopyButtons() {
    $$("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var done = function () {
          var old = btn.textContent;
          btn.textContent = "복사되었습니다";
          window.setTimeout(function () { btn.textContent = old; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {});
        }
      });
    });
  }

  /* ---------------- 제출 ---------------- */
  function initForms() {
    $$(".js-form").forEach(function (form) {
      var submitBtn = $('button[type="submit"]', form);
      if (submitBtn && !submitBtn.getAttribute("data-label")) {
        submitBtn.setAttribute("data-label", submitBtn.textContent.trim());
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!validate(form)) return;
        var hp = $('input[name="botcheck"]', form);
        if (hp && hp.checked) return;

        var send = form.getAttribute("data-send");
        if (send === "google") submitInquiry(form);
        else if (send === "apps-script") submitBisang(form);
        else submitGeneric(form);
      });
    });
    initChips();
    initFileFields();
    initCopyButtons();
    initConsentPairs();

    var missingNote = $("[data-script-missing]");
    if (missingNote) missingNote.hidden = !!bisangAction();
  }

  /* 개인정보 동의 / 동의 안함 은 하나만 선택되게 */
  function initConsentPairs() {
    $$("[data-deny]").forEach(function (deny) {
      var form = deny.form;
      if (!form) return;
      var agree = $('input[name="privacyAgree"]', form);
      deny.addEventListener("change", function () {
        if (agree && deny.checked) agree.checked = false;
      });
      if (agree) {
        agree.addEventListener("change", function () {
          if (agree.checked) deny.checked = false;
        });
      }
    });
  }

  /* --- (1) 입주·공간·일반 문의 → 구글 폼 --- */
  function buildGoogleBody(form) {
    var fd = new URLSearchParams();
    var type = (val(form, "inquiryType") || "일반 문의");

    /* 한 줄 입력 */
    $$('input[data-entry]', form).forEach(function (el) {
      var v = (el.value || "").trim();
      if (!v) return;
      fd.append("entry." + el.getAttribute("data-entry"), v);
    });

    /* 날짜 */
    $$("input[data-date-entry]", form).forEach(function (el) {
      var entry = el.getAttribute("data-date-entry");
      var v = el.value;
      if (!v) return;
      var p = v.split("-");
      fd.append("entry." + entry + "_year", String(parseInt(p[0], 10)));
      fd.append("entry." + entry + "_month", String(parseInt(p[1], 10)));
      fd.append("entry." + entry + "_day", String(parseInt(p[2], 10)));
    });

    /* 시간 */
    $$("input[data-time-entry]", form).forEach(function (el) {
      var entry = el.getAttribute("data-time-entry");
      var v = el.value;
      if (!v) return;
      var p = v.split(":");
      fd.append("entry." + entry + "_hour", String(parseInt(p[0], 10)));
      fd.append("entry." + entry + "_minute", String(parseInt(p[1], 10)));
    });

    /* 체크박스 그룹 */
    $$("fieldset[data-entry]", form).forEach(function (fs) {
      var entry = fs.getAttribute("data-entry");
      var inputs = $$('input[type="checkbox"]', fs);
      inputs.forEach(function (i) {
        if (!i.checked) return;
        if (i.value === "__other_option__") return;
        fd.append("entry." + entry, i.value);
      });
      var otherToggle = $('input[data-other-toggle]', fs);
      var otherInput = $("[data-other-input]", fs);
      if (otherToggle && otherToggle.checked && otherInput && otherInput.value.trim()) {
        fd.append("entry." + entry, "__other_option__");
        fd.append("entry." + entry + ".other_option_response", otherInput.value.trim());
      }
      fd.append("entry." + entry + "_sentinel", "");
    });

    /* 추가 문의 (문의 유형·동의 여부를 함께 기록) */
    var messageEl = $('textarea[data-entry]', form);
    if (messageEl) {
      var entry = messageEl.getAttribute("data-entry");
      var lines = ["[문의 유형] " + type, "[개인정보 수집·이용 동의] 예"];
      var body = (messageEl.value || "").trim();
      if (body) lines.push("", body);
      fd.append("entry." + entry, lines.join("\n"));
    }

    fd.append("fvv", "1");
    fd.append("pageHistory", "0");

    return fd;
  }

  /* --- (1) 입주·공간·일반 문의 → Apps Script 웹앱(구글 시트) 또는 구글 폼 --- */
  function buildInquiryPayload(form) {
    var message = val(form, "message");
    return {
      type: "입주상담",
      inquiryType: val(form, "inquiryType") || "일반 문의",
      bizName: val(form, "bizName"),
      repName: val(form, "repName"),
      phone: val(form, "phone"),
      email: val(form, "email"),
      spaces: multiVal(form, "spaceType"),
      bizCategory: multiVal(form, "uptae").concat(multiVal(form, "upjong")),
      moveInDate: val(form, "moveInDate"),
      visitDate: val(form, "consultDate"),
      visitTime: val(form, "consultTime"),
      priorities: multiVal(form, "facility"),
      message: (message ? message + "\n" : "") + "[개인정보 수집·이용 동의] 예",
      page: location.href,
      sentAt: new Date().toISOString()
    };
  }

  function submitInquiry(form) {
    var btn = $('button[type="submit"]', form);
    var status = $(".form__status", form);
    var script = inquiryScript();
    var fd = script ? null : buildGoogleBody(form);

    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = "전송 중…"; }
    if (status) { status.textContent = ""; status.className = "form__status"; }

    var req = script
      ? fetch(script, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(buildInquiryPayload(form))
        })
      : fetch(inquiryAction(), {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: fd.toString()
        });

    req
      .then(function () {
        showSuccess(form, {
          name: val(form, "repName"),
          title: "문의가 접수되었습니다",
          text: "남겨 주신 연락처로 담당 매니저가 곧 연락드리겠습니다.<br>급하신 경우 아래 번호로 바로 전화 주세요."
        });
      })
      .catch(function (err) {
        if (status) {
          status.className = "form__status form__status--error";
          status.textContent = "전송에 실패했습니다. 잠시 후 다시 시도하시거나 " + phoneText() + "로 전화 주세요.";
        }
        if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || "문의 보내기"; }
        if (window.console && console.warn) console.warn("[문의폼]", err);
      });
  }

  /* --- (2) 비상주오피스 신청 → Apps Script 웹앱 --- */
  function submitBisang(form) {
    var btn = $('button[type="submit"]', form);
    var status = $(".form__status", form);
    var url = bisangAction();
    var fileInput = $("#bisang-files");
    var files = fileStore[(fileInput && fileInput.id) || "bisang-files"] || [];

    if (!url) {
      if (status) {
        status.className = "form__status form__status--info";
        status.innerHTML = "온라인 접수 연결 전입니다. " + phoneText() + "로 전화 주시거나 채팅 상담으로 서류를 보내 주세요.";
      }
      return;
    }

    var label = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; }
    if (status) { status.className = "form__status"; status.textContent = ""; }

    var ready = [];
    var total = files.length;

    function step(i) {
      if (i >= total) return send();
      if (btn) btn.textContent = "서류 준비 중… (" + (i + 1) + "/" + total + ")";
      prepareFile(files[i]).then(function (f) {
        ready.push(f);
        step(i + 1);
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        if (status) {
          status.className = "form__status form__status--error";
          status.textContent = (err && err.message ? err.message : "파일을 준비하지 못했습니다.") + " " + phoneText() + "로 전화 주세요.";
        }
      });
    }

    function send() {
      var payload = {
        type: "비상주오피스 신청",
        bizName: val(form, "bizName"),
        ceoName: val(form, "ceoName"),
        phone: val(form, "phone"),
        email: val(form, "email"),
        bizType: radioVal(form, "bizType"),
        uptae: multiVal(form, "uptae"),
        upjong: multiVal(form, "upjong"),
        mailService: radioVal(form, "mailService"),
        privacyAgree: true,
        noticeAgree: true,
        moveInDate: val(form, "moveInDate"),
        message: val(form, "message"),
        page: location.href,
        sentAt: new Date().toISOString(),
        token: (CFG.form && CFG.form.bisangjuToken) || "",
        files: ready
      };
      var body = JSON.stringify(payload);

      if (body.length > MAX_TOTAL_CHARS) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        if (status) {
          status.className = "form__status form__status--error";
          status.textContent = "첨부 용량이 너무 큽니다. 사진 수를 줄이거나 PDF를 나누어 주세요.";
        }
        return;
      }

      if (btn) btn.textContent = "전송 중…";
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: body
      }).then(function () {
        fileStore[(fileInput && fileInput.id) || "bisang-files"] = [];
        renderFileList(fileInput);
        showSuccess(form, {
          name: val(form, "ceoName"),
          title: "신청서가 접수되었습니다",
          text: "제출하신 서류를 확인한 뒤 담당자가 연락드립니다.<br>입금이 확인되면 연락처로 전자계약서를 보내드립니다."
        });
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        if (status) {
          status.className = "form__status form__status--error";
          status.textContent = "전송에 실패했습니다. 잠시 후 다시 시도하시거나 " + phoneText() + "로 전화 주세요.";
        }
        if (window.console && console.warn) console.warn("[비상주신청]", err);
      });
    }

    step(0);
  }

  /* --- (3) 그 밖의 폼(가맹 문의 등) : 기존 Web3Forms/Formspree/미리보기 --- */
  function submitGeneric(form) {
    var btn = $('button[type="submit"]', form);
    var status = $(".form__status", form);
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    delete data.botcheck;
    delete data.consent;

    var subject = ((CFG.form && CFG.form.subjectPrefix) || "[홈페이지 문의]") + " " + (data.type || "문의") + " - " + (data.name || "");
    data._subject = subject;
    data.subject = subject;
    data.from_name = data.name;
    data.page = location.pathname;

    var ep = endpoint();
    if (!ep) { showDemo(form, data); return; }

    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = "전송 중…"; }
    if (status) { status.textContent = ""; status.className = "form__status"; }

    var req;
    if (ep.type === "web3forms") {
      req = fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.assign({ access_key: ep.key }, data))
      });
    } else {
      req = fetch(ep.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      });
    }

    req.then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json().catch(function () { return { ok: true }; });
    }).then(function (json) {
      if (json && json.success === false) throw new Error(json.message || "전송 실패");
      showSuccess(form, {
        name: data.name,
        title: "문의가 접수되었습니다",
        text: "남겨 주신 연락처로 담당 매니저가 곧 연락드리겠습니다.<br>급하신 경우 아래 번호로 바로 전화 주세요."
      });
    }).catch(function (err) {
      if (status) {
        status.className = "form__status form__status--error";
        status.textContent = "전송에 실패했습니다. 잠시 후 다시 시도하시거나 " + phoneText() + "로 전화 주세요.";
      }
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || "보내기"; }
      if (window.console && console.warn) console.warn("[문의폼]", err);
    });
  }

  function endpoint() {
    var f = CFG.form || {};
    if (f.provider === "web3forms" && f.web3formsKey && f.web3formsKey.trim()) {
      return { type: "web3forms", key: f.web3formsKey.trim() };
    }
    if (f.provider === "formspree" && f.formspreeEndpoint && f.formspreeEndpoint.trim()) {
      return { type: "formspree", url: f.formspreeEndpoint.trim() };
    }
    return null;
  }

  function val(form, name) {
    var el = $('[name="' + name + '"]', form);
    return el ? (el.value || "").trim() : "";
  }

  function radioVal(form, name) {
    var el = $('input[name="' + name + '"]:checked', form);
    return el ? el.value : "";
  }

  function multiVal(form, name) {
    var out = $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; });
    var other = $('[name="' + name + '_other"]', form);
    if (other && (other.value || "").trim()) {
      out = out.filter(function (v) { return v !== "기타"; });
      out.push(other.value.trim());
    }
    return out;
  }

  function phoneText() {
    return (CFG.contact && CFG.contact.phone) || "010-8796-0658";
  }
  function telHref() {
    var t = (CFG.contact && CFG.contact.phoneTel) || phoneText();
    return "tel:" + qualifyingTel(t);
  }
  function mailHref(data) {
    var to = CFG.contact && CFG.contact.email ? CFG.contact.email : "";
    var body = "성함: " + (data.name || "") + "\n연락처: " + (data.phone || "") + "\n이메일: " + (data.email || "") +
      "\n문의 유형: " + (data.type || "") + "\n회사/사업자명: " + (data.company || "") +
      "\n희망 시기: " + (data.period || "") + "\n\n" + (data.message || "");
    return "mailto:" + to + "?subject=" + encodeURIComponent(data.subject || "홈페이지 문의") + "&body=" + encodeURIComponent(body);
  }

  function fillResult(form, opts) {
    var result = form.parentNode.querySelector(".form-result");
    if (!result) return;
    $("[data-result-title]", result).textContent = opts.title;
    $("[data-result-text]", result).innerHTML = opts.text;
    form.hidden = true;
    result.classList.add("is-visible");
    var chat = chatLink();
    var chatBtn = $("[data-result-chat]", result);
    if (chatBtn) { chatBtn.setAttribute("href", chat.url); chatBtn.textContent = chat.label + " 열기"; }
    var closeBtn = $("[data-result-close]", result);
    if (closeBtn) {
      closeBtn.onclick = function () {
        result.classList.remove("is-visible");
        form.hidden = false;
        resetForm(form);
      };
    }
    result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }

  function showSuccess(form, opts) {
    fillResult(form, {
      title: opts.title,
      text: (opts.name ? opts.name + "님, " : "") + opts.text
    });
  }

  function showDemo(form, data) {
    var hasMail = CFG.contact && CFG.contact.email;
    var text = "지금은 <strong>전송 기능을 연결하기 전(미리보기)</strong> 상태입니다.<br>" +
      "아래 방법으로 바로 문의하실 수 있어요.";
    fillResult(form, { title: "입력하신 내용을 확인했습니다", text: text });
    var result = form.parentNode.querySelector(".form-result");
    if (!result) return;
    var callBtn = $("[data-result-call]", result);
    var chatBtn = $("[data-result-chat]", result);
    var mailBtn = $("[data-result-mail]", result);
    if (callBtn) callBtn.setAttribute("href", telHref());
    if (chatBtn) { chatBtn.setAttribute("href", chatLink().url); chatBtn.textContent = chatLink().label + " 열기"; }
    if (mailBtn) {
      if (hasMail) { mailBtn.setAttribute("href", mailHref(data)); mailBtn.hidden = false; }
      else { mailBtn.hidden = true; }
    }
  }

  /* ---------------- 이미지 압축 · base64 ---------------- */
  function prepareFile(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//i.test(file.type)) {
        if (file.size > MAX_FILE_BYTES) return reject(new Error("PDF 파일은 10MB 이하만 첨부할 수 있습니다."));
        return readBase64(file).then(function (data) {
          resolve({ name: file.name, type: file.type || "application/pdf", size: file.size, data: data });
        }, reject);
      }
      optimizeImage(file).then(function (out) {
        return readBase64(out).then(function (data) {
          resolve({ name: out.name, type: out.type, size: out.size, data: data });
        });
      }).catch(reject);
    });
  }

  function optimizeImage(file) {
    return new Promise(function (resolve) {
      if (/hei[cf]/i.test(file.type)) return resolve(file);

      var loaded = window.createImageBitmap
        ? window.createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return null; })
        : Promise.resolve(null);

      loaded.then(function (bmp) {
        if (bmp) return { src: bmp, w: bmp.width, h: bmp.height, close: function () { if (bmp.close) bmp.close(); } };
        return new Promise(function (res2, rej2) {
          var url = URL.createObjectURL(file);
          var img = new Image();
          img.onload = function () {
            URL.revokeObjectURL(url);
            res2({ src: img, w: img.naturalWidth, h: img.naturalHeight, close: function () {} });
          };
          img.onerror = function () { URL.revokeObjectURL(url); rej2(new Error("decode")); };
          img.src = url;
        });
      }).then(function (info) {
        if (!info.w || !info.h) throw new Error("decode");
        var scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(info.w, info.h));
        var w = Math.max(1, Math.round(info.w * scale));
        var h = Math.max(1, Math.round(info.h * scale));
        var canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(info.src, 0, 0, w, h);
        info.close();
        return canvasToBlob(canvas, IMAGE_QUALITY).then(function (blob) {
          if (blob && blob.size > 600 * 1024) {
            return canvasToBlob(canvas, 0.68).then(function (smaller) { return smaller || blob; });
          }
          return blob;
        }).then(function (blob) {
          if (!blob) return file;
          if (blob.size >= file.size && /jpe?g/i.test(file.type)) return file;
          return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: Date.now() });
        });
      }).then(resolve).catch(function () { resolve(file); });
    });
  }

  function canvasToBlob(canvas, quality) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(resolve, "image/jpeg", quality);
      else resolve(null);
    });
  }

  function jpegName(name) {
    return String(name).replace(/\.[^.]+$/, "") + ".jpg";
  }

  function readBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).split(",")[1] || ""); };
      reader.onerror = function () { reject(new Error("파일을 읽지 못했습니다.")); };
      reader.readAsDataURL(file);
    });
  }

  /* =====================================================================
     8. 플로팅 상담 위젯 · 맨 위로
     ===================================================================== */
  function initFab() {
    var fab = $(".fab");
    if (!fab) return;
    var toggle = $(".fab__toggle", fab);
    var top = $(".fab__btn--top", fab);
    if (toggle) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        fab.classList.toggle("is-open");
      });
      document.addEventListener("click", function (e) {
        if (!fab.contains(e.target)) fab.classList.remove("is-open");
      });
    }
    if (top) {
      top.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        fab.classList.remove("is-open");
      });
    }
  }

  /* =====================================================================
     9. 영상 지연 로딩 · 개인정보 안내 토글
     ===================================================================== */
  function initLazyFrames() {
    var frames = $$("iframe[data-src]");
    if (!frames.length) return;
    if (!("IntersectionObserver" in window)) {
      frames.forEach(function (f) { f.src = f.getAttribute("data-src"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.src = en.target.getAttribute("data-src");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "300px" });
    frames.forEach(function (f) { io.observe(f); });
  }

  function initPrivacyToggles() {
    $$("[data-privacy-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var box = document.getElementById(btn.getAttribute("data-privacy-toggle"));
        if (!box) return;
        box.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", box.classList.contains("is-open") ? "true" : "false");
      });
    });
  }

  /* =====================================================================
     실행
     ===================================================================== */
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    bindConfig();
    initHeader();
    initReveal();
    initHero();
    initGallery();
    initFaq();
    initModal();
    initForms();
    initFab();
    initLazyFrames();
    initPrivacyToggles();

    /* 해시로 들어왔을 때 부드럽게 이동 */
    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target) {
        window.setTimeout(function () {
          target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }, 120);
      }
    }
  });
})();

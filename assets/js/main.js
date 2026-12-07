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
     ===================================================================== */
  var PRESETS = {
    "상주오피스 입주 문의": {
      type: "상주오피스 입주 문의",
      desc: "인원과 업무 방식만 알려주시면 지금 비어 있는 독립실 기준으로 안내드립니다."
    },
    "비상주오피스 신청": {
      type: "비상주오피스 신청",
      desc: "업종만 알려주시면 사업자등록 가능 여부와 진행 방법을 먼저 확인해 드립니다."
    },
    "회의실·공간 대관 문의": {
      type: "회의실·공간 대관 문의",
      desc: "이용하실 날짜와 인원을 적어 주시면 바로 예약 가능 여부를 확인해 드립니다."
    },
    "일일 이용권 문의": {
      type: "일일 이용권 문의",
      desc: "방문하실 날짜를 알려주시면 워크라운지·독립실 이용 가능 여부를 확인해 드립니다."
    },
    "가맹 문의": {
      type: "가맹 문의",
      desc: "희망 지역과 공간 규모를 알려주시면 예상 비용을 구체적으로 안내해 드립니다."
    },
    "일반 문의": {
      type: "일반 문의",
      desc: "궁금하신 내용을 남겨 주시면 확인 후 빠르게 연락드리겠습니다."
    }
  };

  function initModal() {
    var modal = $("#inquiry-modal");
    if (!modal) return;
    var dialog = $(".modal__dialog", modal);
    var lastFocus = null;

    function open(presetKey) {
      var preset = PRESETS[presetKey] || PRESETS["일반 문의"];
      var title = $("[data-modal-title]", modal);
      var desc = $("[data-modal-desc]", modal);
      var select = $('select[name="type"]', modal);
      if (title) title.textContent = preset.type;
      if (desc) desc.textContent = preset.desc;
      resetForm($(".js-form", modal));
      if (select) {
        var has = $$("option", select).some(function (o) { return o.value === preset.type; });
        if (!has) {
          var opt = document.createElement("option");
          opt.value = preset.type;
          opt.textContent = preset.type;
          select.appendChild(opt);
        }
        select.value = preset.type;
      }
      lastFocus = document.activeElement;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-locked");
      var first = $('input[name="name"]', modal);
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
        var f = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', dialog)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    window.DYWORKS_OPEN_FORM = open;
  }

  function paymentUrl() {
    var p = CFG.payment || {};
    return p.bisangjuUrl && p.bisangjuUrl.trim() ? p.bisangjuUrl.trim() : "";
  }

  function resetForm(form) {
    if (!form) return;
    form.reset();
    form.hidden = false;
    var result = form.parentNode.querySelector(".form-result");
    if (result) result.classList.remove("is-visible");
    $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$("[aria-invalid]", form).forEach(function (f) { f.removeAttribute("aria-invalid"); });
    var st = $(".form__status", form);
    if (st) { st.textContent = ""; st.className = "form__status"; }
  }

  function validate(form) {
    var ok = true;
    $$("[required], input[type=email]", form).forEach(function (input) {
      if (input.type === "email" && !(input.value || "").trim()) return;
      var field = input.closest(".field") || input.closest(".consent");
      var val = (input.value || "").trim();
      var bad = false;
      if (input.type === "checkbox") bad = !input.checked;
      else if (!val) bad = true;
      else if (input.type === "tel" || input.name === "phone") {
        bad = !/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(val.replace(/\s/g, ""));
      } else if (input.type === "email") {
        bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
      }
      if (bad) ok = false;
      input.setAttribute("aria-invalid", bad ? "true" : "false");
      if (field && field.classList.contains("field")) field.classList.toggle("has-error", bad);
      if (field && field.classList.contains("consent")) field.style.color = bad ? "#c62f2f" : "";
    });
    if (!ok) {
      var first = $('[aria-invalid="true"]', form);
      if (first) first.focus();
    }
    return ok;
  }

  function initForms() {
    $$(".js-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!validate(form)) return;

        var hp = $('input[name="botcheck"]', form);
        if (hp && hp.checked) return;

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
        if (!ep) {
          showDemo(form, data);
          return;
        }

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
          showSuccess(form, data);
        }).catch(function (err) {
          if (status) {
            status.className = "form__status form__status--error";
            status.textContent = "전송에 실패했습니다. 잠시 후 다시 시도하시거나 " + phoneText() + "로 전화 주세요.";
          }
          if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || "보내기"; }
          if (window.console && console.warn) console.warn("[문의폼]", err);
        });
      });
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

  function showSuccess(form, data) {
    fillResult(form, {
      title: "문의가 접수되었습니다",
      text: (data.name ? data.name + "님, " : "") + "남겨 주신 연락처로 담당 매니저가 곧 연락드리겠습니다.<br>급하신 경우 아래 번호로 바로 전화 주세요.",
      demo: false
    });
  }

  function showDemo(form, data) {
    var hasMail = CFG.contact && CFG.contact.email;
    var text = "지금은 <strong>전송 기능을 연결하기 전(미리보기)</strong> 상태입니다.<br>" +
      "아래 방법으로 바로 문의하실 수 있어요.";
    fillResult(form, {
      title: "입력하신 내용을 확인했습니다",
      text: text,
      demo: true
    });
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

(function () {
  document.documentElement.classList.add("js");

  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var heroCrop = document.querySelector(".logo-crop--hero");
    if (heroCrop && document.documentElement.classList.contains("has-logo-handoff") && "IntersectionObserver" in window) {
      var logoObserver = null;
      var watchHeroLogo = function () {
        if (logoObserver) logoObserver.disconnect();
        var top = Math.ceil(header.getBoundingClientRect().height);
        logoObserver = new IntersectionObserver(function (entries) {
          header.classList.toggle("is-logo", !entries[0].isIntersecting);
        }, { threshold: 0, rootMargin: "-" + top + "px 0px 0px 0px" });
        logoObserver.observe(heroCrop);
      };
      watchHeroLogo();
      window.addEventListener("resize", watchHeroLogo);
    }

    var toggle = header.querySelector(".nav-toggle");
    var menu = header.querySelector(".nav");
    if (toggle && menu) {
      var setMenu = function (open) {
        header.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Fechar o menu" : "Abrir o menu");
      };
      toggle.addEventListener("click", function () {
        setMenu(!header.classList.contains("is-open"));
      });
      menu.addEventListener("click", function (event) {
        if (event.target.closest("a")) setMenu(false);
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && header.classList.contains("is-open")) {
          setMenu(false);
          toggle.focus();
        }
      });
      window.matchMedia("(min-width: 760px)").addEventListener("change", function (event) {
        if (event.matches) setMenu(false);
      });
    }
  }

  var bar = document.querySelector(".fv-consent");
  var panel = document.getElementById("fv-privacy");
  var storedChoice = null;
  try { storedChoice = localStorage.getItem("fv-consent"); } catch (e) {}
  function syncConsentSpace() {
    var open = !!(bar && bar.classList.contains("is-open"));
    document.documentElement.style.setProperty("--consent-h", open ? bar.offsetHeight + "px" : "0px");
  }
  if (bar) {
    new MutationObserver(syncConsentSpace).observe(bar, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", syncConsentSpace);
  }
  function showConsentBar() {
    if (bar && !storedChoice) bar.classList.add("is-open");
  }
  if (document.documentElement.classList.contains("intro-on") && !window.__fvIntroDone) {
    window.addEventListener("fv-intro-done", showConsentBar);
  } else {
    showConsentBar();
  }

  var returnFocus = null;
  var barWasOpen = false;

  function setChoice(choice) {
    storedChoice = choice;
    try { localStorage.setItem("fv-consent", choice); } catch (err) {}
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: choice === "granted" ? "granted" : "denied"
      });
    }
    if (choice === "granted" && typeof window.fvLoadGA === "function") window.fvLoadGA();
    barWasOpen = false;
    if (bar) bar.classList.remove("is-open");
    closePanel(false);
  }

  function focusable(root) {
    return Array.prototype.filter.call(
      root.querySelectorAll("a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])"),
      function (el) { return el.offsetParent !== null || el === document.activeElement; }
    );
  }

  function openPanel(trigger) {
    if (!panel) return;
    returnFocus = trigger || document.activeElement;
    barWasOpen = !!(bar && bar.classList.contains("is-open"));
    if (bar) bar.classList.remove("is-open");
    panel.hidden = false;
    document.body.classList.add("fv-privacy-open");
    window.requestAnimationFrame(function () {
      panel.classList.add("is-shown");
    });
    var closeBtn = panel.querySelector(".fv-privacy__close");
    if (closeBtn) closeBtn.focus();
  }

  function closePanel(restoreFocus) {
    if (!panel || panel.hidden) {
      if (restoreFocus && returnFocus) returnFocus.focus();
      return;
    }
    panel.classList.remove("is-shown");
    var finish = function () {
      panel.hidden = true;
      document.body.classList.remove("fv-privacy-open");
      if (barWasOpen && bar) bar.classList.add("is-open");
      barWasOpen = false;
      if (restoreFocus && returnFocus) returnFocus.focus();
    };
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) finish();
    else window.setTimeout(finish, 380);
  }

  document.addEventListener("click", function (event) {
    var choiceBtn = event.target.closest("button[data-c]");
    if (choiceBtn && ((bar && bar.contains(choiceBtn)) || (panel && panel.contains(choiceBtn)))) {
      setChoice(choiceBtn.getAttribute("data-c"));
      return;
    }

    var privacyLink = event.target.closest("a[href]");
    if (privacyLink && panel) {
      var path = privacyLink.pathname || "";
      if (/\/privacidade\/?$/.test(path)) {
        event.preventDefault();
        openPanel(privacyLink);
        return;
      }
    }

    if (event.target.closest("[data-privacy-close]")) {
      closePanel(true);
      return;
    }

    var opener = event.target.closest("[data-consent-open]");
    if (opener && bar) {
      event.preventDefault();
      if (panel && !panel.hidden) closePanel(false);
      bar.classList.add("is-open");
      var first = bar.querySelector("button");
      if (first) first.focus();
      return;
    }

    var link = event.target.closest("a[href*='wa.me']");
    if (!link || typeof window.gtag !== "function") return;
    var product = link.getAttribute("data-wa-product");
    var params = {};
    if (product) params.product_name = product;
    window.gtag("event", "whatsapp_click", params);
  });

  document.addEventListener("keydown", function (event) {
    if (!panel || panel.hidden) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      closePanel(true);
      return;
    }
    if (event.key !== "Tab") return;
    var items = focusable(panel);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, true);

  (function initFaq() {
    var items = document.querySelectorAll(".faq-item");
    if (!items.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function bind() {
      if (typeof gsap === "undefined") return;
      Array.prototype.forEach.call(items, function (details) {
        var summary = details.querySelector("summary");
        var panel = details.querySelector(".faq-panel");
        if (!summary || !panel) return;
        summary.addEventListener("click", function (event) {
          event.preventDefault();
          var state = details.getAttribute("data-state") || (details.open ? "open" : "closed");
          gsap.killTweensOf(panel);
          if (state === "open" || state === "opening") {
            details.setAttribute("data-state", "closing");
            gsap.to(panel, {
              height: 0,
              autoAlpha: 0,
              y: -6,
              duration: 0.34,
              ease: "power2.in",
              overwrite: true,
              onComplete: function () {
                details.open = false;
                details.setAttribute("data-state", "closed");
                gsap.set(panel, { clearProps: "height,opacity,visibility,transform" });
              }
            });
            return;
          }
          details.open = true;
          details.setAttribute("data-state", "opening");
          var tween = {
            height: "auto",
            autoAlpha: 1,
            y: 0,
            duration: 0.45,
            ease: "power2.out",
            overwrite: true,
            onComplete: function () {
              details.setAttribute("data-state", "open");
              gsap.set(panel, { clearProps: "height" });
            }
          };
          if (state === "closing") {
            gsap.to(panel, tween);
            return;
          }
          gsap.fromTo(panel, { height: 0, autoAlpha: 0, y: 10 }, tween);
        });
      });
    }

    var script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js";
    script.onload = bind;
    document.head.appendChild(script);
  })();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  var nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;

  document.documentElement.classList.add("js");

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });

  nodes.forEach(function (node) { observer.observe(node); });
})();

// ── Typeform-style feedback pager ───────────────────────────────────────
(function () {
  var pager = document.getElementById("tf-pager");
  if (!pager) return;

  var screens = Array.prototype.slice.call(pager.querySelectorAll(".tf-screen"));
  if (!screens.length) return;

  var progressFill = document.getElementById("tf-progress-fill");
  var progressBar  = document.getElementById("tf-progress");
  var navEl        = document.getElementById("tf-nav");
  var navUp        = document.getElementById("tf-nav-up");
  var navDown      = document.getElementById("tf-nav-down");
  var current      = 0;

  // Count screens that carry a data-question attribute (for progress %)
  var questionCount = screens.filter(function (s) {
    return s.dataset.question;
  }).length;

  // ── Helpers ────────────────────────────────────────────────

  function getProgress(idx) {
    var n = 0;
    for (var i = 0; i <= idx; i++) {
      if (screens[i] && screens[i].dataset.question) n++;
    }
    if (!questionCount) return 0;
    return Math.min(100, Math.round((n / questionCount) * 100));
  }

  function showError(screen, msg) {
    var el = screen.querySelector(".tf-error");
    if (el) el.textContent = msg;
  }

  function clearError(screen) {
    var el = screen.querySelector(".tf-error");
    if (el) el.textContent = "";
  }

  function normalizarWhatsapp(valor) {
    var bruto = String(valor || "").trim();
    if (!bruto) return "";
    if (bruto.length > 40) return null;
    var digitos = bruto.replace(/\D/g, "");
    if (digitos.indexOf("00") === 0) digitos = digitos.slice(2);
    if (digitos.charAt(0) === "0" && digitos.length >= 11 && digitos.length <= 14) {
      digitos = digitos.slice(1);
    }
    if (digitos.indexOf("55") === 0 && (digitos.length === 12 || digitos.length === 13)) {
      digitos = digitos.slice(2);
    }
    if (!/^[1-9][1-9]\d{8,9}$/.test(digitos)) return null;
    return "55" + digitos;
  }

  function emailValido(valor) {
    var email = String(valor || "").trim();
    if (!email) return true;
    if (email.length > 254) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function lerCampo(screen, nome) {
    var campo = screen.querySelector("[name=\"" + nome + "\"]");
    return campo ? String(campo.value || "").trim() : "";
  }

  function marcarContato(screen, invalido) {
    ["nome_completo", "whatsapp", "email"].forEach(function (nome) {
      var campo = screen.querySelector("[name=\"" + nome + "\"]");
      if (!campo) return;
      if (invalido && invalido[nome]) campo.setAttribute("aria-invalid", "true");
      else campo.removeAttribute("aria-invalid");
    });
  }

  function validarContato(screen) {
    var nome = lerCampo(screen, "nome_completo");
    var zap = lerCampo(screen, "whatsapp");
    var email = lerCampo(screen, "email");
    var invalido = {};
    if (nome.length > 160) {
      invalido.nome_completo = true;
      marcarContato(screen, invalido);
      showError(screen, "O nome ficou longo demais. Encurta um pouco.");
      return false;
    }
    if (zap && normalizarWhatsapp(zap) === null) {
      invalido.whatsapp = true;
      marcarContato(screen, invalido);
      showError(screen, "Confere o WhatsApp. Pode ser com DDD, com ou sem o +55.");
      return false;
    }
    if (email && !emailValido(email)) {
      invalido.email = true;
      marcarContato(screen, invalido);
      showError(screen, "Confere o e-mail.");
      return false;
    }
    if (!zap && !email) {
      invalido.whatsapp = true;
      invalido.email = true;
      marcarContato(screen, invalido);
      showError(screen, "Deixa um WhatsApp ou um e-mail. Pode ser só um dos dois.");
      return false;
    }
    marcarContato(screen, null);
    clearError(screen);
    return true;
  }

  function validate(idx) {
    var screen = screens[idx];
    if (screen && screen.dataset.contato === "1") return validarContato(screen);
    var required = screen && screen.dataset.screenRequired;
    if (!required) return true;
    // Support both plain names and array-notation names (e.g. "vela[]")
    var checked = screen.querySelector('[name="' + required + '"]:checked');
    if (checked) { clearError(screen); return true; }
    showError(screen, "Por favor, escolha uma opção para continuar.");
    return false;
  }

  // Resolve the next screen index, honoring skip-unless conditions
  function nextIdx(from) {
    var idx = from + 1;
    if (idx >= screens.length) return from; // already at end
    var skipUnless = screens[idx] && screens[idx].dataset.skipUnless;
    if (skipUnless) {
      var parts = skipUnless.split("=");
      var el = document.querySelector("[name=\"" + parts[0] + "\"]:checked");
      if (!el || el.value !== parts[1]) {
        // Skip that conditional screen
        idx = idx + 1 < screens.length ? idx + 1 : from;
      }
    }
    return idx;
  }

  // Resolve the previous screen index, honoring skip-unless conditions
  function prevIdx(from) {
    var idx = from - 1;
    if (idx < 0) return 0;
    var skipUnless = screens[idx] && screens[idx].dataset.skipUnless;
    if (skipUnless) {
      var parts = skipUnless.split("=");
      var el = document.querySelector("[name=\"" + parts[0] + "\"]:checked");
      if (!el || el.value !== parts[1]) {
        idx = idx - 1 >= 0 ? idx - 1 : 0;
      }
    }
    return idx;
  }

  // ── goTo ───────────────────────────────────────────────────

  function goTo(idx, skipFocus) {
    if (idx < 0 || idx >= screens.length) return;

    screens.forEach(function (s, i) {
      s.classList.remove("is-current", "is-past");
      s.setAttribute("aria-hidden", "true");
      if (i < idx) s.classList.add("is-past");
    });

    screens[idx].classList.add("is-current");
    screens[idx].removeAttribute("aria-hidden");
    screens[idx].scrollTop = 0;
    current = idx;

    // Progress bar
    if (progressFill) {
      progressFill.style.width = getProgress(idx) + "%";
    }

    // Nav button states
    if (navUp)   navUp.disabled   = (idx === 0);
    if (navDown) navDown.disabled = (idx === screens.length - 1);

    // Focus management (after transition)
    if (!skipFocus) {
      window.setTimeout(function () {
        var focus = screens[idx].querySelector("[tabindex=\"-1\"]");
        if (focus) focus.focus({ preventScroll: true });
      }, 320);
    }
  }

  function next() {
    if (!validate(current)) return;
    var n = nextIdx(current);
    if (n !== current) goTo(n);
  }

  function prev() {
    var p = prevIdx(current);
    if (p !== current) goTo(p);
  }

  // ── Activate ───────────────────────────────────────────────

  // Mark all screens aria-hidden; go to 0 without transition flash
  screens.forEach(function (s) { s.setAttribute("aria-hidden", "true"); });

  // Screen 0 is already at translateY(0) via CSS :first-child rule.
  // Apply is-current without triggering a transition.
  pager.classList.add("no-transition");
  goTo(0, true);
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      pager.classList.remove("no-transition");
    });
  });

  // Show progress bar and nav arrows
  if (progressBar)  progressBar.classList.add("is-active");
  if (navEl) navEl.classList.add("is-active");
  if (navEl) navEl.removeAttribute("aria-hidden");

  // ── Event listeners ────────────────────────────────────────

  // Arrow nav buttons
  if (navUp)   navUp.addEventListener("click",   prev);
  if (navDown) navDown.addEventListener("click",  next);

  // Global keyboard shortcuts
  document.addEventListener("keydown", function (e) {
    // Don't intercept when focus is in a textarea
    var tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
    if (tag === "textarea") return;
    // Don't intercept submit button Enter
    if (tag === "button" && e.key === "Enter") return;

    if (e.key === "Enter") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      prev();
    } else if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Letter keys select/toggle choices on current screen
      var screen = screens[current];
      if (!screen) return;
      var choices = screen.querySelectorAll(".tf-choice");
      if (!choices.length) return;
      var letterIdx = e.key.toUpperCase().charCodeAt(0) - 65;
      if (letterIdx >= 0 && choices[letterIdx]) {
        var inp = choices[letterIdx].querySelector("input[type=\"checkbox\"], input[type=\"radio\"]");
        if (inp) {
          e.preventDefault();
          if (inp.type === "checkbox") {
            inp.checked = !inp.checked;
          } else if (!inp.checked) {
            inp.checked = true;
          }
          inp.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    }
  });

  pager.addEventListener("input", function (e) {
    var screen = e.target.closest(".tf-screen");
    if (!screen || screen.dataset.contato !== "1") return;
    clearError(screen);
    marcarContato(screen, null);
  });

  // Auto-advance on single-choice selection (radios)
  pager.addEventListener("change", function (e) {
    if (e.target.type !== "radio") return;
    var screen = e.target.closest(".tf-screen");
    if (!screen) return;
    clearError(screen);
    // Auto-advance after 480 ms (Typeform-style)
    window.setTimeout(function () {
      if (screens[current] !== screen) return; // user already moved
      if (!validate(current)) return;
      next();
    }, 480);
  });

  // OK / Skip / Start button clicks
  pager.addEventListener("click", function (e) {
    if (e.target.closest("[data-tf-next]")) {
      e.preventDefault();
      next();
      return;
    }
    if (e.target.closest("[data-tf-start]")) {
      e.preventDefault();
      next();
    }
  });

  // Envio para a função enviar-feedback. Sem JS, o browser posta o form.
  var form = pager.querySelector("form");
  var enviando = false;

  function destinoObrigado() {
    return (form && form.getAttribute("data-obrigado")) || "/feedback/obrigado/";
  }

  function fraseErro(codigo) {
    if (codigo === "taxa") return "Muitas respostas seguidas. Espere um pouco e tente de novo.";
    if (codigo === "longo") return "Um dos textos passou do limite. Encurta um pouco e tenta de novo.";
    if (codigo === "invalido") return "Confira as respostas e tente de novo.";
    return "Não consegui enviar agora. Tente de novo em instantes.";
  }

  function mostrarErroEnvio(msg) {
    var el = document.getElementById("tf-error-envio");
    if (el) el.textContent = msg;
    var botao = form.querySelector(".tf-submit");
    if (botao) {
      botao.disabled = false;
      botao.removeAttribute("aria-busy");
      botao.textContent = "Enviar";
    }
    enviando = false;
  }

  function valorCampo(nome) {
    var campo = form.elements.namedItem(nome);
    return campo && "value" in campo ? campo.value : "";
  }

  function aceitaContato() {
    var novidades = form.querySelector("[name=\"novidades\"]:checked");
    return Boolean(novidades && novidades.value === "Sim");
  }

  function enviarFeedback() {
    if (!form || enviando) return;
    var bot = form.querySelector("[name=\"bot-field\"]");
    if (bot && bot.value) {
      window.location.href = destinoObrigado();
      return;
    }
    if (aceitaContato()) {
      var telaContato = null;
      var idxContato = -1;
      screens.forEach(function (screen, idx) {
        if (screen.dataset.contato === "1") {
          telaContato = screen;
          idxContato = idx;
        }
      });
      if (telaContato && !validarContato(telaContato)) {
        goTo(idxContato);
        return;
      }
    }
    var velas = [];
    Array.prototype.forEach.call(form.querySelectorAll("[name=\"vela[]\"]:checked"), function (input) {
      velas.push(input.value);
    });
    var nota = form.querySelector("[name=\"nota\"]:checked");
    var compartilhar = form.querySelector("[name=\"compartilhar\"]:checked");
    var novidades = form.querySelector("[name=\"novidades\"]:checked");
    var corpo = {
      candles: velas,
      nota: nota ? nota.value : "",
      sensacao: valorCampo("sensacao"),
      mudaria: valorCampo("mudaria"),
      depoimento: valorCampo("depoimento"),
      compartilhar: compartilhar ? compartilhar.value : "",
      novidades: novidades ? novidades.value : "",
      nome_completo: aceitaContato() ? valorCampo("nome_completo").trim() : "",
      whatsapp: aceitaContato() ? valorCampo("whatsapp").trim() : "",
      email: aceitaContato() ? valorCampo("email").trim() : ""
    };
    var botao = form.querySelector(".tf-submit");
    enviando = true;
    if (botao) {
      botao.disabled = true;
      botao.setAttribute("aria-busy", "true");
      botao.textContent = "Enviando…";
    }
    var erroEl = document.getElementById("tf-error-envio");
    if (erroEl) erroEl.textContent = "";
    var chave = form.getAttribute("data-supabase-key") || "";
    fetch(form.action, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        apikey: chave
      },
      body: JSON.stringify(corpo)
    }).then(function (res) {
      return res.json().then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      }).catch(function () {
        return { ok: false, status: res.status, data: null };
      });
    }).then(function (res) {
      if (res.ok && res.data && res.data.ok === true) {
        window.location.href = destinoObrigado();
        return;
      }
      var codigo = res.data && res.data.erro;
      if (res.status === 429) codigo = "taxa";
      mostrarErroEnvio(fraseErro(codigo));
    }).catch(function () {
      mostrarErroEnvio(fraseErro("rede"));
    });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      enviarFeedback();
    });
  }

})();

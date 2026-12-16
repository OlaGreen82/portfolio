(function () {
  "use strict";

  var C = window.SITE_CONTENT;
  var S = C.shared;
  var LANGS = ["en", "he"];
  var STORAGE_KEY = "portfolio-lang";
  var activeFilter = null;

  // ---- helpers -------------------------------------------------------------

  function get(obj, path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, obj);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  function readStoredLang() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function storeLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  }

  function initialLang() {
    var fromUrl = new URLSearchParams(location.search).get("lang");
    if (LANGS.indexOf(fromUrl) !== -1) return fromUrl;
    var stored = readStoredLang();
    if (LANGS.indexOf(stored) !== -1) return stored;
    return /^he|^iw/i.test(navigator.language || "") ? "he" : "en";
  }

  // ---- rendering -----------------------------------------------------------

  // "plain *highlighted* plain" -> text nodes plus <span class="highlight">
  function setHighlighted(node, text) {
    node.textContent = "";
    text.split("*").forEach(function (part, i) {
      if (!part) return;
      node.appendChild(i % 2 ? el("span", "highlight", part) : document.createTextNode(part));
    });
  }

  function renderStatic(T) {
    each("[data-t]", function (node) {
      var value = get(T, node.getAttribute("data-t"));
      if (typeof value !== "string") return;
      if (node.hasAttribute("data-highlight")) setHighlighted(node, value);
      else node.textContent = value;
    });
  }

  function renderLinks(T) {
    var wa = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(T.whatsappMessage);
    each(".js-whatsapp", function (a) { a.href = wa; });
    each(".js-email", function (a) { a.href = "mailto:" + S.email; });
    each(".js-linkedin", function (a) { a.href = S.linkedin; });
    each(".js-cv", function (a) {
      a.href = S.cvUrl;
      a.hidden = !S.cvUrl || S.cvUrl === "#";
    });
    var img = document.querySelector(".js-portrait");
    img.src = S.portrait;
    img.alt = T.name;
    document.querySelector(".js-year").textContent = new Date().getFullYear();
  }

  function renderClients() {
    var track = document.querySelector(".js-clients");
    track.textContent = "";
    // Two copies so the marquee loops seamlessly; the second is hidden from screen readers.
    [false, true].forEach(function (isCopy) {
      var list = el("ul", "client-list");
      if (isCopy) list.setAttribute("aria-hidden", "true");
      S.clients.forEach(function (c) {
        var li = el("li", "client");
        if (c.logo) {
          var img = el("img");
          img.src = c.logo;
          img.alt = isCopy ? "" : c.name;
          img.loading = "lazy";
          li.appendChild(img);
        } else {
          li.textContent = c.name;
        }
        list.appendChild(li);
      });
      track.appendChild(list);
    });
  }

  // Enlarged picture on top of the project dialog; closes with the X, Esc or a click outside.
  function openLightbox(src, closeLabel) {
    var box = document.querySelector(".lightbox");
    if (!box) {
      box = el("dialog", "lightbox");
      box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
      document.body.appendChild(box);
    }
    box.textContent = "";
    var x = el("button", "modal-close lightbox-close", "×");
    x.type = "button";
    x.setAttribute("aria-label", closeLabel);
    x.addEventListener("click", function () { box.close(); });
    var img = el("img");
    img.src = src;
    img.alt = "";
    box.appendChild(x);
    box.appendChild(img);
    box.showModal();
    x.focus();
  }

  // Project detail dialog: full text plus every screen from the case study.
  function openProject(P, p) {
    var dlg = document.querySelector(".project-modal");
    if (!dlg) {
      dlg = el("dialog", "project-modal");
      // A click on the backdrop (the dialog element itself) closes it.
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", function () { document.body.classList.remove("modal-open"); });
      document.body.appendChild(dlg);
    }
    dlg.textContent = "";
    dlg.setAttribute("aria-label", p.title);

    var closeBtn = el("button", "modal-close", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", P.close);
    closeBtn.addEventListener("click", function () { dlg.close(); });
    dlg.appendChild(closeBtn);

    var inner = el("div", "modal-body");
    inner.appendChild(el("span", "tag", p.category));
    inner.appendChild(el("h3", "modal-title", p.title));
    inner.appendChild(el("p", "modal-lead", p.summary));

    var cols = el("div", "modal-columns");
    ["challenge", "solution", "role", "result"].forEach(function (key) {
      if (!p.details[key]) return;
      var sec = el("section", "modal-section");
      sec.appendChild(el("h4", null, P.labels[key]));
      sec.appendChild(el("p", null, p.details[key]));
      cols.appendChild(sec);
    });
    inner.appendChild(cols);

    if (p.video) {
      var vsec = el("section", "modal-section");
      var video = el("video", "modal-video");
      video.src = p.video;
      if (p.image) video.poster = p.image;
      video.controls = true;
      video.preload = "metadata";
      video.playsInline = true;
      vsec.appendChild(video);
      inner.appendChild(vsec);
    }

    if (p.gallery && p.gallery.length) {
      var gal = el("section", "modal-section");
      var grid = el("div", "modal-gallery");
      p.gallery.forEach(function (src) {
        var img = el("img");
        img.src = src;
        img.alt = "";
        img.loading = "lazy";
        img.tabIndex = 0;
        img.setAttribute("role", "button");
        img.addEventListener("click", function () { openLightbox(src, P.close); });
        img.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(src, P.close); }
        });
        grid.appendChild(img);
      });
      gal.appendChild(grid);
      inner.appendChild(gal);
    }

    dlg.appendChild(inner);
    document.body.classList.add("modal-open");
    dlg.showModal();
    dlg.scrollTop = 0;
  }

  function renderProjects(T) {
    var P = T.projects;
    var categories = [];
    P.items.forEach(function (p) {
      if (categories.indexOf(p.category) === -1) categories.push(p.category);
    });
    if (categories.indexOf(activeFilter) === -1) activeFilter = null;

    var filters = document.querySelector(".js-filters");
    filters.textContent = "";
    [null].concat(categories).forEach(function (cat) {
      var b = el("button", "filter", cat || P.all);
      b.type = "button";
      b.setAttribute("aria-pressed", String(cat === activeFilter));
      b.addEventListener("click", function () {
        activeFilter = cat;
        renderProjects(T);
      });
      filters.appendChild(b);
    });

    var grid = document.querySelector(".js-projects");
    grid.textContent = "";
    P.items.forEach(function (p, i) {
      if (activeFilter && p.category !== activeFilter) return;
      var card = el(p.link ? "a" : "article", "project-card");
      if (p.link) { card.href = p.link; card.target = "_blank"; card.rel = "noopener"; }
      if (p.details) {
        card.classList.add("is-clickable");
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.addEventListener("click", function () { openProject(P, p); });
        card.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProject(P, p); }
        });
      }

      var media = el("div", "project-media tone-" + (i % 4));
      if (p.image) {
        var img = el("img");
        img.src = p.image;
        img.alt = "";
        img.loading = "lazy";
        media.appendChild(img);
      } else {
        media.appendChild(el("span", "project-initial", p.category.charAt(0)));
      }
      card.appendChild(media);

      var body = el("div", "project-body");
      body.appendChild(el("span", "tag", p.category));
      body.appendChild(el("h3", null, p.title));
      body.appendChild(el("p", null, p.summary));
      if (p.details) body.appendChild(el("span", "project-more", P.more));
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderAbout(T) {
    var box = document.querySelector(".js-about");
    box.textContent = "";
    // "*bold*" parts of a paragraph render as <strong>
    T.about.paragraphs.forEach(function (text) {
      var para = el("p");
      text.split("*").forEach(function (part, i) {
        if (part) para.appendChild(i % 2 ? el("strong", null, part) : document.createTextNode(part));
      });
      box.appendChild(para);
    });
    // optional "past / present / future" list with colour-highlighted labels
    if (T.about.timeline) {
      if (T.about.moreTitle) box.appendChild(el("p", "about-more", T.about.moreTitle));
      var list = el("ul", "about-timeline");
      T.about.timeline.forEach(function (item) {
        var li = el("li");
        li.appendChild(el("span", "timeline-label", item.label + ":"));
        li.appendChild(document.createTextNode(" " + item.text));
        list.appendChild(li);
      });
      box.appendChild(list);
    }
  }

  function render(lang) {
    var T = C[lang];
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "he" ? "rtl" : "ltr";
    document.title = T.meta.title;
    document.querySelector('meta[name="description"]').content = T.meta.description;

    var toggle = document.querySelector(".lang-toggle");
    toggle.lang = lang === "he" ? "en" : "he";
    toggle.setAttribute("aria-label", T.langToggleLabel);
    toggle.onclick = function () { setLang(lang === "he" ? "en" : "he"); };

    renderStatic(T);
    renderLinks(T);
    renderClients();
    renderProjects(T);
    renderAbout(T);
    observeReveals();
  }

  function setLang(lang) {
    storeLang(lang);
    render(lang);
  }

  // ---- behaviour -----------------------------------------------------------

  var observer = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            observer.unobserve(e.target);
          }
        });
      }, { rootMargin: "0px 0px -10% 0px" })
    : null;

  function observeReveals() {
    each(".reveal:not(.is-visible)", function (node) {
      if (observer) observer.observe(node); else node.classList.add("is-visible");
    });
  }

  function initMenu() {
    var btn = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    function close() {
      btn.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    }
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  // Drives the intro -> About panel transition (--intro-p, 0..1) and keeps the
  // header hidden while only the name is on screen.
  function initScroll() {
    var root = document.documentElement;
    var header = document.querySelector(".site-header");
    var intro = document.querySelector(".intro");
    var queued = false;

    function update() {
      queued = false;
      var h = intro.offsetHeight || window.innerHeight;
      var y = window.scrollY;
      root.style.setProperty("--intro-p", Math.min(1, Math.max(0, y / h)).toFixed(3));
      header.classList.toggle("is-hidden", y < h * 0.5);
      header.classList.toggle("is-scrolled", y > h * 0.5);
    }
    function queue() {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  }

  document.documentElement.classList.add("js");
  initMenu();
  initScroll();
  render(initialLang());
})();

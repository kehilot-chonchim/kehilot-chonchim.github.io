(function () {
  "use strict";

  function svg(p) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
  }
  var ICON = {
    folder: svg('<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>'),
    file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    video: svg('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>'),
    slides: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>'),
    form: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'),
    download: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    person: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
    image: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>')
  };
  var state = { data: null, cat: "all", type: "all", q: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || "").trim();
    return /^(https?:\/\/|materials\/|\.\/materials\/)/i.test(u) ? u : "#";
  }
  function attrs(o) {
    return Object.keys(o).map(function (k) { return o[k] === "" || o[k] == null ? "" : " data-" + k + '="' + esc(o[k]) + '"'; }).join("");
  }
  var KIND_BY_EXT = {
    jpg: "image", jpeg: "image", png: "image", gif: "image", webp: "image",
    mp4: "video", webm: "video", mov: "video", m4v: "video", mp3: "audio", m4a: "audio", wav: "audio",
    pdf: "pdf", ppt: "office", pptx: "office", pps: "office", ppsx: "office",
    doc: "office", docx: "office", xls: "office", xlsx: "office"
  };
  function isLocal(u) { return /^(\.\/)?materials\//i.test(String(u || "").trim()); }
  function baseName(u) { return String(u || "").split(/[?#]/)[0].split("/").pop(); }
  function stemOf(u) { return baseName(u).replace(/\.[^.]+$/, ""); }
  function extOf(u) { var m = String(u || "").split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i); return m ? m[1].toLowerCase() : ""; }
  function viewKind(u) { return isLocal(u) ? (KIND_BY_EXT[extOf(u)] || "") : ""; }
  function absUrl(u) { try { return new URL(u, location.href).href; } catch (e) { return u; } }
  function officeUrl(u, embed) {
    return "https://view.officeapps.live.com/op/" + (embed ? "embed" : "view") + ".aspx?src=" + encodeURIComponent(absUrl(u));
  }
  /* A viewing copy is used only when it sits in materials/view/ and carries the file's own name. */
  function copyOf(l) {
    var c = String(l.copy || "").trim();
    return c && /^(\.\/)?materials\/view\//i.test(c) && stemOf(c) === stemOf(l.url) && /\.(pdf|html)$/i.test(c) ? c : "";
  }
  /* Files kept in Google Drive and similar services, shown inside the page. */
  function webView(u) {
    var s = String(u || "").trim(), m;
    if ((m = s.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})/)))
      return { src: "https://drive.google.com/file/d/" + m[1] + "/preview", file: "https://drive.google.com/uc?export=download&id=" + m[1] };
    if ((m = s.match(/^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]{10,})/)))
      return { src: "https://drive.google.com/embeddedfolderview?id=" + m[1] + "#grid", file: "", folder: true };
    if ((m = s.match(/^https:\/\/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([\w-]{10,})/))) {
      if (/[?&]rtpof=true/.test(s) || m[2].length < 40)
        return { src: "https://drive.google.com/file/d/" + m[2] + "/preview", file: "https://drive.google.com/uc?export=download&id=" + m[2] };
      var exp = { document: "export?format=docx", presentation: "export/pptx", spreadsheets: "export?format=xlsx" }[m[1]];
      return { src: "https://docs.google.com/" + m[1] + "/d/" + m[2] + "/preview", file: "https://docs.google.com/" + m[1] + "/d/" + m[2] + "/" + exp };
    }
    if ((m = s.match(/^https:\/\/docs\.google\.com\/forms\/d\/e\/([\w-]+)\/viewform/)))
      return { src: "https://docs.google.com/forms/d/e/" + m[1] + "/viewform?embedded=true", file: "" };
    if ((m = s.match(/^https:\/\/www\.canva\.com\/design\/([\w-]+)\/([\w-]+)\/view/)))
      return { src: "https://www.canva.com/design/" + m[1] + "/" + m[2] + "/view?embed", file: "" };
    if ((m = s.match(/^https:\/\/padlet\.com\/[^\/?#]+\/(?:[^\/?#]*-)?([a-z0-9]{12,})(?:[\/?#]|$)/i)))
      return { src: "https://padlet.com/embed/" + m[1], file: "" };
    if (/^https:\/\/[^?#]+\.pdf(?:[?#]|$)/i.test(s))
      return { src: "https://docs.google.com/viewer?embedded=true&url=" + encodeURIComponent(s), file: s };
    return null;
  }
  function fileName(it, l, many) {
    var m = String(l.url).match(/\.([a-z0-9]+)$/i);
    var base = String(it.title || "") + (many && l.label ? " – " + l.label : "");
    base = base.replace(/[\\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "file";
    return m ? base + "." + m[1].toLowerCase() : base;
  }
  function $(id) { return document.getElementById(id); }

  function catById(id) {
    var c = state.data.categories.filter(function (x) { return x.id === id; })[0];
    return c || { id: id, name: "ללא תחום", icon: "•", color: "#9a8c7a" };
  }

  /* Search: ignores niqqud, quotes and final letters, and finds singular, plural and prefixed forms. */
  var FINAL = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };
  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\u05BE\-–—\/]/g, " ")
      .replace(/[\u0591-\u05C7]/g, "")
      .replace(/[״"׳'`´]/g, "")
      .replace(/[ךםןףץ]/g, function (c) { return FINAL[c]; })
      .replace(/[^\u05D0-\u05EAa-z0-9\s]/gi, " ")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }
  function forms(w) {
    var out = [w], bases = [w];
    if (w.length > 3 && "הובלמשכ".indexOf(w.charAt(0)) !== -1) bases.push(w.slice(1));
    bases.forEach(function (b) {
      out.push(b);
      if (b.length > 5 && /יות$/.test(b)) out.push(b.slice(0, -3));
      if (b.length > 4 && /(ות|ימ)$/.test(b)) out.push(b.slice(0, -2));
      if (b.length > 3 && /[הת]$/.test(b)) out.push(b.slice(0, -1));
    });
    return out.filter(function (x, i) { return (i === 0 || x.length >= 3) && out.indexOf(x) === i; });
  }
  function haystack(item) {
    if (item._hay == null) {
      item._hay = norm([item.title, item.subtitle, item.presenter, item.type, item.event, item.body, catById(item.category).name]
        .concat((item.links || []).map(function (l) { return l && l.label; })).join(" "));
    }
    return item._hay;
  }
  function matches(item) {
    if (state.cat !== "all" && item.category !== state.cat) return false;
    if (state.type !== "all" && item.type !== state.type) return false;
    if (state.q) {
      var hay = haystack(item), padded = " " + hay + " ", words = norm(state.q).split(" ").filter(Boolean);
      for (var i = 0; i < words.length; i++) {
        /* very short words, like an abbreviation, must match a whole word */
        if (!forms(words[i]).some(function (f) { return f.length <= 2 ? padded.indexOf(" " + f + " ") !== -1 : hay.indexOf(f) !== -1; })) return false;
      }
    }
    return true;
  }

  function renderCats() {
    var counts = {};
    state.data.items.forEach(function (it) { counts[it.category] = (counts[it.category] || 0) + 1; });
    $("cats").innerHTML = state.data.categories.map(function (c) {
      var n = counts[c.id] || 0;
      return '<button class="cat' + (state.cat === c.id ? " selected" : "") + '" style="--c:' + esc(c.color) + '" data-cat="' + esc(c.id) + '">' +
        '<span class="tab"><span class="ico" aria-hidden="true">' + esc(c.icon) + '</span><span class="count">' + (n ? n + " פריטים" : "בקרוב") + "</span></span>" +
        "<h3>" + esc(c.name) + "</h3><p>" + esc(c.description) + "</p></button>";
    }).join("");
  }

  function renderFilters() {
    var types = [];
    state.data.items.forEach(function (it) { if (it.type && types.indexOf(it.type) === -1) types.push(it.type); });
    var html = state.q ? '<button class="chip on" data-clear-q>חיפוש: ' + esc(state.q) + " ✕</button>" : "";
    html += '<button class="chip' + (state.cat === "all" && !state.q ? " on" : "") + '" data-cat="all">כל התחומים</button>';
    if (state.cat !== "all") html += '<button class="chip on" data-cat="all">' + esc(catById(state.cat).name) + " ✕</button>";
    html += '<span style="width:12px"></span>';
    html += '<select class="chip" id="type-filter"><option value="all">כל הסוגים</option>' +
      types.sort().map(function (t) { return '<option' + (state.type === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>";
    $("filters").innerHTML = html;
  }

  function dlButton(href, label, name) {
    var local = isLocal(href);
    return '<a class="btn ghost dl" href="' + esc(href) + '"' + (local ? ' download="' + esc(name) + '"' : ' target="_blank" rel="noopener"') +
      ' title="הורדה" aria-label="הורדה: ' + esc(label) + '">' + ICON.download + "</a>";
  }

  function linkButtons(it, l, i, links, localCount) {
    var url = safeUrl(l.url), cls = "btn" + (i > 0 ? " ghost" : "");
    var text = (ICON[l.kind] || ICON.link) + esc(l.label || "לפתיחה");
    var title = it.title + (links.length > 1 && l.label ? " – " + l.label : "");
    if (!isLocal(l.url)) {
      var w = webView(url);
      if (!w) return '<a class="' + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + text + "</a>";
      return '<a class="' + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener"' +
        attrs({ view: "frame", src: w.src, file: w.file, open: url, title: title }) + ">" + text + "</a>" +
        (w.file ? dlButton(w.file, l.label || it.title, "") : "");
    }
    var name = fileName(it, l, localCount > 1);
    var kind = viewKind(l.url), copy = copyOf(l);
    var o = { view: kind, src: url, file: url, name: name, title: title, open: url };
    if (kind === "office") {
      var light = l.view && isLocal(l.view) && baseName(l.view) === baseName(l.url) ? safeUrl(l.view) : url;
      o.office = officeUrl(light, false);
      o.src = light;
      o.open = o.office;
    }
    if (copy) {
      o.view = /\.html$/i.test(copy) ? "page" : "pdf";
      o.src = safeUrl(copy);
      o.open = o.src;
      o.orig = url;
      o.size = l.size || "";
      o.otype = kind;
    }
    if (o.view === "pdf" && !copy && l.pages) {
      var folder = "/" + stemOf(l.url) + "/";
      var pages = l.pages.filter(function (p) { return isLocal(p) && p.indexOf(folder) !== -1; });
      if (pages.length && pages.length === l.pages.length) o.pages = pages.map(safeUrl).join("|");
    }
    if (!o.view) o = {};
    return '<a class="' + cls + '" href="' + esc(o.open || url) + '" target="_blank" rel="noopener"' + attrs(o) + ">" + text + "</a>" +
      dlButton(url, l.label || it.title, name);
  }

  function renderItems() {
    var list = state.data.items.filter(matches);
    $("materials-title").textContent = state.q ? "תוצאות החיפוש" : state.cat === "all" ? "כל החומרים" : catById(state.cat).name;
    showHint(list.length);
    placeResults();
    $("materials-count").textContent = list.length ? list.length + " פריטים" : "";

    if (!list.length) {
      var c = state.cat !== "all" ? catById(state.cat) : null;
      $("items").innerHTML = '<div class="empty"><div class="big">' + (c ? esc(c.icon) : "") + "</div>" +
        (state.q ? "<p>לא נמצאו חומרים שמתאימים לחיפוש.</p>"
          : "<p><strong>עדיין אין כאן חומרים.</strong><br>זה המקום לפעילויות, מצגות ורעיונות בתחום הזה. יש לכם משהו לשתף? נשמח לקבל.</p>") +
        "</div>";
      return;
    }

    $("items").innerHTML = list.map(function (it) {
      var c = catById(it.category);
      var links = (it.links || []).filter(function (l) { return l && l.url; });
      var localCount = links.filter(function (l) { return isLocal(l.url); }).length;
      var actions = links.length
        ? links.map(function (l, i) { return linkButtons(it, l, i, links, localCount); }).join("")
        : '<span class="none">לא צורפו חומרים למפגש זה</span>';
      var img = safeUrl(it.image);
      return '<article class="item" style="--c:' + esc(c.color) + '">' +
        (it.image ? '<a class="thumb" href="' + esc(img) + '" target="_blank" rel="noopener" aria-label="הגדלת התמונה: ' + esc(it.title) + '"' +
          attrs({ view: "image", src: img, file: img, open: img, name: fileName(it, { url: it.image }, false), title: it.title }) +
          '><img src="' + esc(img) + '" alt="" loading="lazy"></a>' : "") +
        '<div class="meta"><span class="pill">' + esc(c.name) + "</span>" +
        (it.type ? '<span class="pill soft">' + esc(it.type) + "</span>" : "") +
        (it.event ? '<span class="pill soft">' + esc(it.event) + "</span>" : "") + "</div>" +
        "<h4>" + esc(it.title) + "</h4>" +
        (it.subtitle ? '<p class="sub">' + esc(it.subtitle) + "</p>" : "") +
        (it.presenter ? '<p class="who">' + ICON.person + esc(it.presenter) + "</p>" : "") +
        (it.body ? '<details class="body"><summary>לקריאת הטקסט</summary><div class="text">' + esc(it.body) + '</div>' +
          '<button class="btn ghost copy" data-copy="' + esc(it.id) + '">' + ICON.copy + "העתקה</button></details>" : "") +
        '<div class="actions">' + actions + "</div></article>";
    }).join("");
  }

  function renderAll() { renderCats(); renderFilters(); renderItems(); }

  function showHint(n) {
    var h = $("search-hint");
    if (!h) return;
    if (!state.q) { h.hidden = true; h.innerHTML = ""; return; }
    h.hidden = false;
    h.innerHTML = n
      ? "<span>" + (n === 1 ? "נמצא חומר אחד" : "נמצאו " + n + " חומרים") + '</span><button type="button" id="go-results">להצגת התוצאות</button>'
      : "<span>לא נמצאו חומרים. נסו מילה אחרת או חלק ממנה.</span>";
  }
  /* While searching, the results come right after the search box. */
  function placeResults() {
    var main = $("top"), mat = $("materials"), before = state.q ? $("areas") : $("about");
    if (main && mat && before && mat.nextElementSibling !== before) main.insertBefore(mat, before);
  }
  function goToResults() {
    $("materials").scrollIntoView();
    if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches) $("q").blur();
  }

  /* ---------- viewing a file on the page ---------- */
  var viewer = $("viewer"), lastFocus = null, openCount = 0;
  var PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/";
  var pdfLib = null, pdfTask = null, pdfWatch = null;
  function loadPdfLib() {
    if (!pdfLib) {
      pdfLib = import(PDFJS + "legacy/build/pdf.min.mjs").then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = PDFJS + "legacy/build/pdf.worker.min.mjs";
        return lib;
      });
      pdfLib.catch(function () { pdfLib = null; });
    }
    return pdfLib;
  }
  function failText() {
    return "לא הצלחנו להציג את הקובץ כאן. אפשר לפתוח אותו בחלון חדש או להוריד אותו, בכפתורים שלמעלה.";
  }
  function showPdf(src, box) {
    box.innerHTML = '<p class="pdf-status">טוען את הקובץ…</p>';
    var status = box.firstChild;
    loadPdfLib().then(function (lib) {
      pdfTask = lib.getDocument({ url: absUrl(src), isEvalSupported: false, cMapUrl: PDFJS + "cmaps/", cMapPacked: true, standardFontDataUrl: PDFJS + "standard_fonts/" });
      return pdfTask.promise;
    }).then(function (pdf) {
      if (!viewer.open || !box.isConnected) return;
      status.remove();
      pdfWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var w = en.target;
          if (en.isIntersecting && !w.getAttribute("data-done")) { w.setAttribute("data-done", "1"); drawPage(pdf, +w.getAttribute("data-page"), w); }
        });
      }, { root: box, rootMargin: "900px 0px" });
      for (var i = 1; i <= pdf.numPages; i++) {
        var w = document.createElement("div");
        w.className = "pdf-page"; w.setAttribute("data-page", i);
        w.setAttribute("role", "img"); w.setAttribute("aria-label", "עמוד " + i + " מתוך " + pdf.numPages);
        box.appendChild(w); pdfWatch.observe(w);
      }
    }).catch(function () { status.textContent = failText(); });
  }
  function drawPage(pdf, n, w) {
    pdf.getPage(n).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      w.style.aspectRatio = base.width + " / " + base.height;
      var cssWidth = w.clientWidth || 800, ratio = Math.min(window.devicePixelRatio || 1, 2);
      var vp = page.getViewport({ scale: (cssWidth / base.width) * ratio });
      var c = document.createElement("canvas");
      c.setAttribute("dir", "ltr");
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      w.appendChild(c);
      return page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    }).catch(function () { w.textContent = "לא הצלחנו להציג את העמוד הזה."; });
  }
  function stopPdf() {
    if (pdfWatch) { pdfWatch.disconnect(); pdfWatch = null; }
    if (pdfTask) { pdfTask.destroy(); pdfTask = null; }
  }
  /* If the original file was replaced since its viewing copy was made, show the new file instead. */
  function copyIsCurrent(a) {
    var orig = a.getAttribute("data-orig"), size = +a.getAttribute("data-size");
    if (!orig || !size || !window.fetch) return Promise.resolve(true);
    var check = fetch(orig, { method: "HEAD", cache: "no-store" }).then(function (r) {
      if (!r.ok) return true;
      var n = +(r.headers.get("content-length") || 0);
      return !n || n === size;
    }).catch(function () { return true; });
    var wait = new Promise(function (res) { setTimeout(function () { res(true); }, 2500); });
    return Promise.race([check, wait]);
  }
  function frame(src, title) {
    return '<iframe src="' + esc(src) + '" title="' + esc(title) + '" allow="autoplay; fullscreen" allowfullscreen></iframe>';
  }
  function setNote(html) {
    var n = $("viewer-note");
    n.innerHTML = html || "";
    n.hidden = !html;
  }
  function fill(a, kind, src, body, title) {
    var note = "";
    body.className = "viewer-body " + kind;
    if (kind === "image") body.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(title) + '">';
    else if (kind === "video" || kind === "audio") {
      body.innerHTML = "<" + kind + ' src="' + esc(src) + '" controls playsinline preload="metadata"></' + kind + ">";
      body.firstChild.addEventListener("error", function () { body.innerHTML = '<p class="pdf-status">' + failText() + "</p>"; });
    }
    else if (kind === "office") {
      body.innerHTML = frame(officeUrl(src, true), title);
      note = "הקובץ מוצג דרך הצופה של Microsoft. אם הוא לא נטען, אפשר להוריד אותו.";
    }
    else if (kind === "frame" || kind === "page") {
      body.innerHTML = frame(src, title);
      if (kind === "frame") note = "החלון ריק? אפשר לפתוח את החומר בחלון חדש, בכפתור שלמעלה.";
    }
    else if (kind === "pdf") {
      var pages = (a.getAttribute("data-pages") || "").split("|").filter(Boolean);
      if (pages.length && src === a.getAttribute("data-src")) {
        body.innerHTML = pages.map(function (p, i) {
          return '<div class="pdf-page img"><img src="' + esc(p) + '" alt="עמוד ' + (i + 1) + " מתוך " + pages.length + '" loading="lazy"></div>';
        }).join("");
      } else showPdf(src, body);
    }
    var office = a.getAttribute("data-office");
    if (office && kind !== "office") note = '<a href="' + esc(office) + '" target="_blank" rel="noopener">לתצוגה בצופה של Microsoft</a>';
    setNote(note);
  }
  function openViewer(a) {
    if (!viewer || typeof viewer.showModal !== "function") return false;
    var kind = a.getAttribute("data-view"), src = a.getAttribute("data-src"), title = a.getAttribute("data-title") || "";
    if (["image", "video", "audio", "office", "pdf", "page", "frame"].indexOf(kind) === -1) return false;
    var token = ++openCount;
    var body = $("viewer-body");
    $("viewer-title").textContent = title;
    $("viewer-open").href = a.getAttribute("data-open") || src;
    var dl = $("viewer-dl"), file = a.getAttribute("data-file") || "";
    dl.hidden = !file;
    dl.href = file || "#";
    if (isLocal(file)) { dl.setAttribute("download", a.getAttribute("data-name") || ""); dl.removeAttribute("target"); }
    else { dl.removeAttribute("download"); dl.setAttribute("target", "_blank"); dl.setAttribute("rel", "noopener"); }
    lastFocus = a;
    body.className = "viewer-body " + kind;
    body.innerHTML = '<p class="pdf-status">טוען…</p>';
    setNote("");
    viewer.showModal();
    $("viewer-close").focus();
    copyIsCurrent(a).then(function (current) {
      if (token !== openCount || !viewer.open) return;
      if (current) { fill(a, kind, src, body, title); return; }
      var orig = a.getAttribute("data-orig"), type = a.getAttribute("data-otype");
      $("viewer-open").href = type === "office" ? officeUrl(orig, false) : orig;
      fill(a, type === "office" ? "office" : type || "pdf", orig, body, title);
    });
    return true;
  }
  if (viewer) {
    viewer.addEventListener("close", function () {
      openCount++;
      stopPdf();
      $("viewer-body").innerHTML = "";
      if (lastFocus) lastFocus.focus();
    });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
    $("viewer-close").addEventListener("click", function () { viewer.close(); });
  }

  document.addEventListener("click", function (e) {
    var v = e.target.closest("a[data-view]");
    if (v && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      if (openViewer(v)) { e.preventDefault(); return; }
    }
    if (e.target.closest("[data-clear-q]")) { $("q").value = ""; state.q = ""; renderAll(); $("q").focus(); return; }
    if (e.target.closest("#go-results")) { goToResults(); return; }
    var cp = e.target.closest("[data-copy]");
    if (cp) {
      var it = state.data.items.filter(function (x) { return x.id === cp.getAttribute("data-copy"); })[0];
      if (it && navigator.clipboard) navigator.clipboard.writeText(it.body).then(function () { cp.textContent = "✓ הועתק"; });
      return;
    }
    var b = e.target.closest("[data-cat],[data-type]");
    if (!b) return;
    if (b.hasAttribute("data-cat")) {
      var id = b.getAttribute("data-cat");
      state.cat = (state.cat === id && b.classList.contains("cat")) ? "all" : id;
      if (b.classList.contains("cat")) document.getElementById("materials").scrollIntoView();
    } else {
      state.type = b.getAttribute("data-type");
    }
    renderAll();
  });

  document.addEventListener("change", function (e) {
    if (e.target.id === "type-filter") { state.type = e.target.value; renderItems(); }
  });

  $("q").addEventListener("input", function (e) {
    var q = e.target.value.trim();
    if (q && !state.q) { state.cat = "all"; state.type = "all"; }
    state.q = q;
    if (state.data) renderAll();
  });
  $("q").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); if (state.q) goToResults(); }
  });

  fetch("data/content.json?v=" + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (data) {
      state.data = data;
      var s = data.site || {};
      if (s.subtitle) $("site-subtitle").textContent = s.subtitle;
      if (s.intro) $("site-intro").textContent = s.intro;
      if (s.updated) $("updated").textContent = "עודכן ב־" + s.updated.split("-").reverse().join(".");
      renderAll();
    })
    .catch(function () {
      $("items").innerHTML = '<div class="empty">לא הצלחנו לטעון את החומרים. נסו לרענן את הדף.</div>';
    });
})();

(function () {
  "use strict";

  var DRAFT_KEY = "mentor-facilitators-draft";
  var TYPES = ["סדנה", "הרצאה", "מערך מפגש", "פעילות", "מצגת", "מסמך", "תבנית", "סרטון", "הקלטה", "תמונה", "טקסט", "מאמר", "כלי", "פדלט", "טופס", "קישור"];
  var KINDS = [["folder", "📁 תיקייה"], ["file", "📄 קובץ"], ["slides", "📊 מצגת"], ["video", "🎬 הקלטה/סרטון"], ["form", "📝 טופס"], ["link", "🔗 קישור"]];
  var data = null, curItem = null, curCat = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch (e) {} }
  function loadDraft() { try { var s = localStorage.getItem(DRAFT_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }
  function newId(prefix, arr) {
    var n = 1, ids = arr.map(function (x) { return x.id; });
    while (ids.indexOf(prefix + n) !== -1) n++;
    return prefix + n;
  }
  function catOf(id) { return data.categories.filter(function (c) { return c.id === id; })[0] || { name: "—", color: "#ccc" }; }

  // GitHub upload link (works automatically on github.io)
  (function () {
    var h = location.hostname, url = "https://github.com", files = url;
    if (/\.github\.io$/.test(h)) {
      var owner = h.split(".")[0];
      var repo = location.pathname.split("/").filter(Boolean)[0];
      var base = "https://github.com/" + owner + "/" + (repo && !/\.html$/.test(repo) ? repo : h);
      url = base + "/upload/main/data";
      files = base + "/upload/main/materials";
    }
    $("upload").href = url;
    $("upload-files").href = files;
  })();

  /* ---------- items ---------- */
  function renderItemList() {
    var f = $("filter").value.trim();
    $("item-list").innerHTML = data.items.filter(function (it) {
      return !f || (it.title + " " + (it.presenter || "")).indexOf(f) !== -1;
    }).map(function (it) {
      var c = catOf(it.category);
      return '<button data-item="' + esc(it.id) + '" class="' + (curItem === it.id ? "on" : "") + '" style="--c:' + esc(c.color) + '">' +
        "<strong>" + esc(it.title || "(ללא שם)") + "</strong><small>" + esc(c.name) + (it.type ? " · " + esc(it.type) : "") + "</small></button>";
    }).join("");
  }

  function renderItemForm() {
    var it = data.items.filter(function (x) { return x.id === curItem; })[0];
    if (!it) { $("item-form").innerHTML = '<p style="color:var(--muted)">בחרו חומר מהרשימה או הוסיפו חומר חדש.</p>'; return; }
    var catOpts = data.categories.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === it.category ? " selected" : "") + ">" + esc(c.icon + " " + c.name) + "</option>";
    }).join("");
    var typeOpts = TYPES.concat(TYPES.indexOf(it.type) === -1 && it.type ? [it.type] : []).map(function (t) {
      return "<option" + (t === it.type ? " selected" : "") + ">" + esc(t) + "</option>";
    }).join("");
    var links = (it.links || []).map(function (l, i) {
      return '<div class="linkrow" data-link="' + i + '">' +
        '<input data-lf="label" value="' + esc(l.label) + '" placeholder="טקסט הכפתור">' +
        '<select data-lf="kind">' + KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === l.kind ? " selected" : "") + ">" + k[1] + "</option>"; }).join("") + "</select>" +
        '<input data-lf="url" value="' + esc(l.url) + '" placeholder="https://drive.google.com/… או materials/שם-הקובץ.pdf" dir="ltr">' +
        '<button class="btn ghost" data-dellink="' + i + '" title="הסרת קישור">✕</button></div>';
    }).join("");

    $("item-form").innerHTML =
      "<h3 style=\"margin-top:0\">עריכת חומר</h3>" +
      '<label>שם החומר / המפגש</label><input data-f="title" value="' + esc(it.title) + '">' +
      '<label>תיאור קצר</label><input data-f="subtitle" value="' + esc(it.subtitle) + '">' +
      '<label>מנחה / מציגים</label><input data-f="presenter" value="' + esc(it.presenter) + '">' +
      '<label>תחום</label><select data-f="category">' + catOpts + "</select>" +
      '<label>סוג</label><select data-f="type">' + typeOpts + "</select>" +
      '<label>אירוע / מקור (לא חובה)</label><input data-f="event" value="' + esc(it.event) + '" placeholder="למשל: ימי חונכות תשפ&quot;ו">' +
      '<label>טקסט חופשי (לא חובה – יופיע בכרטיס עם כפתור העתקה)</label><textarea data-f="body" style="min-height:120px">' + esc(it.body) + "</textarea>" +
      '<label>תמונה מקדימה (לא חובה)</label><input data-f="image" value="' + esc(it.image) + '" placeholder="materials/שם-התמונה.jpg" dir="ltr">' +
      "<label>קישורים להורדה / צפייה</label>" + (links || '<p style="color:var(--muted);margin:0 0 8px">אין קישורים עדיין.</p>') +
      '<button class="btn ghost" id="add-link">➕ הוספת קישור</button>' +
      '<div class="toolbar" style="justify-content:space-between">' +
      '<span style="color:var(--muted);font-size:14px">השינויים נשמרים אוטומטית בטיוטה</span>' +
      '<button class="btn" id="del-item" style="--btn:#B3261E;--btn-hover:#961F19">🗑️ מחיקת החומר</button></div>';
  }

  $("item-form").addEventListener("input", function (e) {
    var it = data.items.filter(function (x) { return x.id === curItem; })[0];
    if (!it) return;
    var f = e.target.getAttribute("data-f"), lf = e.target.getAttribute("data-lf");
    if (f) it[f] = e.target.value;
    if (lf) { var i = +e.target.closest("[data-link]").getAttribute("data-link"); it.links[i][lf] = e.target.value.trim(); }
    saveDraft(); renderItemList();
  });
  $("item-form").addEventListener("click", function (e) {
    var it = data.items.filter(function (x) { return x.id === curItem; })[0];
    if (!it) return;
    if (e.target.id === "add-link") { it.links = it.links || []; it.links.push({ label: "לחומרי המפגש", kind: "folder", url: "" }); }
    else if (e.target.hasAttribute("data-dellink")) { it.links.splice(+e.target.getAttribute("data-dellink"), 1); }
    else if (e.target.id === "del-item") {
      if (!window.confirm("למחוק את „" + (it.title || "החומר") + "”?")) return;
      data.items = data.items.filter(function (x) { return x !== it; }); curItem = null;
    } else return;
    saveDraft(); renderItemList(); renderItemForm();
  });
  $("item-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-item]"); if (!b) return;
    curItem = b.getAttribute("data-item"); renderItemList(); renderItemForm();
  });
  $("filter").addEventListener("input", renderItemList);
  $("add-item").addEventListener("click", function () {
    var it = { id: newId("i", data.items), title: "חומר חדש", subtitle: "", presenter: "", category: (data.categories[0] || {}).id || "", type: "פעילות", event: "", links: [{ label: "לצפייה והורדה", kind: "file", url: "" }] };
    data.items.unshift(it); curItem = it.id; saveDraft(); renderItemList(); renderItemForm();
  });

  /* ---------- categories ---------- */
  function renderCatList() {
    $("cat-list").innerHTML = data.categories.map(function (c, i) {
      return '<button data-cat="' + esc(c.id) + '" class="' + (curCat === c.id ? "on" : "") + '" style="--c:' + esc(c.color) + '">' +
        "<strong>" + esc(c.icon + " " + c.name) + "</strong><small>מקום " + (i + 1) + "</small></button>";
    }).join("");
  }
  function renderCatForm() {
    var c = data.categories.filter(function (x) { return x.id === curCat; })[0];
    if (!c) { $("cat-form").innerHTML = '<p style="color:var(--muted)">בחרו תחום מהרשימה.</p>'; return; }
    var used = data.items.filter(function (it) { return it.category === c.id; }).length;
    $("cat-form").innerHTML = "<h3 style=\"margin-top:0\">עריכת תחום</h3>" +
      '<label>שם התחום</label><input data-c="name" value="' + esc(c.name) + '">' +
      '<label>תיאור</label><input data-c="description" value="' + esc(c.description) + '">' +
      '<label>סמל (אימוג׳י)</label><input data-c="icon" value="' + esc(c.icon) + '" style="width:120px">' +
      '<label>צבע</label><input type="color" data-c="color" value="' + esc(c.color) + '" style="width:120px;height:46px;padding:4px">' +
      '<div class="toolbar"><button class="btn ghost" data-move="-1">⬆️ הזזה למעלה</button><button class="btn ghost" data-move="1">⬇️ הזזה למטה</button>' +
      '<button class="btn" id="del-cat" style="--btn:#B3261E;--btn-hover:#961F19">🗑️ מחיקת התחום</button></div>' +
      '<p style="color:var(--muted)">בתחום הזה ' + used + " חומרים." + (used ? " כדי למחוק אותו, קודם מעבירים את החומרים לתחום אחר." : "") + "</p>";
  }
  $("cat-form").addEventListener("input", function (e) {
    var c = data.categories.filter(function (x) { return x.id === curCat; })[0];
    var k = e.target.getAttribute("data-c"); if (!c || !k) return;
    c[k] = e.target.value; saveDraft(); renderCatList();
  });
  $("cat-form").addEventListener("click", function (e) {
    var idx = -1; data.categories.forEach(function (x, i) { if (x.id === curCat) idx = i; });
    if (idx < 0) return;
    if (e.target.hasAttribute("data-move")) {
      var j = idx + (+e.target.getAttribute("data-move"));
      if (j < 0 || j >= data.categories.length) return;
      var t = data.categories[idx]; data.categories[idx] = data.categories[j]; data.categories[j] = t;
    } else if (e.target.id === "del-cat") {
      if (data.items.some(function (it) { return it.category === curCat; })) { alert("יש חומרים בתחום הזה. קודם מעבירים אותם לתחום אחר."); return; }
      if (!window.confirm("למחוק את התחום?")) return;
      data.categories.splice(idx, 1); curCat = null;
    } else return;
    saveDraft(); renderCatList(); renderCatForm();
  });
  $("cat-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]"); if (!b) return;
    curCat = b.getAttribute("data-cat"); renderCatList(); renderCatForm();
  });
  $("add-cat").addEventListener("click", function () {
    var c = { id: newId("cat", data.categories), name: "תחום חדש", icon: "⭐", color: "#5fb49c", description: "" };
    data.categories.push(c); curCat = c.id; saveDraft(); renderCatList(); renderCatForm();
  });

  /* ---------- site ---------- */
  function renderSite() {
    var s = data.site || (data.site = {});
    $("tab-site").innerHTML = "<h3 style=\"margin-top:0\">פרטי האתר</h3>" +
      '<label>כותרת משנה (מופיעה בראש העמוד)</label><textarea data-s="subtitle">' + esc(s.subtitle) + "</textarea>" +
      '<label>טקסט „על המרחב”</label><textarea data-s="intro">' + esc(s.intro) + "</textarea>";
  }
  $("tab-site").addEventListener("input", function (e) {
    var k = e.target.getAttribute("data-s"); if (!k) return;
    data.site[k] = e.target.value; saveDraft();
  });

  /* ---------- tabs & toolbar ---------- */
  document.querySelector(".tabs").addEventListener("click", function (e) {
    var t = e.target.getAttribute("data-tab"); if (!t) return;
    [].forEach.call(document.querySelectorAll(".tabs .chip"), function (b) { b.classList.toggle("on", b === e.target); });
    ["items", "cats", "site"].forEach(function (n) { $("tab-" + n).hidden = n !== t; });
  });

  $("save").addEventListener("click", function () {
    var d = new Date();
    data.site.updated = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    data.items.forEach(function (it) { it.links = (it.links || []).filter(function (l) { return l.url; }); });
    saveDraft();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "content.json";
    document.body.appendChild(a); a.click(); a.remove();
  });

  $("import").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try { data = JSON.parse(r.result); saveDraft(); boot(); } catch (err) { alert("הקובץ לא תקין."); }
    };
    r.readAsText(f);
  });

  $("reset").addEventListener("click", function () {
    if (!window.confirm("לבטל את כל השינויים שלא הועלו ולטעון את התוכן מהאתר?")) return;
    clearDraft(); load(true);
  });

  function boot() {
    data.categories = data.categories || []; data.items = data.items || []; data.site = data.site || {};
    curItem = null; curCat = null;
    renderItemList(); renderItemForm(); renderCatList(); renderCatForm(); renderSite();
  }

  function load(fromServer) {
    var draft = fromServer ? null : loadDraft();
    if (draft) { data = draft; boot(); return; }
    fetch("data/content.json?v=" + Date.now()).then(function (r) { return r.json(); })
      .then(function (d) { data = d; boot(); })
      .catch(function () { alert("לא הצלחנו לטעון את התוכן מהאתר."); });
  }
  load(false);
})();

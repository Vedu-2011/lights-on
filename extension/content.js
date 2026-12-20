/*
 * Lights On — content script for Medicare Care Compare nursing-home pages.
 * Reads one thing from the page: the home's id in the web address. Asks Lights On's public API about that id.
 * No tracking, no analytics, no remote code. The panel is built with textContent only.
 */
(function () {
  "use strict";
  var core = globalThis.LightsOnCore;
  if (!core) return;

  var HOST_ID = "lights-on-extension-host";
  var FETCH_MS = 10000;
  var WATCH_MS = 1000;

  var CSS = [
    ":host{all:initial;display:block}",
    "*{box-sizing:border-box}",
    ".wrap{font:15px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;color:#F3EFE6;background:#0D141C;padding:14px 18px;display:flex;gap:14px;align-items:flex-start}",
    ".wrap.cited{background:#1B1A17;box-shadow:inset 6px 0 0 #F5B544}",
    ".dot{flex:none;width:12px;height:12px;border-radius:50%;margin-top:5px;background:#5E6E80}",
    ".cited .dot{background:#F5B544;box-shadow:0 0 10px 3px rgba(245,181,68,.5)}",
    ".body{flex:1;min-width:0}",
    ".brand{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#93A1AF;margin:0 0 2px}",
    "h2{font-size:17px;line-height:1.3;margin:0 0 6px;font-weight:700}",
    ".cited h2{color:#F5B544}",
    "ul{margin:0 0 8px;padding:0;list-style:none}",
    "li{background:rgba(245,181,68,.10);border-radius:4px;padding:6px 10px;margin:0 0 4px}",
    ".tag{font-weight:700;color:#F5B544}",
    ".alert{margin:0 0 6px;color:#C9D2DB}",
    ".note{margin:0 0 8px;font-size:13px;color:#93A1AF}",
    "a{color:#9CC3DE;font-weight:600}",
    "a:focus-visible{outline:3px solid #F3EFE6;outline-offset:2px}",
  ].join("");

  var state = { href: "", token: 0 };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function render(model) {
    var host = document.createElement("div");
    host.id = HOST_ID;
    var root = host.attachShadow({ mode: "open" });
    var style = document.createElement("style");
    style.textContent = CSS;
    var wrap = el("section", "wrap" + (model.kind === "cited" ? " cited" : ""));
    wrap.setAttribute("aria-label", "Lights On backup power check");
    wrap.appendChild(el("span", "dot"));
    var body = el("div", "body");
    body.appendChild(el("p", "brand", "Lights On \u00b7 backup power check"));
    body.appendChild(el("h2", "", model.title));
    if (model.rows.length) {
      var list = el("ul");
      model.rows.forEach(function (r) {
        var li = el("li");
        li.appendChild(el("span", "tag", r.tag + " " + r.label));
        li.appendChild(document.createTextNode(" \u00b7 inspected " + r.date + " \u00b7 " + r.correction));
        list.appendChild(li);
      });
      body.appendChild(list);
    }
    if (model.alert) body.appendChild(el("p", "alert", model.alert));
    if (model.note) body.appendChild(el("p", "note", model.note));
    var link = el("a", "", "Open in Lights On");
    link.href = model.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    body.appendChild(link);
    wrap.appendChild(body);
    root.appendChild(style);
    root.appendChild(wrap);
    return host;
  }

  function removePanel() {
    var old = document.getElementById(HOST_ID);
    if (old) old.remove();
  }

  function showPanel(model) {
    removePanel();
    if (document.body) document.body.insertBefore(render(model), document.body.firstChild);
  }

  function load(ccn) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, FETCH_MS);
    return fetch(core.SITE + "/api/v1/home/" + encodeURIComponent(ccn), { signal: controller.signal, credentials: "omit" })
      .then(function (res) {
        if (res.status === 404) return { ok: false, notFound: true };
        if (!res.ok) return { ok: false };
        return res.json().then(function (body) { return { ok: true, body: body }; });
      })
      .catch(function () { return { ok: false }; })
      .finally(function () { clearTimeout(timer); });
  }

  function onUrl() {
    var href = location.href;
    if (href === state.href) return;
    state.href = href;
    state.token += 1;
    var mine = state.token;
    var ccn = core.parseCcn(href);
    removePanel(); // never leave the last home's panel up while the next one loads
    if (!ccn) return;
    var zone;
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { zone = undefined; }
    load(ccn).then(function (result) {
      if (mine !== state.token) return;
      showPanel(core.panelModel(ccn, result, zone));
    });
  }

  onUrl();
  // Care Compare changes pages without reloading, so watch the address.
  setInterval(onUrl, WATCH_MS);
})();

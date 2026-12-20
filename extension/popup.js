/* Lights On popup: tonight's counts, one saved county, and a button that opens the call list. */
(function () {
  "use strict";
  var core = globalThis.LightsOnCore;
  var FETCH_MS = 10000;
  var KEY = "county";
  var $ = function (id) { return document.getElementById(id); };
  var tonightBody = null;

  function zone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return undefined; }
  }

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function statRow(list, className, number, words) {
    var li = el("li", className);
    li.appendChild(el("b", "", String(number)));
    li.appendChild(el("span", "", words));
    list.appendChild(li);
  }

  function renderTonight(body) {
    var t = core.tonightModel(body, zone());
    var box = $("tonight");
    box.textContent = "";
    var list = el("ul", "stats");
    statRow(list, "", t.counties, t.counties === 1 ? "county under a warning" : "counties under a warning");
    statRow(list, "", t.homesInside, "nursing homes inside the warned areas");
    statRow(list, "cited", t.citedInside, "of them " + t.citedWords);
    box.appendChild(list);
    box.appendChild(el("p", "note", "Counting every home in those counties: " + t.homesCounty + " homes, " + t.citedCounty + " cited."));
    box.appendChild(el("p", "stamp", t.stamp));
  }

  function renderCountyLine(county) {
    var line = $("county-line");
    line.className = "";
    if (!county) { line.textContent = ""; return; }
    var row = tonightBody ? tonightBody.counties.filter(function (c) { return c.fips === county.fips; })[0] : null;
    var name = county.county + (county.state ? ", " + county.state : "");
    if (!tonightBody) { line.textContent = name + " saved."; return; }
    line.textContent = name + ": " + core.countyLine(row, county.fips);
    if (row && row.inside.cited > 0) line.className = "amber";
  }

  function setPrintLink(county) {
    $("print").href = core.callListUrl(county ? county.fips : "");
  }

  function load() {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, FETCH_MS);
    return fetch(core.SITE + "/api/v1/tonight", { signal: controller.signal, credentials: "omit" })
      .then(function (res) { if (!res.ok) throw new Error("bad status"); return res.json(); })
      .finally(function () { clearTimeout(timer); });
  }

  function showError() {
    var box = $("tonight");
    box.textContent = "";
    box.appendChild(el("p", "muted err", "Lights On couldn't load tonight's alerts right now. The print button still works."));
  }

  chrome.storage.local.get(KEY, function (saved) {
    var county = saved && saved[KEY] ? saved[KEY] : null;
    setPrintLink(county);
    if (county) $("county-input").value = county.county + (county.state ? ", " + county.state : "");
    load().then(function (body) {
      tonightBody = body;
      renderTonight(body);
      renderCountyLine(county);
    }).catch(showError);
    renderCountyLine(county);
  });

  $("county-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var counties = tonightBody ? tonightBody.counties : [];
    var found = core.findCounty($("county-input").value, counties);
    var line = $("county-line");
    if (!found) {
      line.className = "err";
      line.textContent = "I couldn't match that to one county with an alert tonight. Try the 5-digit county id.";
      return;
    }
    var county = { fips: found.fips, county: found.county, state: found.state || "" };
    var data = {};
    data[KEY] = county;
    chrome.storage.local.set(data, function () {
      setPrintLink(county);
      renderCountyLine(county);
    });
  });
})();

/*
 * Lights On extension — the plain logic. No DOM, no chrome.* calls, so tests can run it.
 * Loaded as a global (LightsOnCore) by the content script and the popup; `require`-able in tests.
 * Wording rules: "cited for", "CMS lists it as corrected on", "no correction date listed". Never "unsafe" or "dangerous".
 */
(function (root) {
  "use strict";

  var SITE = "https://lights-on-theta.vercel.app";
  /** The two CMS tags that count in the headline (same as the site): emergency power, emergency supplies plan. */
  var BACKUP_TAGS = ["E0041", "E0015"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var COUNTY_FIPS = /^\d{5}$/;

  /**
   * The home id (CMS CCN) is the 6th path piece of a Care Compare nursing-home page:
   *   /care-compare/details/nursing-home/<ccn>?state=XX
   *   /care-compare/inspections/nursing-home/<ccn>/fire?state=XX
   * (the same two patterns the Lights On site links to). Returns upper-case CCN or null.
   */
  function parseCcn(href) {
    var url;
    try {
      url = new URL(String(href));
    } catch {
      return null;
    }
    if (url.hostname !== "www.medicare.gov") return null;
    var m = /^\/care-compare\/(?:details|inspections)\/nursing-home\/([0-9A-Za-z]{6})(?:\/|$)/.exec(url.pathname);
    return m ? m[1].toUpperCase() : null;
  }

  /** "2026-06-12" -> "Jun 12, 2026" without any time-zone shift. */
  function formatDay(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    if (!m) return "";
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function formatMonth(iso) {
    var m = /^(\d{4})-(\d{2})/.exec(String(iso || ""));
    return m ? MONTHS[Number(m[2]) - 1] + " " + m[1] : "";
  }

  /** "Dec 2023–Dec 2026", from the CMS window the API reports. */
  function windowWords(data) {
    var cms = data && data.cms;
    var from = cms && formatMonth(cms.from);
    var through = cms && formatMonth(cms.through);
    return from && through ? from + "\u2013" + through : "the last three years";
  }

  function formatClock(iso, timeZone) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var opts = { hour: "numeric", minute: "2-digit", month: "short", day: "numeric", timeZoneName: "short" };
    if (timeZone) opts.timeZone = timeZone;
    return d.toLocaleString("en-US", opts);
  }

  function correctionWords(c) {
    if (c && c.corrected && c.date) return "CMS lists it as corrected on " + formatDay(c.date);
    return "no correction date listed";
  }

  /** The line about tonight's alert on the home's county. */
  function alertLine(body, timeZone) {
    var data = body.data || {};
    var source = data.alerts && data.alerts.source;
    var county = body.home && body.home.county ? body.home.county.county : "This county";
    if (source === "none" || source === "sample") return "Tonight's alert data isn't available right now.";
    var saved = source === "snapshot" ? " (from a saved copy of the alerts)" : "";
    if (!body.alert) return "No winter alert on " + county + " right now" + saved + ".";
    var headline = body.alert.headline;
    var until = body.alert.expires ? " until " + formatClock(body.alert.expires, timeZone) : "";
    var line = county + " has a " + headline + until + saved + ".";
    var inside = body.home && body.home.inside;
    var by = body.home && body.home.insideBy;
    if (inside === "yes" && by === "county-rule") line += " Lights On couldn't place this home on the map, so it counts it as inside the county's alert.";
    else if (inside === "yes") line += " This home is inside the alert area.";
    else if (inside === "county-only") line += " This home is in the county but outside the exact area of the alert.";
    return line;
  }

  /**
   * Turn the API's answer for one home into what the panel says. `result` is one of:
   *   { ok: true, body }          the /api/v1/home/<ccn> JSON
   *   { ok: false, notFound: true } the API said 404
   *   { ok: false }               anything else went wrong
   */
  function panelModel(ccn, result, timeZone) {
    var link = SITE + "/home/" + encodeURIComponent(ccn);
    if (!result || !result.ok) {
      if (result && result.notFound) {
        return { kind: "notfound", title: "Lights On has no record of this home.", rows: [], alert: "", note: "", link: link };
      }
      return { kind: "error", title: "Lights On couldn't load this home right now.", rows: [], alert: "", note: "", link: link };
    }
    var body = result.body;
    var window = windowWords(body.data);
    var cites = (body.citations || []).filter(function (c) {
      return BACKUP_TAGS.indexOf(c.tag) !== -1;
    });
    var rows = cites.map(function (c) {
      return { date: formatDay(c.inspected), label: c.label, tag: c.tag, correction: correctionWords(c.correction) };
    });
    var asOf = body.data && body.data.alerts && body.data.alerts.asOf;
    return {
      kind: rows.length ? "cited" : "none",
      title: rows.length
        ? "Cited for backup power or supplies, " + window
        : "No backup-power citations in " + window,
      rows: rows,
      alert: alertLine(body, timeZone),
      note: "From CMS inspection data and live NWS alerts" + (asOf ? ", alerts read " + formatClock(asOf, timeZone) : "") + ". A citation is a place to start asking, not a prediction.",
      link: link,
    };
  }

  /** Counts for the popup's "Tonight" box. Warnings only; the whole-county numbers are kept apart and named. */
  function tonightModel(body, timeZone) {
    var warn = body.totals.byLevel.warning;
    var source = body.data.alerts.source;
    var asOf = body.data.alerts.asOf;
    var live = source === "live";
    return {
      counties: warn.counties,
      homesInside: warn.inside.homes,
      citedInside: warn.inside.cited,
      homesCounty: warn.homes,
      citedCounty: warn.cited,
      citedWords: body.words.cited,
      asOf: asOf ? formatClock(asOf, timeZone) : "",
      stamp: asOf
        ? (live ? "Alert data read " : "Saved copy of the alerts from ") + formatClock(asOf, timeZone)
        : "Alert data isn't available right now.",
    };
  }

  /** Find a county the user typed: 5-digit id, or part of a name, among counties with an alert tonight. */
  function findCounty(query, counties) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return null;
    if (COUNTY_FIPS.test(q)) {
      var byFips = counties.filter(function (c) { return c.fips === q; })[0];
      return byFips || { fips: q, county: "County " + q, state: "" };
    }
    var exact = counties.filter(function (c) {
      return c.county.toLowerCase() === q || (c.county + ", " + c.state).toLowerCase() === q;
    });
    if (exact.length === 1) return exact[0];
    var part = counties.filter(function (c) {
      return (c.county + ", " + c.state).toLowerCase().indexOf(q) !== -1;
    });
    return part.length === 1 ? part[0] : null;
  }

  /** The "saved county" sentence under the box. */
  function countyLine(row, fips) {
    if (!row) return "No winter alert on county " + fips + " right now.";
    var cited = row.inside.cited;
    return (
      row.alert.headline + ": " + row.inside.homes + " nursing " + (row.inside.homes === 1 ? "home" : "homes") +
      " inside the alert area, " + cited + " cited. (Whole county: " + row.homes + " homes, " + row.cited + " cited.)"
    );
  }

  function callListUrl(fips) {
    return SITE + "/for-responders" + (fips && COUNTY_FIPS.test(fips) ? "?county=" + fips : "");
  }

  var api = {
    SITE: SITE,
    BACKUP_TAGS: BACKUP_TAGS,
    parseCcn: parseCcn,
    formatDay: formatDay,
    windowWords: windowWords,
    panelModel: panelModel,
    tonightModel: tonightModel,
    findCounty: findCounty,
    countyLine: countyLine,
    callListUrl: callListUrl,
  };
  root.LightsOnCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

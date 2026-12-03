// SPDX-License-Identifier: MIT
const ORIGIN = "https://gauss1777.github.io";
const SINCE = "2026-12-03";
const PAGES = new Set(["home", "poster"]);
const COUNTRIES = new Set(("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW").split(" "));

const READ = "SELECT country, views FROM page_totals WHERE page = ?";
const COUNT = "INSERT INTO page_totals (page, country, views) VALUES (?, ?, 1) " +
    "ON CONFLICT(page, country) DO UPDATE SET views = views + 1";

function edgeCountry(request) {
  const code = request.cf?.country || request.headers.get("CF-IPCountry");
  return COUNTRIES.has(code) ? code : "ZZ";
}

function respond(request, value, status = 200, allow) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin"
  });
  if (request.headers.get("Origin") === ORIGIN) {
    headers.set("Access-Control-Allow-Origin", ORIGIN);
    headers.set("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
  }
  if (allow) headers.set("Allow", allow);
  return new Response(value === null ? null : JSON.stringify(value), { status, headers });
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname !== "/view" && pathname !== "/stats") {
      return respond(request, { error: "Unknown endpoint" }, 404);
    }
    const page = searchParams.get("page");
    if (!PAGES.has(page)) return respond(request, { error: "Unknown page" }, 400);
    const origin = request.headers.get("Origin");
    if ((origin && origin !== ORIGIN) || (pathname === "/view" && origin !== ORIGIN)) {
      return respond(request, { error: "Origin not allowed" }, 403);
    }
    if (request.method === "OPTIONS") return respond(request, null, 204);
    if (pathname === "/stats" && request.method === "HEAD") {
      const response = respond(request, null);
      response.headers.set("X-Reader-Country", edgeCountry(request));
      return response;
    }
    const method = pathname === "/view" ? "POST" : "GET";
    if (request.method !== method) return respond(request, { error: "Method not allowed" }, 405, pathname === "/stats" ? "GET, HEAD, OPTIONS" : "POST, OPTIONS");
    const optedOut = request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1";
    try {
      const read = env.DB.prepare(READ).bind(page);
      let result;
      if (method === "POST" && !optedOut) {
        const country = edgeCountry(request);
        const records = await env.DB.batch([env.DB.prepare(COUNT).bind(page, country), read]);
        result = records[1];
      } else {
        result = await read.all();
      }
      const countries = {};
      let total = 0;
      for (const row of result.results) {
        countries[row.country] = row.views;
        total += row.views;
      }
      return respond(request, { page, since: SINCE, total, countries });
    } catch {
      return respond(request, { error: "Statistics temporarily unavailable" }, 503);
    }
  }
};

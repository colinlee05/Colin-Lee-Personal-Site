/* Cloudflare Worker. GET /api/flight
   Reads public ADS-B data from adsb.lol (free, no key, ODbL) at the edge,
   where CORS does not apply, and answers the site with one cruising flight
   from an airline that has committed to Starlink. */

var PREFIXES = ["UAL", "ASA", "HAL", "QTR", "WJA", "BTI"];
var POINTS = [
  "https://api.adsb.lol/v2/point/29.98/-95.34/250",
  "https://api.adsb.lol/v2/point/41.98/-87.90/250",
  "https://api.adsb.lol/v2/point/47.45/-122.31/250"
];
var ALLOWED = { "https://colinlee.me": true, "https://www.colinlee.me": true };
var EMPTY = function () { return { callsign: null, alt_ft: null, lat: null, lon: null, ts: Date.now() }; };

function corsHeaders(request) {
  var origin = request.headers.get("Origin") || "";
  return {
    "access-control-allow-origin": ALLOWED[origin] ? origin : "https://colinlee.me",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "vary": "Origin"
  };
}

function json(request, body) {
  var headers = corsHeaders(request);
  headers["content-type"] = "application/json; charset=utf-8";
  headers["cache-control"] = "public, max-age=120";
  return new Response(JSON.stringify(body), { status: 200, headers: headers });
}

function pick(aircraft) {
  var best = null;
  for (var i = 0; i < aircraft.length; i++) {
    var a = aircraft[i];
    if (!a) continue;
    var callsign = String(a.flight || "").replace(/\s+/g, "");
    if (PREFIXES.indexOf(callsign.slice(0, 3)) < 0) continue;
    var alt = a.alt_baro;
    if (typeof alt !== "number" || alt < 25000 || a.lat == null || a.lon == null) continue;
    if (!best || alt > best.alt) best = { callsign: callsign, alt: alt, lat: a.lat, lon: a.lon };
  }
  if (!best) return EMPTY();
  return {
    callsign: best.callsign,
    alt_ft: Math.round(best.alt / 100) * 100,
    lat: Math.round(best.lat * 100) / 100,
    lon: Math.round(best.lon * 100) / 100,
    ts: Date.now()
  };
}

export default {
  async fetch(request, env, ctx) {
    var url = new URL(request.url);
    if (url.pathname !== "/api/flight") return new Response("Not found", { status: 404, headers: corsHeaders(request) });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request) });
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: corsHeaders(request) });

    var cache = caches.default;
    var cacheKey = new Request(url.origin + "/api/flight", { method: "GET" });
    var cached = await cache.match(cacheKey);
    if (cached) {
      var h = new Headers(cached.headers);
      var cors = corsHeaders(request);
      Object.keys(cors).forEach(function (k) { h.set(k, cors[k]); });
      return new Response(cached.body, { status: cached.status, headers: h });
    }

    var payload = EMPTY();
    for (var i = 0; i < POINTS.length && !payload.callsign; i++) {
      try {
        var r = await fetch(POINTS[i], { headers: { "accept": "application/json", "user-agent": "colinlee.me flight proxy" } });
        if (!r.ok) continue;
        var d = await r.json();
        payload = pick((d && d.ac) || []);
      } catch (e) {}
    }

    var response = json(request, payload);
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  }
};

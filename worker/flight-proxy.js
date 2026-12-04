/* Cloudflare Worker. GET /api/flight
   The reliable copy is flight.json on the orphan branch flight-data,
   published by GitHub Actions from a normal runner IP. A direct ADS-B
   read is only the fallback when that file is missing or older than
   30 minutes, because these APIs refuse Cloudflare's edge. */

var DATA_URL = "https://raw.githubusercontent.com/colinlee05/Colin-Lee-Personal-Site/flight-data/flight.json";
var MAX_AGE_MS = 30 * 60 * 1000;
var PREFIXES = ["UAL", "ASA", "HAL", "QTR", "WJA", "BTI"];
var POINTS = [
  [29.98, -95.34],
  [41.98, -87.9],
  [47.45, -122.31]
];
var SOURCES = [
  function (lat, lon) { return "https://api.adsb.lol/v2/point/" + lat + "/" + lon + "/250"; },
  function (lat, lon) { return "https://opendata.adsb.fi/api/v2/lat/" + lat + "/lon/" + lon + "/dist/250"; },
  function (lat, lon) { return "https://api.airplanes.live/v2/point/" + lat + "/" + lon + "/250"; }
];
var ALLOWED = { "https://colinlee.me": true, "https://www.colinlee.me": true };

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

function empty() {
  return { callsign: null, alt_ft: null, lat: null, lon: null, ts: Date.now() };
}

function list(data) {
  if (!data) return [];
  if (Array.isArray(data.ac)) return data.ac;
  if (Array.isArray(data.aircraft)) return data.aircraft;
  return [];
}

function pick(aircraft) {
  var best = null;
  var i;
  for (i = 0; i < aircraft.length; i++) {
    var a = aircraft[i];
    if (!a) continue;
    var callsign = String(a.flight || "").replace(/\s+/g, "");
    if (PREFIXES.indexOf(callsign.slice(0, 3)) < 0) continue;
    var alt = a.alt_baro;
    if (typeof alt !== "number" || alt < 25000 || a.lat == null || a.lon == null) continue;
    if (!best || alt > best.alt) best = { callsign: callsign, alt: alt, lat: a.lat, lon: a.lon };
  }
  if (!best) return null;
  return {
    callsign: best.callsign,
    alt_ft: Math.round(best.alt / 100) * 100,
    lat: Math.round(best.lat * 100) / 100,
    lon: Math.round(best.lon * 100) / 100,
    ts: Date.now()
  };
}

function freshCopy(body) {
  if (!body || typeof body.ts !== "number") return null;
  if (Date.now() - body.ts > MAX_AGE_MS) return null;
  if (!body.callsign) return emptyTs(body.ts);
  return {
    callsign: String(body.callsign),
    alt_ft: body.alt_ft,
    lat: body.lat,
    lon: body.lon,
    ts: body.ts
  };
}

function emptyTs(ts) {
  return { callsign: null, alt_ft: null, lat: null, lon: null, ts: ts };
}

async function readPublished() {
  try {
    var r = await fetch(DATA_URL, {
      headers: {
        accept: "application/json",
        "user-agent": "colinlee.me flight proxy"
      },
      signal: AbortSignal.timeout(2000)
    });
    if (!r.ok) return null;
    return freshCopy(await r.json());
  } catch (e) {
    return null;
  }
}

async function readDirect() {
  var deadline = Date.now() + 2500;
  var s;
  var i;
  for (s = 0; s < SOURCES.length && Date.now() < deadline; s++) {
    for (i = 0; i < POINTS.length && Date.now() < deadline; i++) {
      try {
        var r = await fetch(SOURCES[s](POINTS[i][0], POINTS[i][1]), {
          headers: {
            accept: "application/json",
            "user-agent": "colinlee.me flight proxy"
          },
          signal: AbortSignal.timeout(900)
        });
        if (!r.ok) continue;
        var flight = pick(list(await r.json()));
        if (flight) return flight;
      } catch (e) {}
    }
  }
  return null;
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

    var published = await readPublished();
    var payload = published || await readDirect() || empty();
    var response = json(request, payload);
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  }
};

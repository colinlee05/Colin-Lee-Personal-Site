# Flight proxy

The personal site asks `GET /api/flight` for one cruising flight on an airline that has committed to Starlink. Browsers cannot call [adsb.lol](https://adsb.lol) directly. This Worker fetches public ADS-B from adsb.lol at the edge, where CORS does not apply, and returns a small JSON object the page can read. The data is free, needs no key, and is offered under the Open Database License (ODbL).

`GET /api/flight` responds with one flight, for example:

```json
{ "callsign": "UAL2482", "alt_ft": 37000, "lat": 41.9, "lon": -88.7, "ts": 1732440000000 }
```

`callsign` is `null` when adsb.lol has no matching cruising flight or the upstream request fails. The site then keeps the drawn airliner and its generic caption. Nothing in the response says that particular airplane has Starlink. The prefixes considered are UAL, ASA, HAL, QTR, WJA, and BTI. Altitude is barometric, in feet, and rounded to the nearest hundred. The reply is cached for 120 seconds with the Cache API. CORS allows `https://colinlee.me` and `https://www.colinlee.me`.

## Deploy

The same script is the Cloudflare Worker `colinlee-flight-proxy`, attached to the route `colinlee.me/api/flight*`.

From this directory, with Wrangler logged into the Cloudflare account that owns `colinlee.me`:

```bash
npx wrangler login
npx wrangler deploy
```

The route in `wrangler.toml` binds `colinlee.me/api/flight` and `www.colinlee.me/api/flight`. The zone has to be on that account. After it deploys, `curl -H "Origin: https://colinlee.me" https://colinlee.me/api/flight` should return JSON and `access-control-allow-origin: https://colinlee.me`.

Until the Worker is deployed, the page request fails quickly and the inset stays on the generic "Starlink Aviation · 35,000 ft" line.

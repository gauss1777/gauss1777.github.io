# Reader-map collector

This Cloudflare Worker uses a D1 binding named `DB`. Apply `schema.sql` once before the initial deployment. Deploy `worker.mjs` as an ES module. To reuse it on another site, change the allowed origin, page keys and reporting start date in the Worker and the page constraint in the schema. The collector and widget use the MIT license in the parent directory.

`GET /stats?page=home` returns the aggregate total and country/region counts. The poster uses `page=poster`. The widget sends a bodyless `POST /view?page=…` once per counted page load. A database transaction increments the appropriate group and reads the resulting totals. A read-only request never increments counters. A HEAD request to the stats URL returns only headers, including the requesting connection’s edge-derived `X-Reader-Country` for diagnostics. Failed requests return HTTP 503 rather than invented counts.

The only stored fields are page, country/region code and accumulated views. Location comes from Cloudflare’s country-level edge data. Unavailable and special location codes are grouped under `ZZ`. The counter respects the Do Not Track and Global Privacy Control signals. It has no unique-visitor measure and cannot reconstruct past views. Automated callers can simulate browser requests, so these counts are indicative audience statistics.

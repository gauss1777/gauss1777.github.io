# World map geometry

The visitor map uses Natural Earth’s public-domain [1:50m Admin 0 map units](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-details/). Distinct map units allow overseas territories with separate country or region codes to appear in the statistics. [Terms of use](https://www.naturalearthdata.com/about/terms-of-use/).

The [source GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_50m_admin_0_map_units.geojson) was grouped by its `ISO_A2_EH` field, projected in Equal Earth and simplified with mapshaper 0.8.17 at a 1000 × 500 resolution, preserving small map units. The resulting local paths occupy an 800 × 394 view box. The `__` path represents geometry without an assigned code and is drawn in the base colour. A country or territory too small to draw can still have a count in the accompanying list.

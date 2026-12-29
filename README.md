# Trailcut
See ADS.md for the new Google AdSense banner. The Ad Manager instructions below refer to the alternative legacy setup.
Browser-local Google Maps Timeline (JSON/GeoJSON) to vertical video. Static site; open dist/index.html or serve dist/ over HTTP.

- Timeline parser supports raw location history, semantic timeline objects, semantic segments, timelinePath, and GeoJSON points and lines. Lines connect recorded points; they are not road-routed. Distances are approximate.
- Recorded dates support filtering; data without timestamps remains included.
- Classic map tiles are loaded only for the sample or after the user enables geographic maps for an imported timeline. Network failure falls back to a coordinate grid.
- Exports using MediaRecorder: MP4 if the browser supports it, otherwise WebM.
- No soundtrack: users can add music in Instagram.

## Monetization
On load the site shows a dismissible house promotion, then responsive Trailcut placements (leader, west, east, sidebar, inline). Download and repeat download each require one 5-second first-party placement for 720p or 1080p. Replace the direct creative in dist/promotion.js with a licensed 5-second silent sponsor clip, matching poster and copy, and update banner and privacy text before running a direct campaign. House promotions generate no paid impressions. The gate controls the local UI only. Google placements are separate, disabled, and for optional display inventory only. Never route a Google tag through the first-party dialog.

Travel Timeline mode uses offline Natural Earth coastline geometry (via QGIS world_map.gpkg) and generated terrain texture. A regional gazetteer supplements names in the input. Summary counts are estimates based on movement records or gaps over 30 minutes in unsegmented traces. The demonstration is synthetic. Map and camera movement are illustrative.

Satellite mode uses NASA GIBS BlueMarble_ShadedRelief_Bathymetry (EPSG:3857). The western India sample mosaic contains zoom 8 tiles x=176–183, y=106–118. Other regions use opt-in browser tile requests. This regional imagery is historical and will soften at close zoom. The illustrated map remains available offline.

Display configuration: set displayUnits in dist/ads-config.js with the corresponding approved Google Ad Manager paths. Leader sizes 728×90 or 320×100, rails 160×600 or 120×600, rectangles 300×250 or 250×250. Until consent and fill are available each visible placement shows a local promotion. Desktop rails hide below 1180px. Mobile uses a compact banner and one rectangle.
Local campaign photos from Unsplash: https://images.unsplash.com/photo-1500530855697-b586d89ba3ee and https://images.unsplash.com/photo-1470770841072-f978cf4d019e

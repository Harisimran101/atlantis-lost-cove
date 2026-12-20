# Atlantis · Lost Cove

A two-world exploration game built with Three.js, React Three Fiber and Drei. Includes an offline-capable software rendering path powered by WebAssembly, precomputed terrain detail levels and an interactive atlas.

## Start the game

Use Node 22 or newer. Run `npm ci`, then `npm run dev`. Run `npm test` to check navigation, geometry, level of detail, weapons and encounters. Build with `npm run build` and serve the contents of `dist` at the site root.

## Expedition

- Use WASD to move, Shift to sprint, V to change perspective and G for the map.
- On Earth, explore Sunspire Key, Needle Cay, Pearl Atoll and the Drowned Aqueduct. The cove spans 235 by 212 metres. The separate deep wreck survey is accessible through the atlas.
- On Mars, press 1 for Ares Basin and X by the case to collect the Vesper. Choose **Challenge the Queen** or use the crown marker in Queen’s Hollow. Use Q to scope, click or Enter to fire, and R to reload.
- The queen stands 33.528 metres in her neutral pose. Her 12 health points drop twice as fast with headshots. Her guards rush the player at half health. Four other giants have separate territories.
- Open the site with `?site=sunspire`, `?site=mars` or `?site=queen` for third-person arrival.

## Runtime assets

The optimized Centurion and Alien Creature meshes, animation frames and texture atlas are in `public`. [Model credits and licenses](public/credits.txt) apply to these assets. Keep the project private and check the original licenses before redistributing assets.

The original GLBs are unnecessary for normal play or builds. To regenerate the optimized assets, run `node tools/skins.mjs /path/to/models` with ImageMagick installed and both original files in that directory. The tool expects `centurion_heavy_assault_mech.glb` and `alien_creature_take_3.glb`.

After terrain edits, rebuild level data with `npm run lod` and the atlas with `node tools/cartography.mjs` and `node tools/mars-chart.mjs`. To rebuild the software renderer with Zig, run

```sh
zig cc -target wasm32-freestanding -nostdlib -O3 -ffast-math -Wl,--no-entry -Wl,--export-dynamic -Wl,--export-memory -o public/cove.wasm src/raster.c
```

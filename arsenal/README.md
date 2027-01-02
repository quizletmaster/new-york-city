# Cold Bore

A first-person gun game in the same building as [Dead Stock](../dead-stock/README.md), with nobody in it. Two assault rifles, two SMGs and two pistols to fire, reload, aim and turn over in your hands. There are no enemies, targets or score.

It has its own copies of the building's files, so a change here never touches Dead Stock.

## Run it

There is no build step. Serve the repository folder and open http://localhost:8000/arsenal/ (a double-clicked file cannot load its modules):

```bash
python3 -m http.server 8000
```

| Key | Does |
|---|---|
| W A S D, mouse | Move and look |
| Left click, right click | Fire, aim |
| R | Reload. An empty gun also gets its bolt or slide released |
| 1 to 6, wheel, Q | Pick a gun, next gun, last gun |
| Tab | The arsenal: drag to turn a gun, scroll to lean in |
| X | Turn the gun over in your hands |
| B, F | Fire mode, weapon light |
| Shift, C | Run, crouch |
| Esc or P, M | Pause and settings, sound |
| \` | Frame rate |

On a phone the left thumb moves, the right thumb looks, and dragging on Fire does both. `?quality=high` opens with the Sharp picture.

## The guns

| Gun | Kind | Round | Magazine | Fires |
|---|---|---|---|---|
| VK-4 | Assault rifle | 5.56 mm | 30 | 780 a minute, suppressed |
| KR-74 | Assault rifle | 7.62 mm | 30 | 620 a minute |
| HX-9 | SMG | 9 mm | 30 | 820 a minute |
| MV-45 | SMG | .45 | 25 | 1080 a minute |
| NYX 9 | Pistol | 9 mm | 17 | One per pull |
| RV-50 | Pistol | .50 | 7 | One per pull |

All names and makers are invented.

## What is where

| File | Contents |
|---|---|
| `guns.js` | Each gun's figures and feel, and the loader |
| `weapons.js`, `arms.js` | Recoil, aiming, reloads, inspecting, and the hands that do it |
| `gunshader.js` | Metal, polymer, wood, glass, gloves and muzzle fire |
| `fx.js`, `trace.js` | Smoke, sparks, brass and holes, and what a bullet hits |
| `sound.js` | Every sound, made in code |
| `main.js`, `input.js`, `index.html` | The game loop, controls and screens |
| `render.js`, `shaders.js` | The picture: light shafts, haze, glow and grade |
| `level.js`, `props.js`, `field.js`, `kit.js`, `space.js`, `textures*.js` | The building |
| `guns/` | Packed models, baked surface maps and hand poses |
| `tools/` | The Blender scripts that make `guns/` |

## Rebuild a gun

The models are written as Python for Blender's `bpy` module (5.3 was used), one script per gun. This models, unwraps and bakes the VK-4 in about a minute and a half:

```bash
cd arsenal/tools && python export.py vk4 ../guns
```

`preview.py` renders a quick picture of a gun before you bake it. If you change a grip or foregrip, run `hands.py` again so the fingers close on the new shape.

## Thanks

The hands start from the WebXR generic hand in `@webxr-input-profiles/assets` 1.0.20, MIT, Copyright (c) 2019 Amazon ([licence](guns/HAND-LICENSE.txt)). Three.js 0.170.0 comes from cdn.jsdelivr.net.

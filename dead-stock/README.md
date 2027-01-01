# Dead Stock

A first-person browser game in a dim storage complex. The power fails and the loading door drops. Find a route through three storage rooms, switch on three breakers, and walk back out into the light.

It stands on its own and shares nothing with Croc About Town except the Three.js version.

## Run it

There is no build step. Serve the repository folder and open http://localhost:8000/dead-stock/ (a double-clicked file cannot load its modules):

```bash
python3 -m http.server 8000
```

| Key | Does |
|---|---|
| W A S D, mouse | Move and look. The left and right arrow keys also turn |
| Shift, C | Run, crouch |
| E or click | Use a breaker or a row's wheel |
| F, M | Lantern, sound |
| Esc or P | Pause: picture quality, sound, head movement, look speed, retry |
| \` | Frame rate and batch counts |

On a phone the left thumb moves and the right thumb looks. `?quality=high` opens with the Sharp picture.

## How it plays

- Each breaker lifts the exit door by a third, so its light reaches further into the building. Progress also shows top left and on the back of your lantern.
- Breaker 1 opens Store 2 and wakes the first stock counter. Breaker 2 opens Store 3 and wakes the second. Breaker 3 opens the exit and a gate straight back to the bay.
- A counter sees exactly what its lamp lights. Low cover hides you if you crouch, and it cannot follow you through a low gap.
- If it catches you, you try again from the last breaker. Nothing reloads.

## What is where

| File | Contents |
|---|---|
| `level.js`, `props.js` | The rooms, skylights, robot beats and everything that stands in them |
| `kit.js`, `textures.js`, `textures-map.js` | Mesh builder, surface noise and the sheet of signs, all made in code |
| `field.js` | Bounced light, worked out once while the game loads |
| `shaders.js`, `render.js` | Surfaces, shafts of light, glow and grade, and the two picture settings |
| `space.js`, `robots.js` | Collision, line of sight, pathfinding and the stock counters |
| `hands.js`, `sound.js`, `input.js`, `main.js` | The lantern, sound, controls, rules and frame loop |

## Check the route after changing the level

```bash
node dead-stock/tests/route.mjs
```

It checks that every breaker can be reached in order and none early, that only one aisle in Store 2 leads to breaker 2, and that the robots can walk their beats.

## Limits to know about

- Speed has not been measured on a real graphics card yet. If frames stay slow, the game lowers its resolution by itself.
- The best time and the settings stay in one browser.

# Croc About Town

A free-roaming browser game. You are a crocodile who lives behind a waterfall in the middle of a New York style city. Sneak food, sell it to a pigeon, buy a trench coat, get a job, buy a car, make a home. Day turns into night while you play, and it rains and snows.

What is done and what could come next is in [GAME_PLAN.md](GAME_PLAN.md).

## Run it

The city is written in parts, which are joined into `city.js`. The same script writes the model files as text, so that any host will serve them:

```bash
./build.sh
```

Then serve the folder and open http://localhost:8000/ (a double-clicked file cannot load the models):

```bash
python3 -m http.server 8000
```

| Page | What it is |
|---|---|
| `index.html` | The game |
| `city-test.html` | The city on its own, with set views and no people. Press M for the map; it has one sheet for the old city and one for the bay and the far side, and every place on it can be clicked |

Handy endings for the address: `?quality=high` for the Sharp picture, `?res=1k`, `2k` or `4k` for the size of the crocodile's skin pictures, `?weather=clear`, `rain` or `snow` to hold the weather still.

## The city

| Part | What is there |
|---|---|
| Old city | Sixteen blocks between Bay Street and E 48 Street: offices, theatres, a market street, brownstones, a park, courts and Halden Falls |
| Halden Bay | Open water with big waves, a promenade, a beach, piers, ferries and ships |
| Halden Bridge | A stone-towered suspension bridge, 1,060 metres from end to end, with a wooden walkway above the traffic and lights along its cables |
| Foundry Docks | Container port with cranes and a ship, power station, gas holder, iron foundry, brewery and warehouses |
| Anchor Circle | A roundabout with a giant anchor, two office towers on a brick plaza, a sugar refinery with a glass vault, banks, lofts, a park with a carousel at the river, and a weekend market with food trucks beside the ramp |
| Juniper Hill | A town of close-set townhouses in eight styles, with a main street of shops, Juniper Foods supermarket, bank, church, school, green and gas station |

Cars, buses and walkers use all of it and obey its traffic lights. Day, night, rain and snow work everywhere.

## What is where

| Folder | Contents |
|---|---|
| `src/` | The city, in parts: streets, buildings, waterfall, park, signs, light. `p8b_day.js` holds the sun, moon and street lamps, `p8c_weather.js` the rain, snow, puddles and tracks. The bay and the bridge are in `p7n_bay.js` to `p7p_boats.js`, the far side in `p1c_far.js` and `p7q_farland.js` to `p7v_market.js` |
| `game/` | The game: player, people, food, jobs, cars, rooms, mini-games, screens. `clock.js` holds the time and what changes at night, `weather.js` the forecast and what rain and snow do |
| `data/` | Models, skin pictures and walks, ready to load |
| `tools/croc/` | The scripts that sculpt, paint and rig the crocodile and cut its clothes |

Three.js 0.170.0 comes from cdn.jsdelivr.net. The only build step is `build.sh`.

## Thanks

- People: bodies, base clothing and hair from MakeHuman and community assets, CC0.
- Walks: adapted from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), created with funding from NSF EIA-0196217.
- The city, the cars and the crocodile are made in code. All shop, company and street names are invented.

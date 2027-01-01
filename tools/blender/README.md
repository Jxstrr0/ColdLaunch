# Ships and shore targets made in Blender

They are built by script, with no window open. To set up once (Python 3.13):

    python3.13 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 pillow scipy

Then, for a ship described in `boat.py`:

    B=/tmp/blender/bin/python
    $B tools/blender/bake.py boat      # builds the shape and works out shade and edges (about a minute)
    $B tools/blender/paint.py boat     # paint, rust, streaks and numbers (half a minute)
    $B tools/blender/export.py boat    # writes assets/models/boat.glb
    node tools/shiplook.mjs /tmp/look  # pictures in the game's own sea

The shore targets go the same way, with `shore` in place of `boat`, and `node tools/shiplook.mjs /tmp/look 1 shore` shows
each one from outside, through the crude camera and after a hit. `ground.py` makes the two ground pictures.

Changing only the paint? Skip `bake.py`. `look.py` makes quick pictures without the game.

| File | What it does |
|---|---|
| `silos.py` | The launch cells of every ship you serve on: lids, hinges, rams, shafts. See "The launch cells". |
| `shapes.py` | Boxes, tubes, hull shapes, railings. Shared by every ship. |
| `boat.py` | The player's boat: its shape, moving parts and markings. |
| `shore.py` | Every shore target, its wreck, and the trucks, tents and towers around it. |
| `shore_west.py` | The six shore targets only the Western side meets, in a file of their own that loads the first time a mission has one. Same steps as `shore`. |
| `ground.py` | The worn ground under a target, and the scorch mark after a hit. |
| `harbour.py` | The home port: quay, breakwater, cranes, workshops, offices. |
| `harbour_west.py` | The Western side's home port: brick and slate, a boat hall, a village. It reuses what it can from `harbour.py`, in other colours. |
| `land.py` | The pictures the land is painted with: turf, mossy crag, stone, gravel, and hills worn into gullies by rain. |
| `trees.py` | Pictures of scanned trees, from the side and from above, for near and far. |
| `nature.py` | Two boulders. |
| `pack.py` | Makes `shore.glb`, `shore_west.glb`, `harbour.glb` and `harbour_west.glb` a good third smaller. Run it straight after `export.py` for those four, instead of `squeeze.py`. |
| `split.py` | Lets a model be seen sooner: half-size pictures inside it, and the full ones in `assets/models/big/` for later. Run it last, for the ships you serve on, the missiles and the shore. The colours of `shore` stay whole, as its wear shows when they are halved. |
| `bake.py`, `paint.py`, `export.py` | Shared by everything. Give them the ship's file name, or `shore`. `bake.py shore --shape` stops at the bare shape. |
| `look_plots.py` | A sheet of small pictures, one for each shore piece. Faces seen from behind come out red. |

## Rules for a ship

- 1 unit is 1 metre, the bow points along +x, y is up, and the waterline is y = 0.
- `hatch_0` onwards are empty nodes: the middle of each launch cell's mouth, level with the deck it is cut into. `lids` is one plain
  piece with every lid shut, for when she is seen from afar or the real cells can't be had.
- Moving parts are their own nodes, each with its hinge at its own origin: `radar`,
  `gun_bow` and `gun_stern` (turn about y), `gun_bow_barrels` (tip about z, inside `gun_bow`) and `gun_bow_muzzle`.
- One set of pictures for the whole ship: colour 2048, roughness and shade 1024, dents 1024, all WebP.
- The boat is about 20,000 triangles and 1.8 MB, the cruiser 40,000 and 2 MB, a big target under 30,000 and 1.4 MB.
- No real ship names, numbers or flags.

## The launch cells

    $B tools/blender/silos.py red blue     # both sides (about two minutes each). Add 512 for a quick rough one
    python tools/blender/squeeze.py assets/models/silos_red.glb assets/models/silos_blue.glb
    python tools/blender/split.py silos_red silos_blue
    node tools/fleetlook.mjs /tmp/look 1 cellboat,cellcruiser,celltube,cellescort,cellthorn    # one ready, one that has fired

- A ship's own script only cuts the holes and marks them (`cells()` in `fleet_shapes.py`, `launcher()` in `boat.py`). `src/world/silo.js`
  puts the cells in, all of one kind in one draw, and moves the lids and rams. `src/data/silos.js` has the hinges and rams in numbers.
- East: round shafts under thick striped rims, dished caps on the side tubes that take the biggest missile. West: flush square cells
  lined in white, and double doors for the biggest. A clear opening is 2.06 m, 2.6 m for the double doors, 3.2 m across in a side tube.
- The bottom row of the picture is 16 squares: the numbers 1 to 12, then the lamp, rubber, bright and dull steel. The game slides the
  number square along to number each lid.
- Soot, the lamps and their light on the walls are added by the game.

## The missiles

    pip install pillow numpy                         # besides bpy
    $B tools/blender/missiles.py                     # Kolun, Verstak and Zhernov (about three minutes each)
    $B tools/blender/missiles.py kolun 512           # one, small and rough, to try something (half a minute)
    $B tools/blender/missiles_west.py                # the Western Bailiff, Wayfarer and Magistrate, same options
    node tools/missilelook.mjs /tmp/look kolun       # four builds side by side, as the game draws them, and how wide they fold
    node tools/missilelook.mjs /tmp/look kolun close # noses, middles and tails up close
    node tools/missilelook.mjs /tmp/look kolun moves # the booster dropping, the wings swinging out, the intake opening

`missile_kit.py` is the toolbox both scripts share: the worn paint, glass and lenses, panel lines and stencils, and shapes such as
nozzles, spines and lattice fins. Each `.glb` holds every part you can pick, as a node named `slot.id` after the ids in
`src/data/weapons.js`, plus `base`, `booster` and, on three of them, `cover`. `src/world/missile-model.js` shows the ones a build
uses. A new part needs a node here to be seen.

Notes on a node tell the game how it moves. The full list is at the top of `missile_kit.py`. The main ones are `fold_x` and
`fold_z` (how a fin lies down), `when` (`fins` open at the hatch, `wings` once the booster has gone, `intake` last), `jets` (where
fire comes out) and `rear` (it moves back with a longer motor).

Outside shape and paint only. They should look like something in an old photograph, not a toy: one dull colour each, smooth noses,
thin fins, small stencils, soot and wear. No bright bands, big numbers or names. The parts are drawn a little stout and `slim()`
pulls them in at the end, by the amount in `THIN` at the foot of each script, so measure widths with `missilelook.mjs`.

Folded, the body has to clear a 2 m hatch. From the centre line the widest are the Zhernov at 1.2 m (it lives in the cruiser's side
tubes) and the Magistrate at 0.7 m (in the 2.6 m hatches).
Afterwards run `squeeze.py` on the files, then `split.py`.

## The barrels you look along

`gunsight.py` makes `autogun.glb` (the boat's guns) and `deckgun.glb` (the cruiser's), which stand in for the ship's own barrels while
you aim, because your eye is a metre from them. `src/world/gunsight.js` picks one by how long the ship's own barrels are and sizes it to
fit, so a new ship needs nothing. Look at them with `W=1280 H=720 node tools/fxlook.mjs /tmp/look sight overcast boat` (or `cruiser`).

## The consoles

`python -I desk.py` makes the keys, hatch lids, gauges, glass, lamps and paint in `assets/desk/` (or name a few: `desk.py key,gauge`).
Each piece is a shape and a lamp, seen from above. Most are saved as light and dark only, so one key does for every colour of key, East or
West. `css/desk.css` lays them on; the colours stay in `css/console.css`, `era.css` and `west.css`.

## Rules for a shore target

- The same metres, with the sea and the missile coming from -x, so every target faces -x. The ground is y = 0.
- A target is one node with its wreck beside it, named `<target>_wreck` (`radar_post` has `radar_wreck`). Parts that move
  sit inside it: `dish`, `tracker`, `jam_head`. The flak gun is `aagun`, then `aagun_turn`, then `aagun_tip`.
- In the file the pieces stand on a grid, well apart. The game puts each one where it belongs.
- Which target gets which model: `lookOf` in `src/world/coast.js`. A mission can pick one with `look: 'coastgun'`.
- Military sites only, and nobody in sight. All 34 pieces share one set of pictures: about 39,000 triangles and 2.2 MB once packed.

## The land and the home port

- `src/world/ground.js` draws the ground and works out grass, rock, sand and forest floor by itself. Its heights are `land()` in
  `src/sim/land.js`, the same ones the flights are judged by. Only the mountains behind the last target are for show.
- `land.py` and `trees.py` read CC0 textures and models from polyhaven.com, kept outside the repo. Their names are in `CREDITS.md`.
  Both write a `-big` file as well, which only computers load.
- `src/world/plants.js` draws trees: a flat picture that turns to face you, or within 190 m five of them set round the trunk and across
  the crown. Where each picture sits is in `CELLS` there and `TREES` in `trees.py`. Change both together.
- `src/world/harbour.js` lays out the home port round wherever the ship is, and takes it away when she sails. `PORTS`
  in it says what each side's port looks like: the hills, the trees, and where each piece stands (metres ahead along the quay,
  metres inland, and a turn). The quay's front is z = 0 and the pieces face +z, the water.
- The lit windows (`rooms` in `PORTS`) follow the rows in `rooms()` of `harbour.py`. Change both together.

## The cruiser and the target ships

These have their own two scripts. They are seen from the launch camera's distance or closer, so give them the deck detail too.

    $B tools/blender/fleet_paint.py cruiser      # shape, paint and export in one go (two minutes)
    $B tools/blender/fleet_paint.py escort       # the Western side's first ship
    $B tools/blender/fleet_paint.py thornhaven   # her second
    $B tools/blender/fleet_paint.py all          # every ship. QUICK=1 before it gives a rough, fast version
    node tools/fleetlook.mjs /tmp/look           # pictures in the game's own sea, whole, hit and bared
    node tools/fleetlook.mjs /tmp/look 1 near-cruiser,stern-frigate night   # close up (near-, bow- or stern-), in one light
    node tools/aboard.mjs /tmp/look escort       # in the real game: port, deck, and along both guns
    node tools/ships.test.mjs                    # hatches and guns agree with src/data/ships.js, and ships can be hit

| File | What it does |
|---|---|
| `fleet_shapes.py` | Hulls, masts, and a kit of deck gear: doors, vents, ladders, rafts, boats, wires, lamps. `block()` makes a deckhouse with its detail on. |
| `cruiser.py` | The player's second ship. Hatches, guns, launchers and lids are named parts. |
| `redfleet.py` | The Eastern ships the Western side shoots at: patrol ship, missile boat, tender and launch barge. Targets, like the ones in `fleet.py`. |
| `escort.py` | The Western side's first ship, a light frigate. Same rules as the cruiser. Shares fittings with `fleet.py`. |
| `thornhaven.py` | The Western side's big ship to serve on. The hull and houses are `flagship()` in `fleet.py`, with opening hatches, gun positions and interceptors fitted, so she matches the one the East meets. |
| `fleet.py` | The destroyer, frigate, command ship, missile boat, disguised barge, salvage ship and minesweeper. |
| `fleet_paint.py` | Paints one sheet per ship and writes `assets/models/<name>.glb`. |

Moving parts on a target: `radar_0` onwards (turn about y), `gun_0` onwards, `smoke_0` and `fire_0` (where they burn once hit), and
`sheet_...` (the barge's painted sheets, which fall outwards). A mission makes one with `kind: 'ship'`: see `src/sim/ships.js`.

## Paint, flags and lamps the game adds itself

- `src/world/paint.js` draws what a picture is too coarse for: plate seams, dents between the frames, rust and dirt runs, the wet
  band at the waterline, sky in the windows, and lit windows and pools of lamplight at night. How rusty each ship is: `PAINT`
  in `src/world/ship.js`. So don't paint seams into the pictures.
- It knows a window by where it sits in the picture. The fleet keeps 32 plain swatches in the bottom 2%, and the first two must stay
  `glass` and `room`. The boat's strip is at the top, and glass is the fifth of 21.
- `src/world/rig.js` hangs flags and lamps on empty nodes: `flag_e` ensign, `flag_p` pennant, `lamp_p`, `lamp_g`, `lamp_m`, `lamp_s`
  and `lamp_r` for the sailing lights, and `lamp_d0` to `lamp_d5` for deck lamps, which also light the paint. The flag designs are invented.
- Nothing tall at the bow or stern of the player's ships: it would stand in the gun sight.

## Before you commit a model

    $B tools/blender/squeeze.py assets/models/<name>.glb    # a fifth to a third smaller, and it looks the same
    node tools/weight.mjs                                   # what the game downloads, holds and draws now

`weight.mjs` has the aims for a phone at its top. A model's pictures weigh more in memory than its shape: a 2048 sheet is
22 MB there however small the file is.

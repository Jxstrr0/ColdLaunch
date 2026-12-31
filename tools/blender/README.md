# Ships made in Blender

The ships are built by script, with no window open. To set up once (Python 3.13):

    python3.13 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 pillow scipy

Then, for a ship described in `boat.py`:

    B=/tmp/blender/bin/python
    $B tools/blender/bake.py boat      # builds the shape and works out shade and edges (about a minute)
    $B tools/blender/paint.py boat     # paint, rust, streaks and numbers (half a minute)
    $B tools/blender/export.py boat    # writes assets/models/boat.glb
    node tools/shiplook.mjs /tmp/look  # pictures in the game's own sea

Changing only the paint? Skip `bake.py`. `look.py` makes quick pictures without the game.

| File | What it does |
|---|---|
| `shapes.py` | Boxes, tubes, hull shapes, railings. Shared by every ship. |
| `boat.py` | The player's boat: its shape, moving parts and markings. |
| `bake.py`, `paint.py`, `export.py` | Shared by every ship. Give them the ship's file name. |

## Rules for a ship

- 1 unit is 1 metre, the bow points along +x, y is up, and the waterline is y = 0.
- Moving parts are their own nodes, each with its hinge at its own origin: `hatch_0` onwards (tip about z), `radar`,
  `gun_bow` and `gun_stern` (turn about y), `gun_bow_barrels` (tip about z, inside `gun_bow`) and `gun_bow_muzzle`.
- One set of pictures for the whole ship: colour 2048, roughness and shade 1024, dents 1024, all WebP.
- The boat is about 16,000 triangles and 1.8 MB. It draws in 12 pieces.
- No real ship names, numbers or flags.

## The cruiser and the target ships

These are plainer than the boat and have their own two scripts, because most are only seen from the air.

    $B tools/blender/fleet_paint.py cruiser      # shape, paint and export in one go (two minutes)
    $B tools/blender/fleet_paint.py all          # every ship. QUICK=1 before it gives a rough, fast version
    node tools/fleetlook.mjs /tmp/look           # pictures in the game's own sea, whole, hit and bared
    node tools/ships.test.mjs                    # hatches and guns agree with src/data/ships.js, and ships can be hit

| File | What it does |
|---|---|
| `fleet_shapes.py` | Hulls, masts, railings and windows for these ships. |
| `cruiser.py` | The player's second ship. Hatches, guns, launchers and lids are named parts. |
| `fleet.py` | The destroyer, frigate, command ship, missile boat, disguised barge, salvage ship and minesweeper. |
| `fleet_paint.py` | Paints one sheet per ship and writes `assets/models/<name>.glb`. |

Moving parts on a target: `radar_0` onwards (turn about y), `gun_0` onwards, `smoke_0` and `fire_0` (where they burn once hit), and
`sheet_...` (the barge's painted sheets, which fall outwards). A mission makes one with `kind: 'ship'`: see `src/sim/ships.js`.

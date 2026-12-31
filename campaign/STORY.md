# The story

**Spoilers. This gives away the ending.** Names in {braces} come from `names.js`.

## The idea

A missile sank the {lost} in her own water, and everyone ashore says the other side did it. It was a red test missile, the first that could choose its own target. The player spends the game climbing towards that same kind of weapon, and gets to decide whether to fire it.

So the story and the tech tree are one climb. Every step up takes some of the work, and some of the choice, out of the player's hands.

## The three acts

Each act jumps ahead some years. No year is ever shown. The gear, the radio and the captain's age show it.

### Act one: Cold Water (written, five missions)

A small missile boat and missiles flown by hand. Late in the act they can fly themselves and be corrected.

| | Mission | Has to go | Extra | What the briefing gets wrong |
|---|---|---|---|---|
| 1 | Open the Door | Gannet Head radar | Shore bunker | "No guns on this shore" |
| 2 | Thick Walls | Harrow Point bunker | Harrow mast | A launcher that isn't there |
| 3 | Past the Ridge | Sallow Ridge site | | It can't hit ships at all |
| 4 | Slow Lift | Lantern Rock radar, Cutler's Reach bunker | | Who gets shelled |
| 5 | What the Tape Says | Corran Point radar and ridge guns | Recording cabin | What the cabin is for |

In mission five, Fonar orders the recording cabin destroyed. The player answers by firing at it or leaving it alone, never by picking from a menu. The tape (cabin spared) and the casing (mission four won) decide which of four endings plays.

### Act two: Long Reach (written, five missions)

Eleven years on, aboard the cruiser {cruiser}, with big angled tubes along her sides. The same captain, greyer, and the same radar operator, now senior. The player draws a missile's route and picks where it ends. {engineer}, from a bureau with no name, comes along and records every route.

| | Mission | Has to go | Extra | What the briefing gets wrong |
|---|---|---|---|---|
| 6 | New Paint | Farrow Island radar | Farrow battery | The position on the chart |
| 7 | Decoy Fleet | Contacts two and three | Contacts one and four, both fake | How many are real |
| 8 | The Long Way Round | Tarn Hill jammer, paired battery | The {blueship}, which moves | Where the {blueship} is |
| 9 | Signed For | Osten guns and bunker | Long shed | What is in the shed |
| 10 | Four Contacts | Contacts one to three | Contact four, which is the Kolodets | That nothing of ours is out there |

Two choices are made with the weapons. In mission nine, the shed holds the launch papers for the night the {lost} was sunk, and the briefing is clearer about it if act one kept some evidence. In mission ten, Fonar orders the player to sink a friend. She can be heard on the radio, clearly if the jammer in mission eight was destroyed and in pieces if not.

The papers (shed spared, guns down) and the Kolodets (spared or not) decide which of four endings plays. In all of them two long crates arrive, and the player learns the reels were for teaching {big}: it flies the way the player does.

The act needs these from the game: a cruiser, ships as targets, and the target words `far`, `off`, `dummy`, `moves`, `jams`, `twin` and `friendly`.

### Act three: Cold Launch (written, four missions)

Nine more years on, still aboard the {cruiser}. {big} comes aboard: two at most, very fast, and it chooses from what it sees. It asks the player once, if there is time.

| | Mission | Has to go | Extra | What the briefing gets wrong |
|---|---|---|---|---|
| 11 | Two Aboard | Stonehead command post | Two heated decoys | That it only takes the target it was sent for |
| 12 | Crowded Water | Two destroyers | Our own minesweeper, in the way | That it knows our ships from theirs |
| 13 | A Clear Road | Cape Orrin radar and battery | Lone Rock, Fonar's own radar | That Fonar suspects nothing |
| 14 | The Same Night | Two missile boats | The {blueship} and the {boat} | "The sea is clear" |

{engineer} wrote "Assumed" on the first launch paper and has kept the reel from that flight. The radar operator takes it across to {blue} in the player's old boat. Fonar then orders {big} into the same fog, and assumes the sea is clear, exactly as on the first night.

The last choice is made with the hatch. Keep it shut, fire and overrule, or do as ordered:

| Ending | When |
|---|---|
| Word for Word | The {boat} is hit |
| As Ordered | The {blueship} is hit, and the {boat} is not |
| The Hatch Stayed Shut | Neither is hit, and {big} was never fired |
| It Asked | Neither is hit, and {big} was fired |

Lines inside each ending change with what was kept from acts one and two.

## Rules for writing it

- The player never steers the ship. The captain says so on day one, and again when it matters.
- Losing never ends the campaign. It makes the next mission worse.
- Hit ships are left by their crews in good order. Everyone reaches the boats, and nobody shoots at boats.
- Something in every briefing is wrong, and the player finds out by looking.
- Military targets only. Nobody is shown being hurt. The {lost}'s crew reached the rafts, and the cabin is empty.
- From act two on the missiles fly themselves from over the horizon, so the player's hands are on the gun. Every late mission but the first, which shows how safe distance can be, sends something back (`threats`). Hits are something the radar reports. Everyday lines marked `near` are for hand-flown missiles only, and `far` for the rest. `hand` and `self` go by the missile instead: one flown by hand, or one that flies itself. `regular` is never said by a stand-in at the radar.
- Radio lines are short enough to read while steering: 115 characters at most, everyday ones 60.
- The captain is dry and never shouts jokes. Radar is exact and asks the awkward question. Fonar never explains.

## How the files work

- `campaign.js`: which mission is next and what earlier ones changed. `open(state)`, `record(state, result)`, `radio(...)`, and `ending(state)`, which is the closing scene when an act has just finished.
- `names.js`: every invented name except the missiles, which live in `src/data/weapons.js`.
- `record` wants `hit`, `fooled` (dummies hit) and `big` (true if the big missile was fired at all).
- `{engineer}` is never called he or she, so any name fits.
- `red/`: one file per mission, plus everyday radio lines and each act's endings.
- `when` on a radio line can only ask about earlier missions, because the lines are picked when the mission opens.
- `node tools/campaign.mjs` plays every way through the story and checks the lines.
- Every line has a recording in `assets/voices`, named by `clip()` in `campaign.js` from who speaks and the exact words. Change a single letter and the line is shown but no longer heard, until it is recorded again (that costs credits, so ask Kelbo first). `node tools/voice-lines.mjs` lists the ones that are silent. The recordings are packed one file to a mission: save a new one as `assets/voices/<clip name>.mp3` and run `node tools/voice-pack.mjs`. A line meant to have no voice is marked `quiet: true`.
- The boat's radio callsign is Ryabina, and the crew keep it on the {cruiser}.

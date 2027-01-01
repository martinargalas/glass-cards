# Reference for AI assistants

For an AI assistant that builds or changes a Glass Cards dashboard in someone's Home Assistant.
People: start with [Build with AI](build-with-ai.md). Asked to change a look, a size or a material: [Changing a dashboard](ai-changes.md).

> General Home Assistant guides – the one your connection to Home Assistant may bring too – tell you to use
> *sections* views, `tile` cards and `grid_options`. Inside a glass dashboard this page comes first: one
> `panel` view, glass cards, `view_layout`.

## Work in this order

1. **Look at the home.** List its areas, then the entities in them with their states. Use only entity
   ids you have read – never guess one from a room's name. The rooms are only as good as the areas in Home Assistant:
   tell the user which devices have none, or sit in the wrong one, and ask before you guess where they belong.
2. **Check what is there.** Glass Cards must be installed. List the dashboards, and read the one you
   were asked to change before you change it.
3. **Make a new dashboard** unless you were asked to change an existing one. Its address needs a hyphen
   (`glass-ai`). Never overwrite the user's current dashboard to try something.
4. **Start small**: one room, right, then the others. The [starter](../examples/ai-starter.yaml) is the
   structure to copy; the [rooms example](../examples/ai-rooms.yaml) a finished look, for when they want it refined;
   the [windows example](../examples/ai-windows.yaml) Security, Energy and Climate for the side dock – copy these from the start.
5. **Read each card's page** in `docs/cards/` before you use it. Its *Options* and *Look* tables list
   everything the card takes (for an appliance the *Sensors* table too). An option that isn't there does nothing.
   Two exceptions: an appliance takes every option of the [tile](cards/tile.md) too (`size`, `image`, `color`…), and a
   panel or card takes `glass`, its own [material](appearance.md#materials).
6. **Change only what was asked.** Read the dashboard again before every change: the user may have
   edited it in Dashboard Studio meanwhile.
7. **Look at the result**, or ask the user for a screenshot, by day and on a phone.

Building a dashboard needs no lights switched, doors unlocked or music played.

## How a dashboard is put together

One view of type `panel` holds one card, `custom:glass-dashboard`. Everything else is inside it:

```
view (type: panel)
└─ custom:glass-dashboard      look, wallpaper, day and night
   ├─ overlay:                 what floats: docks, pop-ups, notifications
   ├─ header: top: left:       areas, by the preset
   └─ main:                    panels
      └─ custom:glass-panel    arranges cards: row | column | grid
         └─ cards
```

- `preset: single` has the area `main` only – best with rooms picked in a dock.
- `preset: sidebar` adds a full-height column, `left` – for weather and a calendar always in sight. Asked for
  one room at a time? `single`, on a wall tablet too.
- Cards go in a `glass-panel`, not in Home Assistant's grid or stacks.
- A photo as the wallpaper, and the user wants to see more of it: `fold_panels: true` on the dashboard lets them drag
  a panel away by its edge (tablets and computers). Off unless they ask. A card beside the panel gets `when_folded: top-right` (nine places:
  `top` / `middle` / `bottom`, with `-left` / `-right`) or `hide` to clear the picture while the panel is gone.
- In a grid a card's size is `view_layout: { span: 2, row_span: 2 }`; the row's height is the panel's
  `row_height`, or `row_heights: 205px 205px 230px` for each row.

### Height

A tablet's screen is about 800 px high. Home Assistant's header takes 56 and the bottom dock 90, so about 620 are
left for the rows and gaps: three rows of 190 px, or 184 / 198 / 128 with a bar on top. Without the header 56 more. Set
`pages: true` and `pages_avoid_dock: true` on the rooms' panel: rows that don't fit go to the room's next page
instead of under the dock. On a phone the panel scrolls.

| Card | Room it needs |
| --- | --- |
| Large tile, appliance | 1 column, a row of 190 px |
| Thermostat, `layout: dial` | 2 columns (or a wide one, `2.8` beside `1`s), 2 rows |
| Blind, `layout: vertical` | 1 column, 2 rows |
| Lights, `layout: ring` | 1 column, 2 rows |
| Media player, `show: player` | 2 columns, a row of 230 px; 184 px with `volume_bar: vertical` (lower, it shows only a cut-off cover) |
| Lights, `layout: bars` | about 65 px a light and 45 for the title: three lights need 240 px |
| Small tile, weather `variant: tile`, a camera's picture | a row of 128 px |
| Alarm, the whole panel | about 230 px high – for a pop-up, not for a room's grid |

A dock with names holds about six rooms on a tablet; more of them scroll. Ask which rooms matter, or put the rest in a pop-up.

### Rooms

A dock with a `group` picks a room; a card shows for its room with a condition. The `id` must match exactly:

```yaml
# in overlay
- type: custom:glass-dock
  group: room
  items: [{ name: Kitchen, id: kitchen }]
# in a panel in main
- type: custom:glass-tile
  entity: light.kitchen
  visibility: [{ condition: select, group: room, id: kitchen }]
```

The first item shows until another is picked; after that the browser tab remembers. Up to version 1.12.4 it remembers by
the group's name for every dashboard: if the user has another glass dashboard, give yours a group of its own
(`home_ai_room`), or it can open empty.
The dashboard keeps room for the docks by itself: leave `dock_space` out.

### Pop-ups

A `glass-popup` in `overlay` has a `hash`. A dock item opens it with `link: "#lights"`, any other card
with `popup_link: "#lights"`. Quote it: in YAML an unquoted `#` starts a comment.

### Phones

The same dashboard serves the phone. Put what differs under `responsive: { mobile: { … } }` of a card or
a panel – at least fewer `columns` for each grid. A `span` larger than the phone's `columns` breaks the grid:
give that card its own.

```yaml
view_layout: { span: 4 }
responsive: { mobile: { view_layout: { span: 2 } } }
```

## Which card

| The user has | Card | Note |
| --- | --- | --- |
| A light or a plug you only switch on and off, one sensor | [`glass-tile`](cards/tile.md), small | one column: half the width of an appliance, in the low row |
| Lights with more to set (brightness, white, colour) | [`glass-light`](cards/light.md), `layout: bars` | a room's lights together in one card, one bar each |
| One light whose colour or white matters (an LED strip, bedside lamps) | [`glass-light`](cards/light.md), `layout: ring` | a glass ring; needs one column and two rows; after version 1.12.4 |
| A TV, a fan, a device with a level | [`glass-tile`](cards/tile.md), `size: large` | a picture or a big icon and a level bar, `span: 2` |
| A washer, dishwasher, oven, coffee machine, vacuum, purifier | [`glass-appliance`](cards/appliance.md) | set `view: tile` and `kind`; it finds the other sensors of known integrations |
| A thermostat, a radiator, an air conditioner | [`glass-thermostat`](cards/thermostat.md) | `layout: dial` needs two rows |
| A blind, a gate, a garage door | [`glass-blind`](cards/blind.md) | |
| A speaker or a player with its library | [`glass-media`](cards/media.md) | |
| An alarm clock (a bedroom, a kids' room) | [`glass-alarms`](cards/alarms.md) | needs no entity, the user adds the alarms in the card; not `glass-security`, that is the house alarm |
| A camera | [`glass-camera`](cards/camera.md) | |
| An alarm | [`glass-security`](cards/security.md) | |
| The weather | [`glass-clock-weather`](cards/clock-weather.md) | `variant: tile` for a grid |
| A whole room on one tile | [`glass-room-card`](cards/room-card.md) | for an overview of rooms |
| What is on right now | [`glass-now`](cards/now.md) | |
| What happened at home and who did it | [`glass-activity`](cards/activity.md) | in a pop-up; list its entities in groups |
| Rooms on several floors | [`glass-tabs`](cards/tabs.md#floors-of-the-house) with a panel's `floor_group` | the floors come from Home Assistant; `dock: left` puts them at the dock |
| Short facts in a line | [`glass-status-bar`](cards/status-bar.md) | |

All of them: [the cards](README.md#the-cards).

## Taste

- Six to eight cards a room. The rest belongs in a card's [sidebar](sidebar.md) or a pop-up.
- **The weather and the appliances open a sidebar** without being asked for: the card stays small, the details are one
  tap away. A device's card opens **that device's** sidebar, not a window of a whole topic. What to put in each: [Sidebars](ai-changes.md#sidebars).
- One large card a room – the climate or the player – and smaller ones round it.
- **Mix the sizes.** Each room has something tall (`row_span: 2`), something wide, and at least two small
  tiles. A room of equal rectangles looks heavy, however tidy it is: [Rooms to copy](ai-changes.md#rooms-to-copy).
- **A simple light is a small card.** `supported_color_modes: [onoff]`, or a plug behind a lamp: a small
  `glass-tile`, one column, half of an appliance (`span: 2`). Never `size: large`, never a wider `span`. A light
  that dims goes into the lights' card; a single lamp used mostly as a switch may stay a small tile too.
  A room with **one** light has no lights' card (it would be half empty): the light is a small tile.
- **At most one number on a small tile a screen** (humidity, light, hot water): such a tile is filled with the accent as
  if it were on, and two of them shout louder than the lamps. More numbers go into one `glass-graph` with tabs.
- **An important or good-looking appliance is large**, with its picture: a coffee machine, a vacuum, a purifier, an oven.
  Small tiles are for lamps, plugs and sensors.
- **Two coloured devices on a screen**, one `#7c8cf0` and one `#5fb3a6`. More of them go to the room's next page or
  below the first screen: [Pictures and colours](ai-changes.md#pictures-and-colours).
- Fill the grid's rows, but never by stretching: a small `glass-tile` stays one column wide. A row that comes out
  short gets the weather, a camera or one more small device (a window, a plug, a door), or the lights
  move into one card, `layout: bars`. Only a room with one or two devices has `span: 2` each and the rest empty.
- One `accent` for the dashboard; the side dock shows its open item in it (`indicator: accent`), the rooms' dock in
  white (`indicator: light`). Leave out `color` on the cards unless the user asks.
- **Themes** (after version 1.12.4): `palette: lagoon` (`harbour`, `ember`, `grove`, `slate`, `dune`) sets three colours at once. Give the
  coloured devices `color: accent-2` and `color: accent-3` instead of a hex, so the whole dashboard follows when the user picks
  another theme. The user's own three: `palette: custom` with `custom_palette`. See [Theme colours](appearance.md#theme-colours).
- **Gradients** (`card_background`, after version 1.12.4) only when the user asks, and on one card a screen: see [Card backgrounds](appearance.md#card-backgrounds).
- A house that follows the weather behind the cards is one block, `house: { scene: modern, pictures: online }` (`online` = its pictures from GitHub: ask the user first; without it only a photo) – [how](live-weather.md#in-yaml). The user's own photo is
  made in Dashboard Studio only: point them to [the steps](live-weather.md#your-own-house), don't write `own` yourself.
- Leave materials alone at first: `look` sets them all. `apple-home` for tiles on the wallpaper,
  `light` for a weak tablet. Which part takes which material: [Where liquid glass belongs](ai-changes.md#where-liquid-glass-belongs).
- Names and texts in Home Assistant's language (`language` in its config), whatever language you chat in; units, currency
  and formats as set there. Numbers from entities convert by themselves, those you type (a target, a rule's limit) don't.
- Short names: the room is already picked, so *Floor lamp*, not *Living room floor lamp*.
- Leave out entities that are `unavailable`, diagnostic ones and duplicates.

## Common mistakes

| Mistake | Instead |
| --- | --- |
| The view isn't of type `panel` | `type: panel` with the one `glass-dashboard` card |
| `glass-popup` or `glass-dock` in `main` | in `overlay` |
| Options of other cards (Mushroom, Bubble Card, `card_mod`) | only those on the card's page |
| `link: #lights` | `link: "#lights"` |
| Weather straight in a pop-up: white text on light glass by day | in a `glass-panel` with `role: sidebar` |
| A picture path that doesn't exist | leave `image` out: the card shows an icon. The user can [make one](device-pictures.md) |
| A camera says *Configuration error* | the WebRTC Camera integration is missing: `live_card`, see [Pop-ups in the same style](ai-changes.md#pop-ups-in-the-same-style) |
| A vacuum's switch does nothing (up to version 1.12.4) | `tap_action: { action: perform-action, perform_action: vacuum.start, target: { entity_id: vacuum.roomba } }`; later versions start it and send it home |
| A lock, a gate, a garage door, a valve or a fireplace on a wall tablet acts with one tap | `show_toggle: false` and `buttons` in its [sidebar](ai-changes.md#sidebars); hiding only the tap leaves the small switch in the corner, it would unlock the door |
| A tap on a small tile opens Home Assistant's own dialog (a sensor does by default) | a number: `charts`, its own sidebar; yes / no: `tap_action: { action: none }` |
| An alarm as a `glass-tile` (up to version 1.12.4 it says *On* while disarmed) | [`glass-security`](cards/security.md) |
| `tap_action: { action: more-info }` on an appliance: Home Assistant's plain dialog instead of its sidebar | leave `tap_action` out |
| `demo: true` left in | remove it, or the cards show the made-up home, not the user's |
| A dishwasher as a `glass-tile` | `glass-appliance`, which knows its program and time left |
| `text: "{value}° outside"` shows `60.8 °F° outside` | `{value}` brings its unit by itself; with `precision: 0` it is a bare number and `{value}°` is right |
| A humidity sensor as a `glass-thermostat` in a low row: its number is cut off | a small `glass-tile`; the thermostat card with a sensor needs a row of 190 px |

## Before you say it's done

- Every entity id exists.
- Every dock `id` has cards, every `link` its pop-up.
- `demo: true` is gone.
- You told the user the address, what you left out and why.
- You asked whether to find pictures of the user's own appliances for the large cards: [how](ai-changes.md#ask-about-the-users-own-devices).
- Fine changes are quicker by hand: point the user to [Dashboard Studio](studio.md).

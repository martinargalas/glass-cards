# Reference for AI assistants

For an AI assistant that builds or changes a Glass Cards dashboard in someone's Home Assistant.
People: start with [Build with AI](build-with-ai.md).

> General Home Assistant guides – the one your connection to Home Assistant may bring too – tell you to use
> *sections* views, `tile` cards and `grid_options`. Inside a glass dashboard this page comes first: one
> `panel` view, glass cards, `view_layout`.

## Work in this order

1. **Look at the home.** List its areas, then the entities in them with their states. Use only entity
   ids you have read – never guess one from a room's name.
2. **Check what is there.** Glass Cards must be installed. List the dashboards, and read the one you
   were asked to change before you change it.
3. **Make a new dashboard** unless you were asked to change an existing one. Its address needs a hyphen
   (`glass-ai`). Never overwrite the user's current dashboard to try something.
4. **Start small**: one room, right, then the others. The [starter](../examples/ai-starter.yaml) is the
   structure to copy.
5. **Read each card's page** in `docs/cards/` before you use it. Its *Options* and *Look* tables list
   everything the card takes (for an appliance the *Sensors* table too). An option that isn't there does nothing.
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
- In a grid a card's size is `view_layout: { span: 2, row_span: 2 }`; the row's height is the panel's
  `row_height`, or `row_heights: 205px 205px 230px` for each row.

### Height

A tablet's screen is 800 px high, about 690 of them free above the dock: three rows of 205–230 px at most. Set
`pages: true` and `pages_avoid_dock: true` on the rooms' panel: rows that don't fit go to the room's next page
instead of under the dock. On a phone the panel scrolls.

| Card | Room it needs |
| --- | --- |
| Large tile, appliance | 1 column, a row of 190 px |
| Thermostat, `layout: dial` | 2 columns, 2 rows |
| Blind, `layout: vertical` | 1 column, 2 rows |
| Media player, `show: player` | 2 columns, a row of 230 px |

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

The first item shows until another is picked; after that the browser tab remembers.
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
| A light, a plug, a TV, one sensor | [`glass-tile`](cards/tile.md) | `size: large` has a picture or a big icon and a level bar |
| Several lights of a room together | [`glass-light`](cards/light.md) | |
| A washer, dishwasher, oven, coffee machine, vacuum, purifier | [`glass-appliance`](cards/appliance.md) | set `view: tile` and `kind`; it finds the other sensors of known integrations |
| A thermostat, a radiator, an air conditioner | [`glass-thermostat`](cards/thermostat.md) | `layout: dial` needs two rows |
| A blind, a gate, a garage door | [`glass-blind`](cards/blind.md) | |
| A speaker or a player with its library | [`glass-media`](cards/media.md) | |
| A camera | [`glass-camera`](cards/camera.md) | |
| An alarm | [`glass-security`](cards/security.md) | |
| The weather | [`glass-clock-weather`](cards/clock-weather.md) | `variant: tile` for a grid |
| A whole room on one tile | [`glass-room-card`](cards/room-card.md) | for an overview of rooms |
| What is on right now | [`glass-now`](cards/now.md) | |
| Short facts in a line | [`glass-status-bar`](cards/status-bar.md) | |

All of them: [the cards](README.md#the-cards).

## Taste

- Six to eight cards a room. The rest belongs in a card's [sidebar](sidebar.md) or a pop-up.
- One large card a room – the climate or the player – and smaller ones round it.
- Fill the grid's rows: spans in a row add up to its `columns`. A room with one or two devices is the
  exception: `span: 2` each and leave the rest empty, rather than one card across the whole screen.
- One `accent` for the dashboard. Leave out `color` on the cards unless the user asks.
- Leave materials alone at first: `look` sets them all. `apple-home` for tiles on the wallpaper,
  `light` for a weak tablet.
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
| `demo: true` left in | remove it, or the cards show the made-up home, not the user's |
| A dishwasher as a `glass-tile` | `glass-appliance`, which knows its program and time left |

## Before you say it's done

- Every entity id exists.
- Every dock `id` has cards, every `link` its pop-up.
- `demo: true` is gone.
- You told the user the address, what you left out and why.
- Fine changes are quicker by hand: point the user to [Dashboard Studio](studio.md).

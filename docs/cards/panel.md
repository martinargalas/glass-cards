# Panel

`custom:glass-panel`

A glass frame that arranges other cards in a row, a column or a grid. The panel owns the glass (and the blur); glass cards inside are drawn flat on it, which keeps a full dashboard fast.

![Panel](../images/cards/panel.webp)

## Uses

Grouping cards – a room's controls, the side column, a grid of room cards.

## Quick start

```yaml
type: custom:glass-panel
layout: grid           # row | column | grid
columns: 3
gap: 14
padding: 20
title: Living room     # optional heading
icon: mdi:sofa
cards:
  - type: custom:glass-light
    lights: [light.living_room]
  - type: custom:glass-thermostat
    entity: climate.living_room
```

How each card inside takes its room (`view_layout: grow / basis / span…`) is explained in [Layout → Panels](../layout.md#panels).

## Features

### Sections that fold away

`collapsible: true` turns the title into a header with an arrow: the cards stay hidden until it's tapped (`open: true` – open to start). `description` adds a short line under the title – what the cards below are for. A pop-up of many parts stays short: each folds away, as the demo's **More** pop-up.

```yaml
type: custom:glass-panel
glass: none
collapsible: true
title: Alarms
icon: mdi:alarm
description: Wake-up alarms – their times, days and sound
cards:
  - type: custom:glass-alarms
```

### Folding away by its edge

On a dashboard with [folding panels](dashboard.md#folding-panels) on, a panel with a grid of cards folds away as you drag its left or right edge, column by column. `fold: false` keeps this one in place – in the editor **Folds away by its edge**.

### A strip you swipe

A row can scroll sideways: the cards keep their width, the ones that don't fit wait past the edge and a swipe brings them in. Each stops in line with the panel's left side; with a mouse you drag the strip. It keeps a long list short on a phone – in the demo's **Devices** each category is one strip.

![Devices on a phone, a strip for each category](../images/rooms/phone-devices.webp "phone")

In the editor pick the **Line** layout and turn on **Swipe sideways**. **Card width (swipe)** sets how wide each card is – choose it so that a piece of the next card shows, a sign there is more. **Strip past the sides** lets the cards run to the edge of the screen instead of ending at the panel's margin.

A grid on a tablet and a strip on a phone:

```yaml
type: custom:glass-panel
glass: none
title: Lights
icon: mdi:lightbulb-group-outline
count: true
layout: grid
min_column_width: 168
row_height: 150
responsive:
  mobile:
    layout: row
    scroll: true
    item_width: 150
    scroll_bleed: 19      # the panel's distance from the screen's edge
cards:
  - { type: custom:glass-tile, entity: light.floor_lamp, size: small }
  - { type: custom:glass-tile, entity: light.sofa_lamps, size: small }
  - { type: custom:glass-tile, entity: light.reading_lamp, size: small }
```

A grid scrolls too, up and down: set its **Row height** and **Panel height** and turn on **Scroll up and down** – the rows that don't fit scroll inside the panel.

### Pages

`pages: true` fits the panel to the screen of a tablet (a Nest Hub Max, an iPad on the wall): only as many rows of cards as fit under the header, the rest on the next pages. It is counted on each screen itself – a phone or a big monitor gets its own number of pages; in Dashboard Studio, the device picked for the preview. A page breaks only between rows that no card spans; a card can start one of its own with `view_layout: { page_break: true }` (Studio: ⋮ → **Start a new page here**).

The pages turn from the menu: a tap on the room picked in a dock with a `group` (at the bottom or the side) shows the next page, the dots under it pick one. A swipe up / down on the cards and the mouse wheel turn them too. Without such a menu the panel shows its own dots at its right edge (`page_dots`). Another room starts at its first page.

Only the page shown works: the other pages' cards are neither drawn nor laid out – no glass rendered, a camera doesn't stream until its page shows. A page turns in one short move, its glass drawn once it has arrived.

```yaml
type: custom:glass-panel
layout: grid
column_widths: 2.8 1 1 1 1
row_heights: 230px 250px 150px 230px auto
pages: true
pages_avoid_dock: false   # true: no card under the bottom dock
pages_fill: false         # true (grid): all on one page – its rows grow alike down to the screen's bottom
pages_off: [bedroom]      # rooms (select-group ids) that keep scrolling
cards: [...]
```

Pages are for tablets and computers: on a phone the panel keeps scrolling. In Studio's structure the cards of each room are grouped under it – a tap on a room shows it in the preview – and the room shown under its pages.

### Devices by category and room

A Devices pop-up made of the cards themselves: a panel per category, each card its own – opened, set and moved in the editor like any other. Chips in the pop-up's header pick the category (each panel shows for its own with the visibility condition `select`), a drop-down the room: `room_group` keeps only the cards of the room picked – a card's `room`, else its entity's area – and hides a panel with none left. The drop-down lists the rooms the panels offer. On a phone each category can be [a strip you swipe](#a-strip-you-swipe).

![The Devices pop-up](../images/popup/devices.webp)

```yaml
type: custom:glass-popup
hash: "#devices"
bottom_menu: hidden
cards:
  - type: custom:glass-popup-header
    name: Devices
    icon: mdi:devices
    cards:
      - type: custom:glass-tabs
        group: devices
        style: chips
        tabs:
          - { id: all, name: All }
          - { id: lights, name: Lights, icon: mdi:lightbulb-group-outline }
          - { id: blinds, name: Blinds, icon: mdi:blinds-horizontal }
      - { type: custom:glass-tabs, group: devices_room, style: dropdown }   # no tabs: the panels' rooms
  - type: custom:glass-panel
    glass: none
    card_size: { height: auto }   # as tall as its panels: the pop-up scrolls
    cards:
      - type: custom:glass-panel
        glass: none
        title: Lights
        icon: mdi:lightbulb-group-outline
        count: true                  # "3 of 8 on" after the title
        layout: grid
        min_column_width: 168
        row_height: 150
        room_group: devices_room
        visibility:
          - condition: or
            conditions:
              - { condition: select, group: devices, id: all }
              - { condition: select, group: devices, id: lights }
        cards:
          - { type: custom:glass-tile, entity: light.floor_lamp, size: small, tap_opens: panel }
          - { type: custom:glass-tile, entity: light.desk_lamp, size: small, tap_opens: panel, room: Office }
      - type: custom:glass-panel
        title: Blinds
        # … the same, its own id
```

The visibility conditions go on panels inside a panel: a pop-up's own cards always show.

### Floors

`floor_group` keeps only the cards of the floor picked – as `room_group` does with rooms. The floors are offered to a [Tabs](tabs.md#floors-of-the-house) card of the same `group`, which can sit [at a dock](tabs.md#at-a-dock).

```yaml
- type: custom:glass-tabs
  group: floor
  dock: left
- type: custom:glass-panel
  layout: grid
  columns: 3
  floor_group: floor
  cards:
    - { type: custom:glass-room-card, name: Kitchen, entities: [light.kitchen] }     # its light's area says the floor
    - { type: custom:glass-room-card, name: Garden, floor: Garden, entities: [light.garden] }
```

A card's floor is its own `floor` (a floor of Home Assistant or any name), else the floor of its `room`, else the first one its entities' areas are on. The cards and the page keep their size whichever floor is picked. In the editor: **Floor filter**.

### Milky glass behind a page

`scrim: frosted` on a panel that is a page of the dashboard (shown for a dock's button): the wallpaper behind it clouds over while the page is shown, as behind a [pop-up](popup.md#how-it-opens). In the editor: **Behind it**.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `cards` **required** | BaseCardConfig[] | Cards (YAML) |
| `equal_rows` | boolean \| "true" \| "false" | Grid: every card the same height (default on tablets / computers) or each row as tall as it needs (phones). |
| `masonry` | boolean | Grid: each card only as tall as its content, packed into the columns without gaps (left to right, like a wall). |
| `masonry_fill` | boolean | masonry: the cards share out the height the panel has beyond its tallest column |
| `min_column_width` | number | Grid: as many columns as fit at this width (px) instead of a fixed `columns` – e.g. two on a wide phone, one on a narrow one. |
| `layout` | "row" \| "column" \| "grid" | Layout |
| `wrap` | boolean | Wrap rows |
| `scroll` | boolean | Row: a strip that scrolls sideways (swipe), the cards snapping to its start – e.g. rooms on a phone. |
| `item_width` | number \| string | scroll: each card's width (px or CSS); its height is the panel's `height` / the row's |
| `scroll_bleed` | number | scroll: the strip runs this many px past the panel's sides, e.g. to the screen's edges; its first card stays in line |
| `columns` | number | Columns |
| `rows` | number | Rows |
| `column_widths` | string \| (string \| number)[] | grid: own column widths, e.g. "2 1" (shares), "60% 40%", "300px 1" – the number of columns follows. |
| `row_heights` | string \| (string \| number)[] | grid: own row heights, as column_widths. |
| `row_height` | number \| string | grid: every row this tall (px or CSS; after the ones row_heights sets) – with `scroll`, the rows past the panel's height scroll up and down inside it. |
| `gap` | number | Gap (px) |
| `padding` | number \| string | Margin |
| `align` | string | Alignment |
| `justify` | string | Main axis distribution |
| `title` | string | Title |
| `icon` | string | Icon |
| `description` | string | a short line under the title: what the cards below are for |
| `collapsible` | boolean | the title a header that folds the cards away – closed to start (`open: true`: open) |
| `open` | boolean | collapsible: open to start |
| `height` | string | Height |
| `role` | "panel" \| "sidebar" | A top-level surface wherever the panel sits (e.g. inside a pop-up layout): `panel` takes the look's panel glass, `sidebar` the look's side-column material (Apple Home: dark liquid). |
| `bar` | boolean | The material of the liquid glass bars (thermostat, light, period bar) instead of a tile. |
| `pages` | boolean | Pages: only as many rows of cards as fit the screen (under the header, down to the dashboard's bottom), the rest on the next pages – turned from a menu (a tap on the picked room again, its dots), by a swipe up / down or the wheel. A page breaks only between rows no card spans. |
| `page_dots` | boolean \| "true" \| "false" | pages: the panel's own dots at its right edge – default: only while no menu shows the pages |
| `pages_avoid_dock` | boolean | pages: the dock at the screen's bottom keeps its room – no card under it |
| `pages_fill` | boolean | pages, grid: all on one page – its rows (the px ones row_heights sets) grow alike down to the screen's bottom; empty rows (another room's) left out |
| `pages_off` | string[] | pages: picks (a room of the dock, say – ids of a select group) where the panel keeps scrolling |
| `room_group` | string | only the cards of the room picked in this select group (a card's `room`, else its entity's area; `all`: every one) – the panel hidden while none is left; the rooms of its cards are offered to the group's pickers (glass-tabs, the dock) |
| `floor_group` | string | only the cards of the floor picked in this select group (a card's `floor`, else its room's or its entities' area's floor in Home Assistant; `all`: every one) – the floors of its cards are offered to the group's pickers, as with room_group |
| `scrim` | "none" \| "frosted" | a page of the dashboard (shown for a dock's button): frosted – the wallpaper behind it turns to milky glass while it is shown, as behind a pop-up |
| `count` | boolean | after the title: how many cards it shows – and how many of them are on |
| `empty` | string | a line in its place while none of its cards shows – each hidden, or a panel inside with none in the room picked |
| `fold` | boolean | false: this one stays put on a dashboard whose panels fold away by their edges (its `fold_panels`) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tile_glass` | GlassMode | Material of cards inside panels |
| `control_glass` | GlassMode | Material of the items inside |
<!-- /options -->

## Tips

- `glass: none` – an invisible panel, just for arranging.
- `masonry: true` – a grid without gaps, each card as tall as its content.
- `role: sidebar` – the look's side-column material (Apple Home's dark sidebar) even when nested.
- `tile_glass` / `control_glass` – the material of the cards and of the buttons inside.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

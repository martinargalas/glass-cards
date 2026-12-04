# Running now

`custom:glass-now`

Everything that is on in the whole home, one row each – the lights counted per room, the TV, the music, the PC – with a button to switch it off. Machines that work on their own (washer, mower, robot vacuum) show what they're doing instead. When nothing is on, the card disappears.

![Running now](../images/cards/now.webp)

**Good for:** leaving the house; the phone dashboard; checking before bed.

## Quick start

```yaml
type: custom:glass-now
title: Running now
lights:                          # counted together: "3 lights · Living room 2 · Kitchen"
  - name: Living room
    icon: mdi:sofa
    entities: [light.living_room, light.living_room_lamp]
  - name: Kitchen
    icon: mdi:silverware-fork-knife
    entities: [light.kitchen_ceiling, light.kitchen_counter]
items:
  - entity: media_player.living_room_tv
    name: TV
    room: Living room
    icon: mdi:television
  - type: washer
    entity: sensor.washer_job_state
    name: Washing machine
    room: Laundry
  - type: mower
    entity: lawn_mower.garden_mower
    progress: sensor.garden_mower_progress
```

## Tips

- An item's `active:` says what counts as on (default: on, playing, heating…).
- `off_action:` – what the button does instead of `turn_off`; `false` hides it.
- `hide_empty: false` shows “Nothing on” instead of hiding.

## Sidebar

The card can open a sidebar of your own – rows of entities (switches, buttons, values, choices,
graphs, gauges) and any card at all (glass, Home Assistant, HACS). Set it in the editor's
**Sidebar** section, and fill it in Dashboard Studio (**Edit the sidebar**) as you edit the
dashboard: click a row to change it, drag to reorder, “+” adds a row or a card.

```yaml
sidebar_opens: hold          # tap | double_tap | hold – none: no sidebar, the card as before
sidebar_title: Living room   # its title (default: the card's name)
sidebar:
  switches: [light.floor_lamp]
  pills: [sensor.living_room_temperature]
  cards:
    - type: custom:glass-air-quality
      entity: sensor.living_room_air_quality
```

The sidebar is a panel of one column – its parts one under another. In `sidebar`, `order` sets them
top to bottom (`top` – what the card shows by itself, `switches`, `buttons`, `pills`, `selects`,
`counters`, `charts`, `meters`, `cards`; the rest follow in that order), `gap` the px between them,
`padding`, `align` (stretch | start | center | end), `justify`, and `icon` an icon by its title.

`side: left` brings it in from the left edge (default right – e.g. with the dock on the right). Its look
is set as a panel's levels: `glass` / `glass_tint` the window itself, `tile_glass` / `tile_tint` the cards
in it and the boxes of its groups and graphs, `control_glass` / `control_tint` its buttons, chips, values,
switches and − / + (and the controls of its cards). Glass: liquid | dark-liquid | frosted | light | flat |
solid | home | none; a tint is `{ color: [r, g, b], strength: 0–100 }`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `title` | string | Title – E.g. “Running now”; empty = no heading. |
| `lights` | LightGroup[] |  |
| `light_icon` | string | Icon |
| `items` | NowItem[] |  |
| `hide_empty` | boolean | Hide while nothing is on – Off: shows “Nothing on”. |
| `icon_size` | number | the coloured circle of each row, px (36) |
| `density` | "compact" \| "normal" \| "roomy" | row height: compact \| normal \| roomy |
| `dividers` | boolean | lines between the rows (true) |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `light_color` | string | Lights color |
| `button_size` | number | the button on the right, px (36) |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

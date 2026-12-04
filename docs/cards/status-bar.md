# Status bar

`custom:glass-status-bar`

A row of small chips with values and icons: the hot water's temperature, the power from the grid, a running washer with its time left. Chips show only when they matter (`visible`), change colour by rules and can glow, pulse or shake.

![Status bar](../images/cards/status-bar.webp)

**Good for:** the top bar: the home's state at a glance.

## Quick start

```yaml
type: custom:glass-status-bar
items:
  - entity: sensor.hot_water_temperature
    icon: dot                       # a coloured dot instead of an icon
    text: Hot water {value}°
    color: blue
    rules:
      - { above: 45, color: orange }
  - entity: sensor.grid_power
    format: power                   # 1240 W → 1.2 kW
    abs: true
    icon: mdi:arrow-up-bold
    rules:
      - { below: 0, icon: mdi:arrow-down-bold, color: green }
  - entity: sensor.washer_remaining_time
    icon: mdi:washing-machine
    animation: shake
    visible: { entity: sensor.washer_job_state, state_not: [none, finish] }
```

### Other layouts

| `layout` | |
| --- | --- |
| *(chips)* | the default row of chips |
| `list` | plain rows – icon and text – e.g. in a side column |
| `pills` | equal pills in a grid with a round icon button and a name over the text; `detail: last_triggered` adds "5 min ago" on the right – a neat automation list |
| `figures` | figures side by side, the name small over the value |

A `select` / `input_select` item with `dropdown: true` becomes a drop-down of its options.

## Tips

- `entities: [...]` with `aggregate: sum` adds several sensors into one chip.
- Rules and conditions are explained in [Actions and conditions](../actions-and-conditions.md).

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
| `items` **required** | ChipConfig[] |  |
| `wrap` | boolean | Wrap to more rows |
| `pack` | boolean | wrap: reorder the chips so each row is as full as it can be (order kept within a row) |
| `pack_animation` | boolean | pack: chips glide to their new place (default true) |
| `gap` | number | Gap |
| `align` | "start" \| "center" \| "end" | Alignment |
| `size` | number | chips: their height in px (default 36) – the text and icon grow with it |
| `layout` | "chips" \| "list" \| "pills" \| "figures" | Layout |
| `detail` | string | Pills: an attribute of each item's entity on the right (times are shown relative). |
| `columns` | number | Columns |
| `pill_height` | number | Pill height |
| `graph` | GraphConfig | A soft history line under the items (figures). |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `pill_color` | string | pills: a tint over the pill (a colour alone gives it frosted glass), its height in px |
| `icon_on_glass` | material | pills: the icon's material while on (icon_glass is the one while off) |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

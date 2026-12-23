# Status bar

`custom:glass-status-bar`

A row of values with their icons – the alarm, the power from the grid, a running washer with its time left. Items show only when they matter (`visible`), change colour by rules and can glow, pulse or shake. The same items can be tiles, figures with a ring or bars.

![The rooms dashboard's status: secured, 2.5 kW from the grid](../images/cards/status-bar.webp)

## Uses

- **The top of a dashboard** – the home's state at a glance.
- **A dock's status pill** – one item at a time, where there is little room.
- **A page's key numbers** – energy used, made and bought, each on a tile of its own colour.
- **Shares** – how much of the solar power the home used, as a ring.
- **Where it went** – a bar per room, as long as its share.
- **An automation list** – pills with when each last ran.

## Quick start

```yaml
type: custom:glass-status-bar
items:
  - entity: alarm_control_panel.home_alarm
    icon: mdi:shield-check-outline
    text: Secured
    visible: { state_not: [disarmed] }
  - entity: sensor.grid_power
    format: power                   # 1240 W → 1.2 kW
    abs: true
    icon: mdi:arrow-down-bold
```

## Layouts

`layout` picks how the items are drawn.

### Chips

The default: a row of chips.

![Chips](../images/cards/status-bar.webp)

### One at a time

`layout: rotate` – one item at a time: the next slides in after a few seconds. The bar is as wide as its widest item, and an item hidden by `visible` is skipped.

![One item at a time](../images/status-bar/rotate.webp)

```yaml
type: custom:glass-status-bar
layout: rotate
rotate: 4                  # seconds each item stays (default 4)
rotate_direction: up       # up (default) | left
pill_glass: frosted        # the capsule around the items (default: none)
pill_color: accent
items:
  - { entity: alarm_control_panel.home_alarm, icon: mdi:shield-check-outline, text: Secured }
  - { entity: sensor.active_power, icon: mdi:arrow-down-bold, format: power, abs: true }
```

In a [dock](dock.md#a-status-pill) leave `pill_glass` out: the dock draws the capsule.

### Tiles

`layout: tiles` – a page's key numbers: each on a tile of its own colour (`color`), its icon and name over a large value, `secondary` under it; `tile_glass` is their material.

![Tiles](../images/status-bar/tiles.webp)

### Figures

`layout: figures` – figures side by side, the name small over the value. `ring:` adds a ring over them – a share 0–100 (or its `max`), its value and name inside.

![Figures with a ring, in a panel](../images/status-bar/figures.webp)

### Bars

`layout: bars` – a row each: the name, a bar as long as its share of the largest (or the item's `max`), the value and `secondary`. `bar_glass` is the track's material; `sort`, `top` and `other` keep the largest few and add up the rest.

![Bars, in a panel](../images/status-bar/bars.webp)

### List and pills

`layout: list` – plain rows, icon and text, e.g. in a side column. `layout: pills` – equal pills in a grid with a round icon button and a name over the text; `detail: last_triggered` adds "5 min ago" on the right – a neat automation list.

## Features

### Colour and motion

`color` gives an item its colour, `rules` change it by the value – and the icon and text with it. `animation: glow`, `pulse` or `shake` draws the eye – a washer that's done shakes.

```yaml
items:
  - entity: sensor.hot_water_temperature
    icon: dot                       # a coloured dot instead of an icon
    text: Hot water {value}°
    precision: 0                    # needed here: without it {value} brings its own unit (49 °C)
    color: blue
    rules:
      - { above: 45, color: orange }
  - entity: sensor.washer_remaining_time
    icon: mdi:washing-machine
    animation: shake
    visible: { entity: sensor.washer_job_state, state_not: [none, finish] }
```

Rules and conditions are explained in [Actions and conditions](../actions-and-conditions.md).

### Material and colour

`pill_glass` and `pill_color` set the chips' material and colour, or the capsule's with `layout: rotate`. In the editor: **Appearance → Chips** or **Capsule**; the text, the icons and the night look are there too.

### A sidebar from a tile

`sidebar_opens: tap` and a `sidebar:` open your own sidebar from the card – here the energy tiles open the power right now and its graph.

![The tiles' sidebar: the power now and its graph](../images/status-bar/sidebar.webp)

```yaml
sidebar_opens: tap
sidebar:
  title: Energy now
  height: auto
  pills: [sensor.house_consumption, sensor.pv_power]
  charts:
    - { entity: sensor.house_consumption, hours: 12, color: "#5fb3a6" }
```

### Drop-downs

A `select` / `input_select` item with `dropdown: true` becomes a drop-down of its options.

### Values from statistics

In Dashboard Studio: an item → *Over a period*. The whole set-up with a period bar or a pop-up's dock: [Day, Week, Month, Year](../periods.md).

`statistic:` on an item (or its `secondary`, or the `ring`) shows Home Assistant's long-term statistics
instead of the state – how much a meter went up today or this month, as HA Energy counts it:

```yaml
statistic: { period: month }                     # this month so far
statistic: { period: day, offset: -1 }           # yesterday
statistic: { period: bar, group: energy }        # the period picked on a glass-period-bar
statistic: { period: day, type: max }            # change (default) | max | min | mean
```

An energy page, period by period (the meters as HA Energy has them):

```yaml
type: custom:glass-status-bar
layout: tiles
columns: 4
items:
  - name: Used
    icon: mdi:home-lightning-bolt-outline
    color: "#30D158"
    entity: sensor.total_load
    statistic: { period: bar, group: energy }
    secondary:
      entities: [sensor.grid_import, sensor.total_load]
      statistic: { period: bar, group: energy }
      aggregate: rest
      text: "{value} {unit} without the grid"
```

### Several sensors in one

`entities: [...]` with `aggregate: sum` adds several sensors into one item. In their order, `diff` takes the others from the first, `ratio` is the first as % of the second, `rest` what of the second the first leaves (%).

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `items` **required** | ChipConfig[] |  |
| `wrap` | boolean | Wrap to more rows |
| `pack` | boolean | wrap: reorder the chips so each row is as full as it can be (order kept within a row) |
| `rotate` | number | layout: rotate – seconds each item stays (default 4, at least 1.5) |
| `rotate_direction` | "up" \| "left" | layout: rotate – where the next one slides: `up` (default) or `left` |
| `pack_animation` | boolean | pack: chips glide to their new place (default true) |
| `gap` | number | Gap |
| `align` | "start" \| "center" \| "end" | Alignment |
| `size` | number | chips, one at a time: their height in px (default 36) – the text and icon grow with it |
| `layout` | "chips" \| "rotate" \| "list" \| "pills" \| "figures" \| "tiles" \| "bars" | Layout |
| `ring` | RingConfig | a ring over the items: a share, its value and name inside |
| `sort` | boolean | bars: the largest first |
| `top` | number | bars: only the largest this many (sorted) |
| `other` | OtherConfig | bars: a last row, the total (its value options) less the rows shown |
| `inline` | boolean | figures: a row each – the name left, the value right |
| `detail` | string | Pills: an attribute of each item's entity on the right (times are shown relative). |
| `columns` | number | Columns |
| `pill_height` | number | pills: their height in px |
| `graph` | GraphConfig | A soft history line under the items (figures). |
| `animate_count` | boolean | figures, tiles, bars, ring: the numbers count up when it shows (default on) |
| `animate_bars` | boolean | bars and ring: they grow to a new value (default on) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tile_glass` | material | tiles: their material (frosted) |
| `bar_glass` | material | bars: their track's material (flat) |
| `pill_glass` | material | chips, pills: their material; one at a time: the capsule the items slide in (default: none) |
| `icon_glass` | material | pills: the round icon's material |
| `icon_background` | string | pills: the round icon's own background |
| `pill_color` | string | chips, one at a time, pills: a colour over their material (a colour alone gives them frosted glass) |
| `icon_on_glass` | material | pills: the icon's material while on (icon_glass is the one while off) |
<!-- /options -->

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

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Tips

- `visible` keeps the bar short: an item shows only while it matters.
- `format: power` turns 1240 W into 1.2 kW; `abs: true` drops the minus sign – the arrow says the direction.
- `columns` sets how many tiles, figures or pills stand in a row.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

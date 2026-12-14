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
| `figures` | figures side by side, the name small over the value; `ring:` adds a ring over them – a share 0–100 (or its `max`), its value and name inside |
| `tiles` | a page's key numbers: each on a tile of its own colour (`color`), its icon and name over a large value, `secondary` under it; `tile_glass` is their material |
| `bars` | a row each: the name, a bar as long as its share of the largest (or the item's `max`), the value and `secondary` – where the energy went; `bar_glass` is the track's material |

| Tiles | Figures | Bars |
| --- | --- | --- |
| ![Tiles](../images/status-bar/tiles.webp) | ![Figures with a ring](../images/status-bar/figures.webp) | ![Bars](../images/status-bar/bars.webp) |

A `select` / `input_select` item with `dropdown: true` becomes a drop-down of its options.

## Tips

- `entities: [...]` with `aggregate: sum` adds several sensors into one chip. In their order, `diff` takes the
  others from the first, `ratio` is the first as % of the second, `rest` what of the second the first leaves (%).

### Values from statistics

In Glass Studio: an item → *Over a period*. The whole set-up with a period bar or a pop-up's dock: [Day, Week, Month, Year](../periods.md).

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

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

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
| `layout` | "chips" \| "list" \| "pills" \| "figures" \| "tiles" \| "bars" | Layout |
| `ring` | RingConfig | a ring over the items: a share, its value and name inside |
| `sort` | boolean | bars: the largest first |
| `top` | number | bars: only the largest this many (sorted) |
| `other` | OtherConfig | bars: a last row, the total (its value options) less the rows shown |
| `inline` | boolean | figures: a row each – the name left, the value right |
| `detail` | string | Pills: an attribute of each item's entity on the right (times are shown relative). |
| `columns` | number | Columns |
| `pill_height` | number | Pill height |
| `graph` | GraphConfig | A soft history line under the items (figures). |
| `animate_count` | boolean | figures, tiles, bars, ring: the numbers count up when it shows (default on) |
| `animate_bars` | boolean | bars and ring: they grow to a new value (default on) |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `tile_glass` | material | tiles: their material (frosted) |
| `bar_glass` | material | bars: their track's material (flat) |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `pill_color` | string | pills: a tint over the pill (a colour alone gives it frosted glass), its height in px |
| `icon_on_glass` | material | pills: the icon's material while on (icon_glass is the one while off) |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

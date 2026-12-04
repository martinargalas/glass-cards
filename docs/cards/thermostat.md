# Thermostat

`custom:glass-thermostat`

A room's temperature as a tile: the last hours as a soft graph that fades out at the sides, over a glass bar with the room's icon (switches the heating), the temperature and the set point with − / +. With a plain sensor it shows the value and the graph only.

![Thermostat](../images/cards/thermostat.webp)

**Good for:** a climate page with a tile per room.

## Quick start

```yaml
type: custom:glass-thermostat
entity: climate.living_room
temperature_entity: sensor.living_room_temperature   # optional: the value shown and drawn
name: Living room
icon: mdi:sofa
hours: 12
```

### Extras in the graph

```yaml
graph_entities:
  - sensor.living_room_target      # a number: a thin line on the same scale
  - binary_sensor.heating          # on / off: shaded where it was on
active: { entity: binary_sensor.heating, state: "on" }   # when the icon lights
```

### Dial

`layout: dial` shows a climate as a dial: an arc from its lowest to its highest set point, coloured from cool blue to warm, with a knob on the set point – drag it along the arc to set the temperature. The set point is large in the middle, the room's temperature under it ("Now 23.5°"), the thermostat's switch in the corner. Under the dial, a button for each of its modes – Cooling, Heating, Airflow, Auto – the current one lit in its colour (a radiator with only heating shows none). When the dashboard opens, the set point sweeps up to its value from the lowest.

```yaml
type: custom:glass-thermostat
entity: climate.living_room_ac
layout: dial
name: Air conditioner
label: Living room      # under the name
show_modes: true
```

### Stepper

`layout: stepper` (Minimal in the editor) is the low one – a single row of a tablet grid, where the dial doesn't fit. One number large in the middle of the card, in light rounded numerals (SF Rounded on Apple devices; the card's Appearance → Big number sets another font): the room's temperature, its digits rolling when it changes – up from below, down from above, as on an odometer. Behind it a soft round glow in the accent colour (the dashboard's, else the mode's), breathing slowly while it heats or cools.

▲ / ▼ sit at the two ends of a bar as the player's volume (and the vertical blind's): a faint track, filled from the bottom in the accent – a touch lighter at the top – as far as the set point lies in its range; ▲ / ▼ are frosted glass – the fill blurred in them – in the other ink where the fill reaches. Each part takes its own material: `pill_glass` / `pill_color` the bar, `buttons_glass` / `buttons_color` ▲ / ▼, `toggle_glass` / `toggle_color` the switch. The number stands close to it, its glow an ellipse reaching towards it. The first tap turns the line under the name to **Target temperature**: the room's temperature slides out, and only then the set point slides in – then it steps, its digits rolling. Each further tap steps again. Three dots while it's on its way; once the thermostat confirms it, **Saved** – and the room's temperature comes back the same way.

```yaml
type: custom:glass-thermostat
entity: climate.kitchen
layout: stepper
```

## Tips

- `min_max: 24` – the highest and lowest of the last 24 h in the bar.
- `smoothing: 0` … `6` – from every bump to a calm curve.
- `compact: true` – a low tile for long lists on phones.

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
| `entity` **required** | string | Entity |
| `temperature_entity` | string | Temperature sensor |
| `name` | string | Name |
| `icon` | string | Icon |
| `hours` | number | Graph period |
| `graph` | boolean | Show the graph |
| `graph_entities` | entity list | More entities in the graph – Numbers as a line, on / off as shaded areas (e.g. when the heating ran) |
| `active` | condition | On when (condition, YAML) |
| `precision` | number | Decimal places |
| `min_range` | number | Smallest temperature span the graph shows, so a steady room isn't drawn as a mountain range. |
| `smoothing` | number | Smoothing – 0 = the raw values |
| `controls` | "bottom" \| "top" | Where the bar with the icon and set point sits on a tile: bottom (default, like a room card with a photo) or top. |
| `compact` | boolean | A low tile for long lists (phones): the graph behind the name instead of above the bar. |
| `inline_value` | boolean | A sensor (no set point): the value on the name's line, no icon – the graph right under them. |
| `show_name` | boolean | Show name |
| `show_toggle` | boolean | dial / stepper: the on / off switch in the corner (default true); without it a stepper's bar stands the card's whole height |
| `min_max` | boolean \| number | Highest and lowest value in the bar (↑ 12,4° ↓ 3,1°): true = over the graph's hours, a number = over that many hours. |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |
| `double_tap_action` | action | Double tap |
| `layout` | "tile" \| "dial" \| "stepper" | dial: a climate as a dial – an arc to drag the set point on, the room's temperature in the middle, its modes as buttons under it (default: the tile with the graph); stepper: a low card (one row) – one number large, the room's temperature; ▲ / ▼ beside it bring the set point in (the room's temperature slides out), step it (its digits roll), and a few seconds later the room's temperature comes back |
| `label` | string | dial: under the name (a room) |
| `show_modes` | boolean | dial: false – no mode buttons |
| `modes` | string[] | dial: which mode buttons and in what order (hvac modes, e.g. [cool, heat, fan_only]); default the thermostat's own, up to 4 – fewer buttons are wider |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | Color when on |
| `graph_color` | string | Graph colour |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `pill_color` | string | Colour of the bar (a tint of its material). |
| `toggle_glass` | material | the dial's switch (core/materials); default: liquid glass (WebGL) |
| `toggle_color` | string | Colour of the toggle (a tint of its material). |
| `handle_glass` | material | the dial's handle while held (core/materials); default: liquid glass (WebGL) bending the arc |
| `handle_color` | string | Colour of the handle (a tint of its material). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `modes_glass` | material | dial: the mode buttons' material (core/materials) – the current mode stays in its colour |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

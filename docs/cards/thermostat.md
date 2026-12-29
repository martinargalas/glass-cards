# Thermostat

`custom:glass-thermostat`

A room's temperature and its set point: a dial to turn, a ruler to slide, a low stepper, a room's card with the day's graph, or the classic tile. With a plain sensor – CO₂, humidity, the outside – it shows the reading and its graph.

![An air conditioner as a dial](../images/cards/thermostat.webp)

## Uses

- **A room's thermostat** – a radiator, an air conditioner, a heat pump: the set point by a drag.
- **A climate page** – a room card for each room, with the day's graph.
- **A low row of a tablet** – the stepper, where the dial doesn't fit.
- **Sensors** – CO₂, humidity, VOC, the outside temperature: how the reading stands and the day's highest and lowest.

## Quick start

```yaml
type: custom:glass-thermostat
entity: climate.living_room
temperature_entity: sensor.living_room_temperature   # optional: the value shown and drawn
name: Living room
icon: mdi:sofa
```

That is the classic tile. `layout:` picks another – `dial`, `ruler`, `stepper` or `room`.

## Layouts

### Dial

`layout: dial` – a large ring in the card's lower right with a scale of ticks. A bead of liquid glass sits on the left and the scale turns under it; the value under the bead is the set point. Drag the scale (a flick coasts on and settles on a step), tap a tick, or use the mouse wheel or the arrow keys.

![Turning the dial: the scale under the glass bead, the digits rolling](../images/thermostat/turn.webp)

The ticks between the room's temperature and the set point light up – the way still to go. A radiator that only heats shows no mode pill:

![A radiator as a dial](../images/thermostat/dial-heat.webp)

```yaml
type: custom:glass-thermostat
entity: climate.living_room_ac
layout: dial
name: Air conditioner
label: Living room      # under the name
show_modes: true
```

### Ruler

`layout: ruler` – the dial laid straight: the temperature large, a ruler of degrees along the bottom and a glass slider in its middle. The ruler moves under the slider; what lies under it is the set point. Drag it (a flick coasts on and settles on a step), tap a degree, or use the mouse wheel or the arrow keys. Up and down on it still scrolls the page.

![The ruler](../images/thermostat/ruler.webp)

It fits itself to its place: with little room the mode pill keeps only its icon, and in two rows the number moves up beside the name – the pill goes, on a narrow card the switch too.

```yaml
type: custom:glass-thermostat
entity: climate.living_room_ac
layout: ruler
name: Air conditioner
```

### Stepper

`layout: stepper` (Minimal in the editor) – one row of a tablet grid. The room's temperature large in the middle, a soft glow behind it, ▲ / ▼ at the ends of a bar filled as far as the set point lies in its range.

![The stepper](../images/thermostat/stepper.webp)

### Room

`layout: room` – a room's card: the name and what the thermostat does, the temperature and the humidity, the day's graph, how far the room is from the set point and − / + for it. A sensor gets the same card without the set point.

| A climate | A sensor |
| --- | --- |
| ![A room's thermostat](../images/thermostat/room.webp) | ![A CO₂ sensor](../images/thermostat/sensor.webp) |

```yaml
type: custom:glass-thermostat
entity: climate.living_room_ac
layout: room
device_name: Air conditioner
divider: groove
link_name: Air conditioner settings
link_action:
  action: more-info
```

### Classic

The default (`layout: tile`): the name and the graph over a glass bar with the room's icon (a tap switches the heating) and the temperature. `compact: true` drops the graph – a low tile for long lists on phones.

| Classic | Compact |
| --- | --- |
| ![The classic tile](../images/thermostat/classic.webp) | ![The compact tile](../images/thermostat/compact.webp) |

## Features

### Colour and material

The card lights in the dashboard's accent, else the mode's colour – `cool_color`, `heat_color` and the rest set them. Each part takes its own material: `number_glass` the big number (`liquid-gl` – the glass numerals of the dial and the stepper), `pill_glass` / `pill_color` the stepper's bar, `buttons_glass` / `buttons_color` its ▲ / ▼, `toggle_glass` / `toggle_color` the switch.

### Set point

- **Dial** – drag, flick, tap a tick, the wheel or the arrow keys; past the lowest and the highest set point the ticks fade and the wheel holds back.
- **Stepper** – each tap on ▲ / ▼ is one step.
- **Room** – − / + beside the set point.

While you set it, the set point takes the room's temperature's place (**Target temperature** over it, "Now 23.5°" under it), each changing digit rolls as on an odometer, three dots show while it's on its way and **Saved** once the thermostat confirms it.

### The number's size and place

`number_size` sets the big number's size in px on the dial, the ruler, the stepper and the room card – never wider than the card. On the dial, the ruler and the stepper `number_x` and `number_y` move the big number, in px from its place: right and down, with a minus left and up. `dial_x` and `dial_y` move the dial's scale with its knob. In the editor: **Appearance**.

`number_color` gives the big number a colour of its own: a glass number takes it as its tint, as strong as `number_tint` says (in %, 55 by default – low is a light tint), plain text as its ink. Without it the glass shows what lies under it – the card's colour or gradient, or the wallpaper – with a light tint of the dashboard's [theme](../appearance.md#theme-colours) so the number stands out.

![The number in the dashboard's accent](../images/thermostat/number-colour.webp)

```yaml
type: custom:glass-thermostat
entity: climate.living_room_ac
layout: stepper
number_glass: liquid-gl
number_color: accent
number_tint: 60
number_size: 64
number_x: 16
number_y: -14
```

### Modes

The pill on the dial and the ruler shows the mode – Cooling, Heating, Airflow, Auto; tap it for the others. What the pill says isn't repeated under the name; a different state, such as Idle, is. `modes:` picks which, `show_modes: false` hides it.

### The graph

The last hours (`hours`, 24 by default) as a soft line in the mode's colour. A finger on it shows the reading then, and when ("Yesterday 20:00"); after a few seconds the card goes back to now. `smoothing: 0` … `6` – from every bump to a calm curve; `min_max: 24` – the highest and lowest of the last 24 h.

```yaml
graph_entities:
  - sensor.living_room_target      # a number: a thin line on the same scale
  - binary_sensor.heating          # on / off: shaded where it was on
active: { entity: binary_sensor.heating, state: "on" }   # when the icon lights
```

### Sensors

A sensor says how its reading stands – CO₂, VOC, PM2.5: "Good" / "Elevated" / "High" / "Very high"; humidity: "Too dry" / "Comfortable" / "Humid" / "Too humid" – with the day's highest / lowest at the bottom (`min_max: false` hides them). In a low cell (180 px or less) it drops its graph.

### The divider

Between the room card's graph and its set point: `line` (default), `fade`, `groove` (pressed into the card), `glass` (`divider_glass` its material) or `none`; `divider_thickness` in px, `divider_color` its colour.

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
| `number_digits` | "font" \| "even" | the glass set point's figures: the bundled SF Pro Rounded (default), or the card's own – one even rod all along |
| `number_font` | "rounded" \| "classic" | the set point's font: rounded – SF Pro Rounded (bundled), default; classic – the system's (SF Pro, Segoe UI, Roboto) |
| `number_size` | number | the big number's size in px (default: as big as the card allows; never wider than the card) |
| `number_x` | number | dial, ruler and stepper: the big number moved from its place, in px: right, with a minus left |
| `number_y` | number | the same up and down: down, with a minus up |
| `number_unit` | "unit" \| "degree" \| "none" | the big number's unit: unit – °C / °F as Home Assistant has it (default); degree – °; none |
| `number_decimals` | "auto" \| "fixed" | the big number's decimals: auto – 21, 20.9 (default); fixed – always one (21.0: the number keeps its width) |
| `number_spacing` | "optical" \| "tabular" | the glass number: optical spacing (default) or tabular (each digit as wide) |
| `color_source` | "accent" \| "mode" | where the card's colour comes from (dial, ruler and stepper): accent – the dashboard's, else the mode's (default); mode – the mode's own |
| `glow` | boolean | dial and stepper: the soft glow of the card's colour; default on |
| `dial_rims` | boolean | dial: the band's edges catching the light; default on |
| `dial_x` | number | dial: the whole scale with its knob moved from its place, in px: right, with a minus left |
| `dial_y` | number | the same up and down: down, with a minus up |
| `handle_zoom` | number | dial: how much the knob's glass magnifies (1 – not at all … 2.5); default 1.55 |
| `up_icon` | string | ▲ icon |
| `down_icon` | string | ▼ icon |
| `animate_entrance` | boolean | dial and stepper: the entrance (the number counting up, the scale turning in / the bar filling); default on |
| `animate_set` | "roll" \| "none" | a number set by hand: rolls over as an odometer (default), or none – it just changes |
| `animate_now` | "melt" \| "roll" \| "none" | the room's temperature changing: melt – the glass flows into the next (default; plain text rolls); roll; none |
| `hold_time` | number | seconds the set point stays after it is set (and saved), then the room's temperature comes back; default 2.5 (stepper 1.7) |
| `show_saving` | boolean | three dots while it's on its way, then "Saved"; default on |
| `haptics` | boolean | a tick of the phone's haptics on each step; default on |
| `layout` | "tile" \| "dial" \| "stepper" \| "room" \| "ruler" | dial: a climate as a dial – a large ring whose scale turns under a fixed glass knob (drag, flick, wheel, keys), the set point large at the top left, its modes in a drop-down (default: the tile with the graph); stepper: a low card (one row) – one number large, the room's temperature; ▲ / ▼ beside it bring the set point in (the room's temperature slides out), step it (its digits roll), and a few seconds later the room's temperature comes back; room: a room's card – the room's temperature large with the humidity beside it, the day's graph, a divider, then the target with − / +; ruler: the dial laid straight – the number large, a ruler of degrees under a glass slider along the bottom |
| `device_name` | string | room: what the thermostat is, before what it does ("Air conditioner · Cooling") |
| `humidity_entity` | string | room: the humidity at the top right – a sensor (default: the climate's current_humidity); show_humidity: false hides it |
| `show_humidity` | boolean | Humidity – Top right |
| `divider` | "line" \| "fade" \| "groove" \| "glass" \| "none" | room: the line between the graph and the target – line (default), fade, groove, glass or none |
| `divider_thickness` | number | room: its thickness in px (default 1, glass 4) |
| `link_name` | string | room: a link under the target ("Air conditioner settings →") and what it does (default with device_kind: its sidebar) |
| `link_action` | action | The link opens |
| `device_kind` | "heat_pump" \| "aircon" | the machine behind it – heat_pump or aircon: its own sidebar (the link, `sidebar_opens`), laid out from the kind's template and filled from the device's entities (core/sidebar-template); the same as its appliance tile's |
| `device_entity` | string | device_kind: the device's entity to find the rest by (default: the card's entity) |
| `label` | string | dial and ruler: under the name (a room) |
| `show_modes` | boolean | dial and ruler: false – no mode pill |
| `modes` | string[] | dial and ruler: which modes the drop-down offers and in what order (hvac modes, e.g. [cool, heat, fan_only]); default the thermostat's own |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | Color when on |
| `graph_color` | string | Graph colour |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `pill_color` | string | Colour of the bar (a tint of its material). |
| `toggle_glass` | material | the dial's switch (core/materials); default: liquid glass (WebGL) |
| `toggle_color` | string | Colour of the toggle (a tint of its material). |
| `handle_glass` | material | the dial's knob (core/materials); default: liquid glass (WebGL) bending the scale under it |
| `handle_color` | string | Colour of the handle (a tint of its material). |
| `number_glass` | material | the dial's set point (core/materials): liquid glass (WebGL) – rods of glass bent into the digits – or plain text |
| `number_color` | string | the big number's colour: a glass one takes it as its tint, plain text as its ink (default: by what lies under it) |
| `number_tint` | number | how strongly number_color tints the glass number, % (default 55) |
| `cool_color` | string | the modes' own colours (dial, ruler and stepper; default: cool blue, heat orange, …) |
| `heat_color` | string | Colour of the heat (a tint of its material). |
| `heat_cool_color` | string | Colour of the heat cool (a tint of its material). |
| `auto_color` | string | Colour of the auto (a tint of its material). |
| `dry_color` | string | Colour of the dry (a tint of its material). |
| `fan_only_color` | string | Colour of the fan only (a tint of its material). |
| `dial_band_color` | string | dial: the band, its ticks, the ticks still to go (default: the card's colour) and the room's tick |
| `dial_tick_color` | string | Colour of the dial tick (a tint of its material). |
| `dial_way_color` | string | Colour of the dial way (a tint of its material). |
| `dial_now_color` | string | Colour of the dial now (a tint of its material). |
| `pill_fill_color` | string | stepper: the bar's fill (default: the card's colour) and ▲ / ▼'s icons |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `divider_glass` | material | room: the glass line's material (core/materials) and the line's colour |
| `divider_color` | string | Colour of the divider (a tint of its material). |
| `modes_glass` | material | dial: the mode pill's material (core/materials); default: liquid glass (WebGL) |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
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

- `humidity_entity` shows a humidity sensor's reading beside the temperature on the room card; `show_humidity: false` hides it.
- A thermostat switched off greys its number and its graph.
- When the dashboard opens, the dial's scale turns up to the set point from the lowest.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

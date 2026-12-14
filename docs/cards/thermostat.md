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

`layout: dial` shows a climate as a dial: a large ring whose centre lies in the card's lower right, so its upper left part shows – a wide recessed band with a scale of ticks. A bead of liquid glass sits in the band on the left and stays there; the scale turns under it, as a wheel without end; the band's edges catch the light – bright where they face it, fading as they turn away, and the value under the bead is the set point. Drag the scale round (flick it and it coasts on, slows down and settles on a step), tap a tick to turn it to the bead, or use the mouse wheel anywhere on the card or the arrow keys – the page doesn't scroll meanwhile; past the lowest and the highest set point the ticks go on faintly and the wheel holds back. The ticks between the room's temperature and the set point light up in the accent colour – the way still to go – and the room's own tick is long and dark (white by night). Whole degrees are a little longer than the halves; the set point's tick, under the bead, is the longest, and the bead's glass magnifies it. The room's temperature is large at the top left ("Cooling" over it, "Set to 21°" under it); while the set point is being set – turned, tapped, scrolled – and a moment after, the set point takes its place (**Target temperature** over it, "Now 23.5°" under it). In glass, each digit that changes rolls over as it changes, as on an odometer (the old one slides out, the new one in: up from below, down from above), quickly at first and settling slowly; one that stays the same stays still, a quick run of taps picks up from wherever the last roll had got to, and the digits never move from their places. The thermostat's switch in the corner, a soft glow of the accent from where the ring comes. The mode – Cooling, Heating, Airflow, Auto – is one pill at the bottom right; tap it for the others in a drop-down (a radiator with only heating shows none). When the dashboard opens, the scale turns up to the set point from the lowest.

![Dial](../images/thermostat/dial.webp)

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

![Stepper](../images/thermostat/stepper.webp)

▲ / ▼ sit at the two ends of a bar as the player's volume (and the vertical blind's): a faint track, filled from the bottom in the accent – a touch lighter at the top – as far as the set point lies in its range; ▲ / ▼ are frosted glass – the fill blurred in them – in the other ink where the fill reaches. Each part takes its own material: `pill_glass` / `pill_color` the bar, `buttons_glass` / `buttons_color` ▲ / ▼, `toggle_glass` / `toggle_color` the switch. The number stands close to it, its glow an ellipse reaching towards it. The first tap turns the line under the name to **Target temperature**: the room's temperature slides out, and only then the set point slides in – then it steps, its digits rolling. Each further tap steps again. Three dots while it's on its way; once the thermostat confirms it, **Saved** – and the room's temperature comes back the same way.

```yaml
type: custom:glass-thermostat
entity: climate.kitchen
layout: stepper
```

### Room
| A climate | A sensor |
| --- | --- |
| ![A room's thermostat](../images/thermostat/room.webp) | ![A CO₂ sensor](../images/thermostat/sensor.webp) |


`layout: room` is a room's card. The name at the top left, under it what the thermostat is and what it does ("Air conditioner · Cooling" – `device_name`), its switch at the top right. Then the room's temperature large, its digits rolling as it changes, and the humidity beside it (`humidity_entity`, else the climate's own `current_humidity`; `show_humidity: false` hides it). Under them the day's graph of the room's temperature in the mode's colour, then a divider, then how far the room is from the set point ("2.5° above target", "At the target") and − value + on the right – the set point in the bar, + filled in the mode's colour. An optional link under it (`link_name` + `link_action`) – e.g. to the device's sidebar or more-info.

A sensor (CO₂, humidity, VOC, the outside temperature) in `layout: room` gets the same card without the set point: the name, under it how the reading stands (CO₂, VOC, PM2.5: "Good" / "Elevated" / "High" / "Very high"; humidity: "Too dry" / "Comfortable" / "Humid" / "Too humid"), the reading large with its unit, the day's graph in the accent colour and the day's highest / lowest at the bottom (`min_max: false` hides them).

A finger (or the mouse) on the graph shows the reading then in place of now's, and when it was in a small pill under the name ("Yesterday 20:00"); left be for a few seconds, the card goes back to now. A thermostat switched off greys its graph as well as its number. A sensor card in a low cell (≤ 180 px, a third row's strip) drops its graph and keeps the name, the number and the highest / lowest.

The divider: `line` (default), `fade` (fading out at both ends), `groove` (pressed into the card), `glass` (a strip of glass, `divider_glass` its material) or `none`; `divider_thickness` in px, `divider_color` its colour.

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

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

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
| `number_digits` | "font" \| "even" | the glass set point's figures: the bundled SF Pro Rounded (default), or the card's own – one even rod all along |
| `number_font` | "rounded" \| "classic" | the set point's font: rounded – SF Pro Rounded (bundled), default; classic – the system's (SF Pro, Segoe UI, Roboto) |
| `number_unit` | "unit" \| "degree" \| "none" | the big number's unit: unit – °C / °F as Home Assistant has it (default); degree – °; none |
| `number_decimals` | "auto" \| "fixed" | the big number's decimals: auto – 21, 20.9 (default); fixed – always one (21.0: the number keeps its width) |
| `number_spacing` | "optical" \| "tabular" | the glass number: optical spacing (default) or tabular (each digit as wide) |
| `color_source` | "accent" \| "mode" | where the card's colour comes from (dial and stepper): accent – the dashboard's, else the mode's (default); mode – the mode's own |
| `glow` | boolean | dial and stepper: the soft glow of the card's colour; default on |
| `dial_rims` | boolean | dial: the band's edges catching the light; default on |
| `handle_zoom` | number | dial: how much the knob's glass magnifies (1 – not at all … 2.5); default 1.55 |
| `up_icon` | string | ▲ icon |
| `down_icon` | string | ▼ icon |
| `animate_entrance` | boolean | dial and stepper: the entrance (the number counting up, the scale turning in / the bar filling); default on |
| `animate_set` | "roll" \| "none" | a number set by hand: rolls over as an odometer (default), or none – it just changes |
| `animate_now` | "melt" \| "roll" \| "none" | the room's temperature changing: melt – the glass flows into the next (default; plain text rolls); roll; none |
| `hold_time` | number | seconds the set point stays after it is set (and saved), then the room's temperature comes back; default 2.5 (stepper 1.7) |
| `show_saving` | boolean | three dots while it's on its way, then "Saved"; default on |
| `haptics` | boolean | a tick of the phone's haptics on each step; default on |
| `layout` | "tile" \| "dial" \| "stepper" \| "room" | dial: a climate as a dial – a large ring whose scale turns under a fixed glass knob (drag, flick, wheel, keys), the set point large at the top left, its modes in a drop-down (default: the tile with the graph); stepper: a low card (one row) – one number large, the room's temperature; ▲ / ▼ beside it bring the set point in (the room's temperature slides out), step it (its digits roll), and a few seconds later the room's temperature comes back; room: a room's card – the room's temperature large with the humidity beside it, the day's graph, a divider, then the target with − / + |
| `device_name` | string | room: what the thermostat is, before what it does ("Air conditioner · Cooling") |
| `humidity_entity` | string | room: the humidity at the top right – a sensor (default: the climate's current_humidity); show_humidity: false hides it |
| `show_humidity` | boolean | Humidity – Top right |
| `divider` | "line" \| "fade" \| "groove" \| "glass" \| "none" | room: the line between the graph and the target – line (default), fade, groove, glass or none |
| `divider_thickness` | number | room: its thickness in px (default 1, glass 4) |
| `link_name` | string | room: a link under the target ("Air conditioner settings →") and what it does (default with device_kind: its sidebar) |
| `link_action` | action | The link opens |
| `device_kind` | "heat_pump" \| "aircon" | the machine behind it – heat_pump or aircon: its own sidebar (the link, `sidebar_opens`), laid out from the kind's template and filled from the device's entities (core/sidebar-template); the same as its appliance tile's |
| `device_entity` | string | device_kind: the device's entity to find the rest by (default: the card's entity) |
| `label` | string | dial: under the name (a room) |
| `show_modes` | boolean | dial: false – no mode pill |
| `modes` | string[] | dial: which modes the drop-down offers and in what order (hvac modes, e.g. [cool, heat, fan_only]); default the thermostat's own |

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
| `handle_glass` | material | the dial's knob (core/materials); default: liquid glass (WebGL) bending the scale under it |
| `handle_color` | string | Colour of the handle (a tint of its material). |
| `number_glass` | material | the dial's set point (core/materials): liquid glass (WebGL) – rods of glass bent into the digits – or plain text |
| `cool_color` | string | the modes' own colours (dial and stepper; default: cool blue, heat orange, …) |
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

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

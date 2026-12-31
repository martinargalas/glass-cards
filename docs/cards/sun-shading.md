# Sun and shading

`custom:glass-sun-shading`

The sun over a compass with your windows' band – where it shines into the room – the light outside as a ring, and what your shading automation decided.

![The sun over the compass, medium shading](../images/cards/sun-shading.webp)

## Uses

- **A blinds page** – beside the [automation switch](automation.md) and the [value grid](value-grid.md).
- **Why the blinds did that** – the sun, the light and the decision at a glance.

## Quick start

```yaml
type: custom:glass-sun-shading
sun: sun.sun
light: sensor.outdoor_illuminance
shading: sensor.blinds_shading_level      # optional: open / min / mid / max
azimuth_from: 195                         # where the sun shines in (° – 90 E, 180 S, 270 W)
azimuth_to: 305
horizon: 4                                # ° – below this the sun is behind the hills
```

## Features

### The compass

The sun at its azimuth and elevation (below the horizon at night), the band where it shines into your windows (`azimuth_from` – `azimuth_to`) and a stronger band where the high sun gets in (`azimuth_high_…`). A high sun only glances off the glass under a roof or a balcony: give the narrower range and the height from which it applies. `horizon` – below this the sun counts as behind the hills.

### The decision

`shading` – your automation's level (open, light, medium, strong shading) and `target_tilt` – the slats' tilt it wants. `labels` renames the levels. The ring around the compass is the light outside (`light`). When the shading sensor has an attribute with the lux of each level, e.g. `{min: 20000, mid: 40000, max: 60000}`, name it in `thresholds_attribute` and the ring marks them. The sensors behind it: [Blinds that follow the sun](../automation-cards.md#3-let-home-assistant-decide).

### Layout and look

`layout: side` (default) or `below` – the details beside or under the compass; `size`, `show_details: false` for the compass alone. `compass_glass`, `band_color`, `light_color`, `sun_style`, `sun_color`, `ring_width`.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `sun` | string | Sun |
| `light` | string | Light outside (lx) |
| `shading` | string | Shading decision – A sensor: open / min / mid / max |
| `target_tilt` | string | Target tilt |
| `azimuth_from` | number | From (°) |
| `azimuth_to` | number | To (°) |
| `azimuth_high_from` | number | From (°) |
| `azimuth_high_to` | number | To (°) |
| `azimuth_high_above` | number | Above (° of height) |
| `horizon` | number | Horizon (°) – Roofs or a hill: below this height the sun counts as set |
| `show_compass` | boolean | Compass |
| `show_details` | boolean | Text beside it |
| `size` | number | Compass size |
| `layout` | "side" \| "below" | Layout |
| `labels` | map of string | Place names |
| `thresholds_attribute` | string |  |
| `sun_style` | "icon" \| "dot" | icon: the realistic sun of the weather icons · dot: a plain dot (sun_color) |
| `show_letters` | boolean | Cardinal points (N E S W) |
| `show_ticks` | boolean | Ticks |
| `ring_width` | number | the light ring's width (of 100 – the compass's own scale) |
| `title` | string | Title – Empty = Current state |
| `show_title` | boolean | false: no title line |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `band_color` | string | the shading azimuth on the compass (and "on the windows"); default orange |
| `light_color` | string | the light ring; default amber |
| `compass_glass` | "watch" \| material | the compass's face: watch (glass face, glare – default) or a material (none: only its rim) |
| `sun_color` | string | Colour of the sun (a tint of its material). |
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

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

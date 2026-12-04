# Sun and shading

`custom:glass-sun-shading`

The sun over a compass with your windows' band – where it shines into the room – the light outside as a ring, and what your shading automation decided.

![Sun and shading](../images/cards/sun-shading.webp)

**Good for:** the side of a blinds page, with the automation switch and the value grid.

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

See [Blinds that follow the sun](../automation-cards.md#sun-and-shading) for the sensors behind it.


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

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `band_color` | string | the shading azimuth on the compass (and "on the windows"); default orange |
| `light_color` | string | the light ring; default amber |
| `compass_glass` | "watch" \| material | the compass's face: watch (glass face, glare – default) or a material (none: only its rim) |
| `sun_color` | string | Colour of the sun (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

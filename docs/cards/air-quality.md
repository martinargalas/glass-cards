# Air quality

`custom:glass-air-quality`

The air at a glance: the index and its pollutants as rings, a room's CO₂ on a bar, or the index as a tile with a picture of the level – clear sky, haze, smog.

![Outside air as rings](../images/cards/air-quality.webp)

## Uses

- **Outside air** on a weather or climate page – the index and what makes it.
- **A room's CO₂** – when to air it.

## Quick start

```yaml
type: custom:glass-air-quality
entity: sensor.air_quality_index
name: Outside air
layout: radial
pollutants:                       # optional – default: the other sensors of the same device
  - sensor.air_quality_pm2_5
  - sensor.air_quality_pm10
  - entity: sensor.air_quality_ozone
    name: Ozone
```

## Layouts

### Rings

`layout: radial` – the name and the level in a word, a ring for each pollutant round the index (at most six, the first outermost). Each ring fills up to the top of *moderate*, in its level's colour; the rings grow in as the card appears. On a big card (360 px each way) the index stands large in liquid glass – the picture at the top.

### Bar

`layout: bar` – a room's air on one low card: the name, the level in a word and a liquid glass bar that fills – green at its start, the level's colour at its end – as the air gets worse. `show_icon: false` leaves the icon out for the lowest card.

![A room's CO₂](../images/air-quality/bar.webp)

```yaml
type: custom:glass-air-quality
entity: sensor.office_co2
name: Air
layout: bar
show_icon: false
pollutants: [sensor.office_voc, sensor.office_humidity]   # shown in the sidebar
```

### Tiles

The default – the index on a tile with a picture of the level (clouds, birds and haze drift), and a small tile for every pollutant on the same scale. The picture stays grey while the air is fine.

![The index as a landscape](../images/air-quality/tiles.webp)

## Features

### Scales

Values are read on the US EPA AQI scale (0–500), which the WAQI integration and most others report. A CO₂ sensor (ppm) is read on a room's scale – fresh up to 800, fine to 1000, stale from 1400 (*air it*), poor from 2000; VOC in ppb on the UBA's (220 / 660 / 2200). Your own steps for a sensor: `limits: [15, 25, 37.5, 50, 75]` (WHO / EU for PM2.5).

### Motion

`animate_rings: false` – the rings stand still; `animate_scene: false` – the landscape's clouds, birds and haze stop.

### Colour and material

`bar_glass` / `bar_color` – the bar's material and colour; `number_glass` – the big index's; `icon` – the bar's icon (default: a CO₂ molecule or an air filter).

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` **required** | string | Entity |
| `pollutants` | (Pollutant \| string)[] |  |
| `name` | string | Name |
| `images` | string[] | Pictures of the index tile per level (good … hazardous); default: from a run in the woods to smoking chimneys. |
| `image` | string | One picture for every level instead. |
| `title` | string | Heading – Over the tiles |
| `image_fade` | boolean | Picture fading into the tile |
| `name_backdrop` | boolean | Band under the name |
| `edge_fade` | boolean | the picture's soft edge on the top, left and right (default true) |
| `level_style` | "dot" \| "tile" \| "none" |  |
| `level_colors` | string[] |  |
| `layout` | "tiles" \| "bar" \| "radial" | tiles (default): the index's picture and a tile per pollutant; bar: one low card – the value large and a liquid glass bar that fills (and colours) as the air gets worse – CO₂ in a room |
| `icon` | string | layout bar: the icon in its middle; default by the sensor (CO₂ a molecule) |
| `show_icon` | boolean | layout bar: the icon (default on); off – a low card, the name, the level and the bar |
| `animate_scene` | boolean | the landscape's clouds, birds and haze drift (default on) |
| `animate_rings` | boolean | radial: the rings grow in and to a new value (default on) |
| `limits` | Limits | Level limits |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" \| "never" | active (default): grey while the air is good / moderate, in colour from "unhealthy for sensitive groups" on; always; never. |
| `hero_glass` | material | Material of the main tile – see [Materials](../appearance.md#materials). |
| `hero_color` | string | Colour of the main tile (a tint of its material). |
| `tiles_glass` | material | Material of the tiles – see [Materials](../appearance.md#materials). |
| `tiles_color` | string | Colour of the tiles (a tint of its material). |
| `bar_glass` | material | layout bar: the bar's material and colour |
| `number_glass` | material | layout radial, a big card: the index's number – liquid glass (default), or a material's text |
| `bar_color` | string | Colour of the bar (a tint of its material). |
<!-- /options -->

## Sidebar

A tap opens the card's own sidebar: every sensor of the air – the index and the pollutants – each with its value, level and a thin bar.

![Every sensor of the air](../images/air-quality/sidebar.webp)

Under its sensors come rows of your own – entities (switches, buttons, values, choices,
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

`own: false` in `sidebar` leaves the sensors out: only your rows and cards.

## Tips

- `images: [...]` – six pictures of your own, one per level, instead of the landscape; `image: …` – one for all.
- `image_color: always` – the picture always in colour.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

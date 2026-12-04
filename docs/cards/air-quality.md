# Air quality

`custom:glass-air-quality`

The air quality index as a big tile with a picture of the level – clear sky and birds, haze, smog and chimneys – that stays grey while the air is fine, and a small tile for every pollutant on the same scale.

![Air quality](../images/cards/air-quality.webp)

**Good for:** a weather or climate page.

## Quick start

```yaml
type: custom:glass-air-quality
entity: sensor.air_quality_index
pollutants:                       # optional – default: the other sensors of the same device
  - sensor.air_quality_pm2_5
  - sensor.air_quality_pm10
  - entity: sensor.air_quality_ozone
    name: Ozone
```

Values are read on the US EPA AQI scale (0–500), which the WAQI integration and most others report. Your own limits for a sensor in µg/m³: `limits: [15, 25, 37.5, 50, 75]` (WHO / EU steps for PM2.5).

### A room's air: the bar

```yaml
type: custom:glass-air-quality
entity: sensor.office_co2
name: Air
layout: bar
pollutants: [sensor.office_voc, sensor.office_humidity]   # optional: shown in the side panel
```

A tile, as clean as the others: the name and the level in a word with its dot, an icon in the level's colour, and a liquid glass bar at its foot that fills – green at its start, the level's colour at its end – as the air gets worse, the value on it. Nothing more on the card: a tap (or the bar's round button) opens the side panel with every sensor of the air – the index and the pollutants (`pollutants`, else the device's others), each with its value, level and a thin bar. A CO₂ sensor (ppm) is read on a room's scale – fresh up to 800, fine to 1000, stale from 1400 (*air it*), poor from 2000 –, VOC in ppb on the UBA's (220 / 660 / 2200); anything else on the index's steps, or your `limits`. `bar_glass` / `bar_color` give the bar another material, `icon` another icon.

## Tips

- `images: [...]` – your own six pictures, one per level; `image: …` – one for all.
- `image_color: always` – always in colour.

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

The card's own sidebar (every sensor of the air, opened by a tap) is the same one: the rows and cards of `sidebar` come under its sensors. `own: false` in `sidebar` leaves the card's own part out: only the rows and cards are shown.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` **required** | string | Entity |
| `pollutants` | (Pollutant \| string)[] |  |
| `name` | string | Name |
| `images` | string[] | Pictures of the index tile per level (good … hazardous); default: from a run in the woods to smoking chimneys. |
| `image` | string | One picture for every level instead. |
| `title` | string | Title |
| `image_fade` | boolean | Picture fading into the tile |
| `name_backdrop` | boolean | Band under the name |
| `edge_fade` | boolean | the picture's soft edge on the top, left and right (default true) |
| `level_style` | "dot" \| "tile" \| "none" |  |
| `level_colors` | string[] |  |
| `layout` | "tiles" \| "bar" | tiles (default): the index's picture and a tile per pollutant; bar: one low card – the value large and a liquid glass bar that fills (and colours) as the air gets worse – CO₂ in a room |
| `icon` | string | layout bar: the icon in its middle; default by the sensor (CO₂ a molecule) |
| `limits` | Limits | Level limits |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" \| "never" | active (default): grey while the air is good / moderate, in colour from "unhealthy for sensitive groups" on; always; never. |
| `hero_glass` | material | Material of the main tile – see [Materials](../appearance.md#materials). |
| `hero_color` | string | Colour of the main tile (a tint of its material). |
| `tiles_glass` | material | Material of the tiles – see [Materials](../appearance.md#materials). |
| `tiles_color` | string | Colour of the tiles (a tint of its material). |
| `bar_glass` | material | layout bar: the bar's material and colour |
| `bar_color` | string | Colour of the bar (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

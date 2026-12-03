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
| `limits` | Limits | Own levels for the index (see Limits). |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" \| "never" | active (default): grey while the air is good / moderate, in colour from "unhealthy for sensitive groups" on; always; never. |
| `hero_glass` | material | Material of the main tile – see [Materials](../appearance.md#materials). |
| `hero_color` | string | Colour of the main tile (a tint of its material). |
| `tiles_glass` | material | Material of the tiles – see [Materials](../appearance.md#materials). |
| `tiles_color` | string | Colour of the tiles (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

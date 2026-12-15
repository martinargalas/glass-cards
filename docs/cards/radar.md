# Radar

`custom:glass-radar`

Real satellite clouds and the rain radar over your home, animated over the last hour – and a few hours of rain forecast. Tabs switch between rain, cloud cover and the satellite picture; zoom and drag like a map.

![The rain radar over home](../images/cards/radar.webp)

## Uses

- **A weather page** – next to the forecast.
- **The weather sidebar** – a tab beside the forecast, a tap away from a room's weather tile.
- **Before you go out** – is the rain coming or going?

## Quick start

```yaml
type: custom:glass-radar
zoom: 7                    # 5–10
frames: 7                  # 10-minute steps in the loop
forecast: 3                # + hours of rain forecast
style: rain                # rain | clouds | satellite
styles: [rain, clouds, satellite]   # tabs on the map
height: 420                # px, or fill – the room the panel gives it
```

No account or API key: the satellite is EUMETSAT (Europe, Africa), rain is RainViewer (worldwide) or the German DWD (`radar_provider: dwd`), the map Esri. Nothing loads before the card is on screen, and the loop stops while it's hidden.

## Layouts

### Rain

`style: rain` – the rain radar over a plain map, your home marked in the middle.

![Rain](../images/radar/rain.webp)

### Cloud cover

`style: clouds` – the satellite's clouds over the map, with the borders and towns over them.

![Cloud cover](../images/radar/clouds.webp)

`style: satellite` shows the satellite picture itself (Europe and Africa). `styles` lists the tabs at the top left; `style_switch: false` hides them.

## Features

### In the weather sidebar

On the rooms dashboard the weather tile opens a sidebar with two tabs – the forecast and the radar:

![The radar in the weather sidebar](../images/radar/sidebar.webp)

```yaml
type: custom:glass-clock-weather
weather: weather.home
variant: tile
sidebar_opens: tap
sidebar:
  title: Weather
  own: false
  cards:
    - type: custom:glass-tabs
      group: weather_side
      default: forecast
      tabs:
        - { id: forecast, name: Forecast, icon: mdi:weather-partly-cloudy }
        - { id: radar, name: Radar, icon: mdi:radar }
    # … the forecast card, with visibility on the forecast tab
    - type: custom:glass-radar
      zoom: 7
      height: 560
      styles: [rain, clouds]
      visibility:
        - { condition: select, group: weather_side, id: radar }
```

### The loop

▶ plays the last hour in 10-minute steps (`frames`) and then `forecast` hours ahead; the dashes under the map are the steps, the newest bold. `autoplay: true` plays it right away, `speed` sets its pace.

### The map

`labels`, `borders` and `marker` switch the towns, the borders and your home's mark; `map_provider` picks Esri (default), Carto or OpenStreetMap. The map is light by day and dark at night.

### Colour and material

`controls_glass`, `play_glass` and `tab_glass` (each with its `_color`) give the zoom buttons, the play bar and the tabs a material of their own; `radar_opacity` and `radar_color` set the rain's look.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `latitude` | number | Latitude |
| `longitude` | number | Longitude |
| `zoom` | number | Map zoom |
| `frames` | number | Frames (10 min each) |
| `forecast` | number | Hours of precipitation forecast after the radar frames (DWD ICON-EU), 0–12; default 0. |
| `height` | number \| string | Height |
| `aspect_ratio` | number \| string |  |
| `satellite` | boolean | Satellite clouds |
| `satellite_layer` | string |  |
| `style` | RadarStyle | Style |
| `style_switch` | boolean | Switch on the map between the two styles (default true). |
| `satellite_delay` | number | Minutes the satellite lags behind real time (EUMETSAT publishes ~30 min late). |
| `radar` | boolean | Precipitation radar |
| `radar_opacity` | number | Radar opacity |
| `labels` | boolean | Place names |
| `borders` | boolean | Country borders on the drawn maps (rain / clouds). |
| `marker` | boolean | Home marker |
| `autoplay` | boolean | Play automatically |
| `speed` | number | Frame time |
| `title` | string | Title |
| `radar_provider` | "rainviewer" \| "dwd" |  |
| `map_provider` | "esri" \| "carto" \| "osm" |  |
| `show_forecast` | boolean | Show the forecast |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `radar_color` | number \| string | Colour of the radar (a tint of its material). |
| `controls_glass` | material | Material of the controls – see [Materials](../appearance.md#materials). |
| `controls_color` | string | Colour of the controls (a tint of its material). |
| `play_glass` | material | Material of the play – see [Materials](../appearance.md#materials). |
| `play_color` | string | Colour of the play (a tint of its material). |
| `tab_glass` | material | Material of the picked tab – see [Materials](../appearance.md#materials). |
| `tab_color` | string | Colour of the picked tab (a tint of its material). |
| `timeline_color` | string | Colour of the timeline (a tint of its material). |
| `marker_color` | string | Colour of the marker (a tint of its material). |
<!-- /options -->

## Tips

- `latitude` / `longitude` – centre somewhere else than home.
- A taller card shows more of the country around: give it `height: fill` in a panel of its own.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

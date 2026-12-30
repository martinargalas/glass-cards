# Clock and weather

`custom:glass-clock-weather`

A big clock, the weather now with an animated icon, and a forecast with temperature bars – hourly, daily or both. Details like humidity, wind or sunset fill a small grid under it. As a tile it shows just the temperature now and opens the whole forecast in a sidebar.

![The weather tile in the bedroom](../images/cards/clock-weather.webp)

## Uses

- **A room's page** – the temperature outside on a tile, the forecast a tap away.
- **A wall tablet's side column** – the clock, the weather now and the forecast.
- **A phone's header** – the weather now on one line.

## Quick start

```yaml
type: custom:glass-clock-weather
weather: weather.home
temperature_entity: sensor.outdoor_temperature   # optional: your own thermometer for "now"
hourly_forecast: 5          # hours (0 = off)
daily_forecast: 5           # days (0 = off)
```

## Layouts

### Tile

`variant: tile` – a wide tile for a room's page: the big weather icon, the temperature now with tonight's low (`15° / 12°`) and a caption – "Temperature outside" unless you write your own `caption`. The ⓘ in the corner, and a tap anywhere, open the forecast.

![Tile](../images/cards/clock-weather.webp)

### Clock and weather

The default: the clock, the weather now and the forecast under it. `hourly_forecast` / `daily_forecast` set how many rows each shows; `show_clock: false` leaves the weather alone, `show_weather: false` the clock.

![The clock, the weather now and the hours ahead](../images/clock-weather/clock.webp)

### One line

`now_style: line` – the weather now on a single line; with `forecast_style: columns` the hours ahead stand in columns under it. For a phone's header with no forecast at all, set `hourly_forecast: 0` and `daily_forecast: 0`.

![The weather on one line, the hours in columns](../images/clock-weather/line.webp)

```yaml
type: custom:glass-clock-weather
weather: weather.home
show_clock: false
now_style: line
forecast_style: columns
hourly_forecast: 5
daily_forecast: 0
```

## Features

### The whole forecast in a sidebar

A tile opens the whole forecast from the side: the weather now, the details, the hours and the days ahead. The rooms dashboard puts it on a tab next to the rain radar.

![The forecast in the sidebar](../images/clock-weather/forecast.webp)

```yaml
type: custom:glass-clock-weather
weather: weather.home
variant: tile
sidebar_opens: tap
sidebar:
  title: Weather
  own: false
  cards:
    - type: custom:glass-clock-weather
      weather: weather.home
      show_clock: false
      hourly_forecast: 5
      daily_forecast: 5
      details: [humidity, pressure, wind, apparent_temperature, cloud_coverage, precipitation, sunrise, sunset]
      details_columns: 2
      dividers: true
```

### Icons

`icon_style` picks the big icon: `realistic` (as above), `flat` – the default, drawn and animated – or `mdi`, a plain line icon in the text's colour. The forecast's small icons stay flat.

| Flat | Plain (mdi) |
| --- | --- |
| ![Flat icons](../images/clock-weather/flat.webp) | ![Plain icons](../images/clock-weather/mdi.webp) |

`animated_icons: false` keeps them still.

### The forecast

`forecast_style: bars` (the default) draws each hour or day as a bar from its low to its high, coloured warm to cold (`bar_style: theme` runs from the [theme's](../appearance.md#theme-colours) second colour to its accent – `bar_cold_color` and `bar_warm_color` change the ends; `single` is one colour); `text` writes "Tue 3° / 9°" with no bars; `columns` puts the hours side by side. `dividers: true` draws lines between the parts.

### Details

`details` lists what goes under the weather now – `humidity`, `pressure`, `wind`, `apparent_temperature`, `cloud_coverage`, `precipitation`, `uv_index`, `visibility`, `dew_point`, `sunrise`, `sunset`; `details_columns: 2` lays them out in a grid.

### Rain coming

`rain_nowcast: true` shows rain in the next two hours – "Rain from 11:15" with a bar per 15 minutes – where your location has the data, and only when rain is coming.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `weather` **required** | string | Weather |
| `temperature_entity` | string | Temperature sensor |
| `variant` | "full" \| "compact" \| "tile" | `compact`: one line with icon, condition and temperature – for phone headers. `tile`: a wide tile – the big icon, the temperature with tonight's low ("27° / 18°") and a caption under it. |
| `caption` | string | tile: the line under the temperature (default: "Temperature outside") |
| `show_clock` | boolean | Clock |
| `show_weather` | boolean | false = clock only (use with a separate glass-divider and a weather-only card). |
| `show_seconds` | boolean | Seconds |
| `show_date` | boolean | Date under the clock |
| `clock_align` | "start" \| "center" \| "end" | Clock alignment |
| `now_align` | "start" \| "center" \| "end" | now_style line: where the "12° Prší, přestane …" line sits |
| `forecast_type` | "hourly" \| "daily" \| "twice_daily" \| "none" | Legacy single forecast; use hourly_forecast / daily_forecast instead. |
| `forecast_rows` | number | Forecast rows |
| `hourly_forecast` | number | Hours of hourly forecast (0 = off). |
| `daily_forecast` | number | Days of daily forecast (0 = off). |
| `show_icon` | boolean | Weather icon |
| `show_temperature` | boolean | Temperature |
| `show_condition` | boolean | false: no condition text – icon and temperature line up side by side |
| `temperature_decimals` | number |  |
| `show_precipitation` | boolean | Precipitation in forecast |
| `rain_nowcast` | boolean | Rain in the next two hours (Open-Meteo, 15-minute steps, at the home's location rounded to ~1 km): "Rain from 11:15" with a bar per step – shown only when rain is coming. |
| `rain_bars` | boolean | rain_nowcast: the bars per 15 minutes (false: just the sentence) |
| `now_style` | "block" \| "line" | `line`: the current weather as one line – "7° Cloudy, rain from 11:20" – no big icon. |
| `forecast_style` | "bars" \| "text" \| "columns" | `text`: forecast rows as plain text – "Tue 3° / 9°" – no icons or bars. |
| `divider` | boolean | Legacy: line between clock and weather in one card – use a glass-divider card instead. |
| `dividers` | boolean | Divider lines under the current weather and above each forecast block. |
| `details` | string[] | Details |
| `details_columns` | number | Details as a grid with this many columns (default: one wrapping line). |
| `animated_icons` | boolean | Animated icons |
| `icon_style` | "realistic" \| "flat" \| "mdi" | Big icon: flat (default, the original set) \| realistic \| mdi. Forecast icons always stay flat. |
| `bar_style` | "temperature" \| "theme" \| "single" | forecast bars: temperature (default, warm to cold colours), theme (the theme's colours: from its second one to its accent) or single (bar_color); track_color under them |
| `divider_size` | number | Divider thickness |
| `divider_style` | "line" \| "fade" | their look: line (default) or fade – thin, fading out to both ends (as the room thermostat's) |
| `tap_action` | action | Tap |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `bar_cold_color` | string | bar_style theme: the coldest and the warmest end's own colours |
| `bar_warm_color` | string | Colour of the bar warm (a tint of its material). |
| `bar_color` | string | Colour of the bar (a tint of its material). |
| `track_color` | string | Colour of the track (a tint of its material). |
| `precip_color` | string | the precipitation figures in the forecast and the rain bars of the next two hours |
| `rain_color` | string | Colour of the rain (a tint of its material). |
| `divider_color` | string | divider lines (dividers: true): colour and thickness in px |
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

- Weather entities that only give an hourly forecast still get a daily one – the card builds it from the hours.
- `temperature_entity` shows your own thermometer as "now" – closer to the truth than the forecast service.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

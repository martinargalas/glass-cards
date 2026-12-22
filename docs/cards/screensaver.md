# Screensaver

`custom:glass-screensaver`

A clock across the whole screen of a wall tablet – a flip clock or digits in liquid glass – or what plays, with its cover. It works as an ordinary card on a dashboard too.

![Digits in clear liquid glass over a picture](../images/screensaver/glass-clear.webp)

## Uses

- **A wall tablet's screensaver** – point the kiosk app at a view with this card, e.g. [Kiosk Satellite](#kiosk-satellite).
- **A bedside clock** – dimmed at night, nothing moving but the minutes.
- **A clock on a dashboard** – as a card of its own height, without fullscreen.
- **The living room's player** – the cover while music plays, the clock when it stops.

## Quick start

A dashboard view of the type *Panel (single card)* with this card on it:

```yaml
type: custom:glass-screensaver
layout: flip
seconds: small
fullscreen: true
```

The flip clock over the whole screen, with the date and the weekday on its panels. Everything below is in the card's editor as well.

## Layouts

`layout:` picks the look; the flip clock is the default.

### Flip clock

Two panels (three with `seconds: panel`); a number turns over when it changes. ![](../images/screensaver/flip.webp)

### Liquid glass clock

Digits bent from rods of glass, as on the [Thermostat](thermostat.md) dial: they bend the background behind them, and a changing digit melts into the next. The glass is clear, as in the picture at the top of this page.

`number_color` gives it a colour, `number_tint` says how strong – here a light one: ![](../images/screensaver/glass.webp)

`panel: true` puts panels behind the digits. ![](../images/screensaver/glass-panel.webp)

```yaml
type: custom:glass-screensaver
layout: glass
date: below
number_weight: 500    # at rest
morph_weight: 800     # half-way through a change
number_color: "#5fb3a6"
number_tint: 22       # a light tint
```

### Media player

The [Media player](media.md) card's whole-screen look: the cover, the song, its progress and the time. ![](../images/screensaver/player.webp)

```yaml
type: custom:glass-screensaver
layout: player
entity: media_player.living_room_speaker
```

## Features

### Fullscreen

`fullscreen: true` covers Home Assistant's header and sidebar too. A touch or a move of the mouse shows a cross in the corner that closes it for a while; on a computer **Esc** does the same. The same button opens it again, and so does coming back to the view. While you edit the dashboard it stays off.

### Date and seconds

On the flip clock the date stands small on the hours' panel and the weekday on the minutes' (`date: panels`). `above` and `below` put one line by the clock: `date_size` and `date_gap` set its size and distance, `date_align` its side. The language, the order of a numeric date and 12 or 24 hours follow your Home Assistant profile.

Seconds are off, small by the minutes, or as big as the minutes.

### Size and position

`size` is a share of the largest clock that fits the screen. `position` is one of nine places; the date moves with the clock. In the middle, the digits themselves are centred – AM / PM and the small seconds stand beside them. On an upright screen the hours go above the minutes; `direction` keeps them one way.

### Background

One colour, a linear gradient, a gradient from the middle, or a picture – uploaded in the editor, picked in the media library, or an address. `none` lets the dashboard show through the card (black in fullscreen).

The glass clock on a linear gradient, with darker colours at night: ![](../images/screensaver/glass-gradient.webp)

```yaml
type: custom:glass-screensaver
layout: glass
date: below
background: linear
background_color: "#f8cf9a"
background_color_2: "#b9503c"
background_angle: 160
dark:
  background_color: "#a4573f"
  background_color_2: "#0e2a30"
```

### Day and night

Any setting can differ at night: in the editor under **Appearance → At night**, in YAML under `dark:`. `appearance` says when night is – as the dashboard, by the sun, or always one. `dim` darkens the whole screen.

```yaml
appearance: sun
dark:
  dim: 50
  number_color: "#8a4b3a"
```

### The player over the clock

With `music: true` a clock gives way to the player while `entity` (or one of `entities`) plays, and comes back `music_delay` seconds after a pause. With nothing left to play – the queue at its end, a speaker switched off, lost, or "playing" with no song – the clock is back within three seconds, and the last song stays on the screen until then.

`transition` is how one takes the other's place: `fade` (default), `black` – through black, or `none`; `transition_time` is its length in seconds.

```yaml
type: custom:glass-screensaver
layout: flip
music: true
music_delay: 30
transition: fade
transition_time: 1.2
entities:
  - media_player.living_room_speaker
  - media_player.kitchen_speaker
```

### Sensors

A few values with the clock – the temperature outside, the power, a door left open. ![](../images/screensaver/sensors.webp)

`sensors_position` is one of nine places; `middle` puts them right under the clock, which makes room for them. They are plain text, or each in a pill of its own material (`sensors_glass`). Each sensor takes a name, an icon, a colour and a format; `visible` and `rules` work as on the [Status bar](status-bar.md), so one can show only when it matters. While the player covers the clock they are hidden, unless `sensors_on_player: true`.

```yaml
type: custom:glass-screensaver
layout: glass
sensors_position: bottom
sensors_glass: liquid-gl
sensors:
  - entity: sensor.outside_temperature
    name: Outside
    icon: mdi:thermometer
  - entity: sensor.house_consumption
    format: power
  - entity: binary_sensor.front_door
    visible: { state: "on" }    # only while it is open
```

### Burn-in

In fullscreen the clock moves by a few pixels every minute, so nothing burns into the display. `shift` turns it on or off anywhere.

## Kiosk Satellite

[Kiosk Satellite](https://github.com/jxlarrea/kiosk-satellite) shows a dashboard view as its screensaver:

1. In Home Assistant make a view for it – on any dashboard – of the type *Panel (single card)*, with this card and **Fullscreen** on.
2. In Kiosk Satellite open **Settings → Screensaver** and turn **Screensaver** on.
3. Set **Screensaver mode** to **Home Assistant Dashboard** and pick the view under **Dashboard view**.
4. Set **Idle timeout** – how long the tablet waits before it starts.

A tap anywhere goes back to your dashboard. For the player's buttons turn on **Double tap to dismiss**: single taps then work the player, a double tap leaves. **Pixel shift** can stay off, the card moves by itself.

Other kiosk apps that open a web page as the screensaver take the view's address, e.g. `http://homeassistant.local:8123/dashboard-tablet/clock`.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `layout` | "flip" \| "glass" \| "player" | flip (default) – a flip clock; glass – digits in liquid glass; player – what plays, with its cover |
| `appearance` | "auto" \| "sun" \| "light" \| "dark" | When the night look (`dark:`) is used: auto (default) – as the glass dashboard, else Home Assistant's theme; sun – after sunset; light, dark – always one |
| `dim` | number | Darkens the whole card, % (default 0) – for a dark room set it for the night |
| `fullscreen` | boolean | Over the whole screen, Home Assistant's header and sidebar too. A touch shows a cross that closes it, so does Esc. Off while the dashboard is edited. |
| `height` | number | The card's height in px without fill_height (default 260) |
| `size` | number | The clock's size, % of the largest that fits (default 100, glass 80) |
| `number_size` | number | The digits in their panels, % of the largest that fit (default 100) |
| `position` | Spot | Where the clock stands with its date (default middle) |
| `direction` | "auto" \| "row" \| "column" | Hours above minutes: auto (default) – on a screen taller than wide; row, column – always so |
| `seconds` | "none" \| "small" \| "panel" | none (default); small – beside the minutes; panel – as big as the minutes |
| `date` | "none" \| "above" \| "below" \| "panels" | panels (the flip clock's default) – small on its panels: the date on the hours, the weekday on the minutes; above or below the clock; none (the glass clock's default) |
| `date_style` | "long" \| "numeric" | long (default) – Tuesday 22 December; numeric – 22/12/2026, in the format of your Home Assistant profile |
| `date_size` | number | The date's size, % of the clock's height (default 14, on the panels 6) |
| `date_gap` | number | Room between the clock and the date, % of the clock's height (default 8, glass digits without panels 14) |
| `date_align` | "left" \| "center" \| "right" | The date across the clock's width: left, center (default), right |
| `shift` | boolean | Moves the clock a little every minute, so nothing burns into the display (default: on in fullscreen) |
| `background` | "color" \| "linear" \| "radial" \| "image" \| "none" | color – one colour (the flip clock's default); linear, radial – a gradient of two (radial: the glass clock's default); image; none – the dashboard shows through |
| `background_color_2` | string | The gradient's second colour |
| `background_angle` | number | The linear gradient's direction, degrees (default 160) |
| `image` | string \| { media_content_id?: string } | The background picture: an address (/local/…), one uploaded or picked in the media library (media-source://…), or one of the cards' wallpapers (glass:hills-night-blue-soft) |
| `image_dim` | number | Darkens the picture, % (default 20) |
| `number_weight` | number | The glass digits' weight at rest, 100–900 (default 600) |
| `morph_weight` | number | Their weight half-way through a change, 100–900 (default: as at rest) |
| `animate_number` | "melt" \| "roll" \| "none" | How a glass digit changes: melt (default) – flows into the next; roll – as an odometer; none |
| `panel` | boolean | Panels behind the glass clock's digits, as the flip clock has (default false) |
| `panel_opacity` | number | The panels' opacity, % (default 100) |
| `panel_radius` | number | The panels' corners, % of their width (default 7) |
| `entity` | string | The player shown (layout player), or watched for `music` |
| `entities` | string[] | More players: the one playing shows |
| `follow_playing` | boolean | Move to the player that plays (default true) |
| `music` | boolean | Clocks: the player shows over them while music plays |
| `music_delay` | number | Seconds after a pause before the clock comes back (default 30); with nothing left to play, a player switched off or lost, at most 3 |
| `transition` | "fade" \| "black" \| "none" | Between the clock and the player: fade (default) – one into the other; black – through black; none |
| `transition_time` | number | How long the transition takes, seconds (default 1.2) |
| `sensors` | (SensorItem \| string)[] | Values shown with the clock: `entity`, `name`, `icon` (none – no icon), `text`, `precision`, `unit`, `format`, `color`, `visible`, `rules` – as the status bar's chips |
| `sensors_position` | Spot | Where the sensors stand (default bottom); middle – right under the clock |
| `sensors_direction` | "auto" \| "row" \| "column" | auto (default) – side by side, at the middle of a side under each other; row, column |
| `sensors_size` | number | The sensors' text, % of the screen's shorter side (default 3.5) |
| `sensors_gap` | number | Room between the sensors, % of their text's size (default 60, without a pill 140) |
| `sensors_on_player` | boolean | The sensors over the player too, while it covers the clock (default false) |
| `clock` | boolean | The time and date in the player's corner (default true) |
| `visualizer` | boolean | A tap on the cover shows its colours moving to the music (default true) |
| `tap_action` | action | What a tap on the clock does (default: only shows the button) |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `fill_height` | boolean | As tall as the room down to the dock or the screen's bottom (default true) – off: `height` |
| `background_color` | string | The background's colour, a gradient's first (radial: in the middle) |
| `number_color` | string | The digits' colour (glass digits: a tint) |
| `number_tint` | number | How strongly the colour tints glass digits, % (default 55) |
| `number_glass` | material | Material of the glass clock's digits: liquid-gl (default) or dark-liquid-gl; any other – plain digits |
| `panel_glass` | material | The panels' material; none picked: their plain colour |
| `panel_color` | string | The panels' colour |
| `date_glass` | material | Material of the date's own pill (default none) |
| `date_color` | string | The date's and the small seconds' colour |
| `close_glass` | material | Material of the round button that closes fullscreen |
| `close_color` | string | Colour of the close (a tint of its material). |
| `sensors_glass` | material | Material of the sensors' pills (default none – the text alone) |
| `sensors_color` | string | The pills' colour, a tint of their material |
| `sensors_text_color` | string | The sensors' text colour |
| `controls_glass` | material | Material of the player's buttons and bars |
| `controls_color` | string | Colour of the controls (a tint of its material). |
| `accent_color` | string | Colour of the player's bars |
| `play_color` | string | Colour of the player's play button |
<!-- /options -->

## Tips

- On an OLED display keep the background black: the flip clock then lights only its panels.
- Glass needs something to bend. Over one plain colour only the digits' edges show; a gradient or a picture suits them better.
- On a slow tablet pick the flip clock, or set `animate_number: none`.

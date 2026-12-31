<img src="docs/images/icon.png" alt="" width="72" align="right">

# Glass Cards

**Liquid glass dashboards for Home Assistant – built visually in Dashboard Studio.**

[![release](https://img.shields.io/github/v/release/martinargalas/glass-cards)](https://github.com/martinargalas/glass-cards/releases)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2025.1%2B-brightgreen.svg)](https://www.home-assistant.io)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<a href="https://buymeacoffee.com/argii" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="44"></a>

**[Website and live demo](https://glass.argalas.org) · [Documentation](docs/README.md) · [Videos](https://www.youtube.com/playlist?list=PLIpSbG71Ky3o)**

![Glass Cards on a tablet – the rooms dashboard](docs/images/tablet-rooms.webp)
<p align="center"><sub>One room at a time – the dock at the side opens the pop-ups, the one at the bottom picks the room</sub></p>

![Glass Cards on a tablet – all the rooms on one page](docs/images/tablet-day.webp)
<p align="center"><sub>The original dashboard – all the rooms on one page</sub></p>

![Glass Cards on a tablet – a photo of the house with the most used cards beside it](docs/images/tablet-house.webp)
<p align="center"><sub>The house dashboard – a photo of the house, or <a href="docs/live-weather.md">live weather over it</a>, and the most used cards beside it</sub></p>

| Pop-ups over the dashboard | Dashboard Studio | By night |
| --- | --- | --- |
| ![](docs/images/popup-energy.webp) | ![](docs/images/studio.webp) | ![](docs/images/tablet-rooms.night.webp) |

Glass Cards is a set of 39 cards and a full-screen dashboard for Home Assistant, in a liquid
glass look: panels that really refract the wallpaper, soft tiles, a dark sidebar like the Home
app – or, for older tablets, the same look at almost no cost.

- **Not a theme.** No card_mod, no CSS hacks: every material, colour and font is a setting.
- **Dashboard Studio** – a full-screen editor with a live preview on real device sizes (iPhone, iPad,
  Galaxy Tab, Nest Hub…), drag and drop, pop-ups, undo and safe saving.
- **One dashboard for every screen** – it rearranges itself for phones, tablets and computers.
- **Day and night** – its own wallpaper and look after sunset, per card if you want.
- **The weather outside, behind the cards** – a [house with live clouds, rain, snow and fog](docs/live-weather.md),
  in all four seasons – a ready one, or a photo of your own.
- **Fast on wall tablets** – only panels blur; five looks from *liquid* to *solid*.
- **A demo home inside** – one click adds a dashboard of a made-up home to try everything on,
  without touching your devices, in three layouts: one room at a time with a dock, a photo of the house with the
  most used cards, or all the rooms on one page.

## The cards

| Overview | Rooms | Climate and energy | Building blocks |
| --- | --- | --- | --- |
| [Date header](docs/cards/date-header.md) | [Room](docs/cards/room-card.md) | [Heat pump](docs/cards/heat-pump.md) · [Gas boiler](docs/cards/gas-boiler.md) | [Dashboard](docs/cards/dashboard.md) |
| [Clock and weather](docs/cards/clock-weather.md) | [Tile](docs/cards/tile.md) | [Schedule](docs/cards/schedule.md) | [Panel](docs/cards/panel.md) |
| [Status bar](docs/cards/status-bar.md) | [Lights](docs/cards/light.md) | [Air quality](docs/cards/air-quality.md) | [Pop-up](docs/cards/popup.md) |
| [People](docs/cards/people.md) | [Thermostat](docs/cards/thermostat.md) | [Radar](docs/cards/radar.md) | [Pop-up header](docs/cards/popup-header.md) |
| [Calendar](docs/cards/calendar.md) · [view](docs/cards/calendar-view.md) | [Blind](docs/cards/blind.md) | [Graph](docs/cards/graph.md) | [Tabs](docs/cards/tabs.md) |
| [Running now](docs/cards/now.md) | [Appliance](docs/cards/appliance.md) | [Chart](docs/cards/chart.md) | [Dock](docs/cards/dock.md) |
| [Notifications](docs/cards/notifications.md) · [Activity](docs/cards/activity.md) | [Media player](docs/cards/media.md) | [Period bar](docs/cards/period-bar.md) | [Divider](docs/cards/divider.md) |
| [Camera](docs/cards/camera.md) | [Room map](docs/cards/room-map.md) | [Value grid](docs/cards/value-grid.md) |  |
| [Security](docs/cards/security.md) | [Alarms](docs/cards/alarms.md) | [Sun and shading](docs/cards/sun-shading.md) |  |
| [Screensaver](docs/cards/screensaver.md) | [Alarm ringing](docs/cards/alarm-ring.md) | [Automation switch](docs/cards/automation.md) |  |

## Install

**Marketplace:** Settings → Marketplace → *Add from link* →
`https://github.com/martinargalas/glass-cards` → *Add* (the first time it asks to connect GitHub)
→ **Glass Cards** → *Install* → reload the browser. (An older Home Assistant with HACS: ⋮ → *Custom repositories*, type *Dashboard*.)

**By hand:** copy the `dist` folder of the [latest release](https://github.com/martinargalas/glass-cards/releases/latest) into `config/www/glass-cards/` and add
the resource `/local/glass-cards/glass-cards.js` (JavaScript module).

**Then:** reload the browser and open **any of your dashboards** (not the built-in *Overview* –
Home Assistant doesn't load custom cards there; *Map* works too). The bell gets a notification
**Glass Cards are installed** → **Install the demo dashboard** – every card on a made-up home
([Install → Your first Glass dashboard](docs/install.md#your-first-glass-dashboard)).

Details: [Install](docs/install.md).

## Quick start

1. Open one of your dashboards with `?glass-studio` at the end of the address – Dashboard Studio opens.
2. Click **New dashboard** and pick one of three demos by its picture – **By room**, **House** or **Classic**. A made-up home, pop-ups and all, appears in the sidebar. Or **From your rooms**: a dashboard of your own areas. [Which one to pick](docs/studio.md#a-new-dashboard).
3. Look around, then [make the demo your own](docs/recipes-advanced.md#a-demo-made-your-own) or [build one from scratch](docs/first-dashboard.md).

```yaml
type: custom:glass-dashboard
preset: sidebar
look: liquid
wallpaper: glass:hills-day
left:
  - type: custom:glass-panel
    cards:
      - type: custom:glass-clock-weather
        weather: weather.home
main:
  - type: custom:glass-panel
    layout: grid
    columns: 3
    cards:
      - type: custom:glass-room-card
        name: Living room
        icon: mdi:sofa
        entities:
          - entity: light.living_room
```

## Optional companions

- [Bubble Card](https://github.com/Clooos/Bubble-Card) – only if you prefer its pop-ups to Glass Cards' own.
- [apexcharts-card](https://github.com/RomRider/apexcharts-card) – for the Chart card.

## Development

```bash
npm install
npm run build        # dist/glass-cards.js with the cards (glass-core.js), their editor
                     # (glass-editor.js) and languages (lang-*.js) beside it, the wallpapers
npm run web          # the live demo on http://localhost:5174 (no Home Assistant needed;
                     # Bubble Card and the demo's other HACS cards go in web/vendor/)
npm run build:web    # the live demo for the web site → dist-web/
```

The demo home lives in `src/demo` and `examples/demo.yaml`; `scripts/docs-options.mjs` fills
the option tables in `docs/cards` from the cards' code.

## Credits and licence

Built on other people's work – see [CREDITS.md](CREDITS.md). Wallpapers are generated for this
project. MIT licence.

An independent project, not affiliated with or endorsed by Home Assistant or the Open Home
Foundation.

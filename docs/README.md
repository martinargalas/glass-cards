# Glass Cards documentation

Glass Cards are cards for Home Assistant dashboards with a liquid glass look – and **Dashboard
Studio**, the editor you build the whole dashboard in, with a live preview on a phone, a
tablet or a wall display.

![A glass dashboard](images/rooms/home.webp)

You don't need to know YAML. Everything on these pages can be done in Dashboard Studio; the
YAML is there for when you want to copy, share or fine-tune.

## Start here

1. [Install Glass Cards](install.md) – from the Marketplace or by hand, in a minute.
2. [Try the demo dashboard](demo.md) – a made-up home with every card on it, in three layouts (by room, house or classic). Nothing it does reaches your devices.
3. [Make the demo your own](recipes-advanced.md#a-demo-made-your-own), or [build your first dashboard](first-dashboard.md) from scratch – in Dashboard Studio, step by step. Not sure where to start from? [Which dashboard to pick](studio.md#a-new-dashboard).
4. [Or let an AI build it](build-with-ai.md) – describe your home, finish the details yourself.

## Dashboard Studio

[Dashboard Studio](studio.md) is the editor: structure, live preview, settings, pop-ups, saving. What you do in it:

- [Working with cards](studio-cards.md) – adding, moving and naming cards, picking several, copying between dashboards, keyboard shortcuts
- [Layout](layout.md) – areas, phones vs. tablets, panels, pages, showing cards only sometimes
- [Look and feel](appearance.md) – looks (liquid, frosted, Apple Home…), materials, [theme colours](appearance.md#theme-colours), [gradients behind cards](appearance.md#card-backgrounds), fonts, day and night, wallpapers
- [Actions and conditions](actions-and-conditions.md) – what a tap does, menus, and the rules that colour, animate or hide things

## The cards

**Overview** – what's going on at a glance

| Card | |
| --- | --- |
| [Activity](cards/activity.md) | What happened at home, day by day, and who did it – from Home Assistant's logbook |
| [Calendar](cards/calendar.md) | Upcoming events, grouped by day |
| [Clock and weather](cards/clock-weather.md) | Big clock, the weather now and a forecast with temperature bars |
| [Date header](cards/date-header.md) | The date or a greeting, holidays, name days, one-line facts |
| [Full calendar](cards/calendar-view.md) | A full-size calendar – month, week, day, agenda – on a photo of the month: add, change, drag and delete events |
| [Notifications](cards/notifications.md) | Messages from automations and alerts, in one pill |
| [People](cards/people.md) | Who is home, where the others are, their phones' battery |
| [Radar](cards/radar.md) | Satellite clouds and rain radar, animated over the last hour |
| [Running now](cards/now.md) | Everything that is on in the home, switched off with one tap |
| [Screensaver](cards/screensaver.md) | A flip clock, a clock in liquid glass or what plays, across a whole wall tablet |
| [Status bar](cards/status-bar.md) | Small chips with values: power, hot water, the alarm… |

**Rooms and devices** – control, room by room

| Card | |
| --- | --- |
| [Alarm ringing](cards/alarm-ring.md) | The alarm when it rings: Snooze and slide to stop, over the dashboard or in a pop-up, on a morning or a night photo under liquid glass |
| [Alarms](cards/alarms.md) | Alarm clocks in one list: time, days, speakers and sound, no ringing on days off – you add them in the card |
| [Appliance](cards/appliance.md) | A machine that runs a job – washer, dishwasher, robot vacuum, coffee machine: ready templates for the common ones, any sensor set by hand |
| [Blind](cards/blind.md) | Blinds, rollers and gates: position and tilt bars, stop while it moves, quick choices, the automation's pause |
| [Lights](cards/light.md) | Bars, round buttons or a glass ring for brightness, white and colour; the room's scenes |
| [Media player](cards/media.md) | Made for Music Assistant (and YouTube Music in it), any player too: the cover lights the glass, grouping, the library in rows, search, a player and its library side by side, a screensaver |
| [Room](cards/room-card.md) | A room's photo or icon with buttons for its devices |
| [Room map](cards/room-map.md) | Pick rooms or lawn zones on a robot's map and clean or mow just those |
| [Thermostat](cards/thermostat.md) | Room temperature with a soft graph and the set point |
| [Tile](cards/tile.md) | One device: a switch, its picture and a level bar you drag; the tile takes its colour when on |

**Security** – who comes in, what the cameras saw

| Card | |
| --- | --- |
| [Camera](cards/camera.md) | The live picture and Frigate's recordings: a tap plays one in its place; the camera's light and night vision under it |
| [Security](cards/security.md) | The alarm: arm modes, the countdown and a keypad – in a pop-up that opens when someone comes in (works best with Alarmo) |

**Climate and energy** – heat, air, sun and the numbers

| Card | |
| --- | --- |
| [Air quality](cards/air-quality.md) | The air quality index with a picture of the level and every pollutant |
| [Chart](cards/chart.md) | apexcharts-card in the glass look, following the period bar |
| [Graph](cards/graph.md) | A few sensors' last hours, one at a time – their names as tabs |
| [Heat pump](cards/heat-pump.md) | The heat flowing from outside to the house and the hot water tank |
| [Gas boiler](cards/gas-boiler.md) | The gas, the boiler, its pump, the house and the hot water, with the heating modes |
| [Period bar](cards/period-bar.md) | Day / week / month / year with back and forward – charts and values follow it ([how](periods.md)) |
| [Schedule](cards/schedule.md) | A weekly heating schedule – modes or own temperatures, per radiator valve, room or the whole system |
| [Sun and shading](cards/sun-shading.md) | The sun over a compass with your windows and the shading decision |
| [Value grid](cards/value-grid.md) | Numbers with − / + in a table, a column per season |

**Building blocks** – structure and navigation

| Card | |
| --- | --- |
| [Automation switch](cards/automation.md) | An automation on or off, and for how long |
| [Dashboard](cards/dashboard.md) | The full-screen layout every other card lives in |
| [Divider](cards/divider.md) | A rounded line, or a small heading |
| [Dock](cards/dock.md) | The icon bar at the bottom, top or side that opens pages or pop-ups |
| [Panel](cards/panel.md) | A glass frame that arranges cards in a row, column or grid |
| [Pop-up](cards/popup.md) | A pop-up opened by its #hash – no Bubble Card needed |
| [Pop-up header](cards/popup-header.md) | A glass header for a pop-up (glass or Bubble Card's) |
| [Sidebar](sidebar.md) | The panel a card opens at the side: what goes in it, its window, look and behaviour, opening it from anywhere |
| [Tabs](cards/tabs.md) | A switch that picks which cards of a panel show |

## Guides

- [Recipes](recipes.md) – step-by-step guides with pictures, and examples to copy:
  - [First steps](recipes-easy.md) – panels, pop-ups and sidebars from a card, dock buttons and pages, calendars, copying, theme colours, undoing mistakes
  - [A picture of your device](device-pictures.md) – a cut-out picture for a tile or an appliance: free tools, an AI prompt, where to put it
  - [Putting it together](recipes-intermediate.md) – scenes, phone and tablet, showing cards only sometimes, filters in a header, the radial menu, an alarm clock, the Dashboard item, messages
  - [For the whole house](recipes-advanced.md) – floors in the dock, energy by day to year, cameras with Frigate, shared pop-ups, moving from Bubble Card, a wall tablet
  - [Blinds that follow the sun](automation-cards.md) – step by step, with the helpers and the automations behind it
- [Day, Week, Month, Year](periods.md) – every value, chart and heading that can follow the period picked, and its settings
- [A house that follows the weather](live-weather.md) – clouds, rain, snow and fog over a photo of a house, all four seasons, day and night – with your own house step by step
- [Questions and answers](faq.md) – performance, themes, card_mod, other cards inside, troubleshooting
- [For developers: plugin API](plugin-api.md) – build your own glass cards on the same base
- [Credits](credits.md) – the work of others Glass Cards build on: Bubble Card, apexcharts-card and more

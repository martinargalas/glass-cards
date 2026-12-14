# Glass Cards documentation

Glass Cards are cards for Home Assistant dashboards with a liquid glass look – and **Glass
Studio**, the editor you build the whole dashboard in, with a live preview on a phone, a
tablet or a wall display.

![A glass dashboard](images/rooms/home.webp)

You don't need to know YAML. Everything on these pages can be done in Dashboard Studio; the
YAML is there for when you want to copy, share or fine-tune.

## Start here

1. [Install Glass Cards](install.md) – from the Marketplace or by hand, in a minute.
2. [Try the demo dashboard](demo.md) – a made-up home with every card on it, in two layouts (classic or by room). Nothing it does reaches your devices.
3. [Build your first dashboard](first-dashboard.md) – in Dashboard Studio, step by step.

## Learn the parts

| | |
| --- | --- |
| [Dashboard Studio](studio.md) | The editor: structure, live preview, drag and drop, pop-ups, saving |
| [Look and feel](appearance.md) | Looks (liquid, frosted, Apple Home…), materials, colours, fonts, day and night, wallpapers |
| [Layout](layout.md) | Areas, phones vs. tablets, panels, pages, showing cards only sometimes |
| [Actions and conditions](actions-and-conditions.md) | What a tap does, menus, and the rules that colour, animate or hide things |
| [Day, Week, Month, Year](periods.md) | Values, charts and headings that follow the period picked – energy pages step by step |
| [Sidebar](sidebar.md) | The panel a card opens at the side: what goes in it, its window, look and behaviour, opening it from anywhere |

## The cards

**Overview** – what's going on at a glance

| Card | |
| --- | --- |
| [Date header](cards/date-header.md) | The date or a greeting, holidays, name days, one-line facts |
| [Clock and weather](cards/clock-weather.md) | Big clock, the weather now and a forecast with temperature bars |
| [Status bar](cards/status-bar.md) | Small chips with values: power, hot water, the alarm… |
| [People](cards/people.md) | Who is home, where the others are, their phones' battery |
| [Calendar](cards/calendar.md) | Upcoming events, grouped by day |
| [Full calendar](cards/calendar-view.md) | A full-size calendar – month, week, day, agenda – on a photo of the month: add, change, drag and delete events |
| [Running now](cards/now.md) | Everything that is on in the home, switched off with one tap |
| [Notifications](cards/notifications.md) | Messages from automations and alerts, in one pill |
| [Camera](cards/camera.md) | The live picture and Frigate's recordings: a tap plays one in its place; the camera's light and night vision under it |
| [Security](cards/security.md) | The alarm: arm modes, the countdown and a keypad – in a pop-up that opens when someone comes in (works best with Alarmo) |

**Rooms** – control

| Card | |
| --- | --- |
| [Room](cards/room-card.md) | A room's photo or icon with buttons for its devices |
| [Lights](cards/light.md) | Scenes and a brightness bar per light |
| [Tile](cards/tile.md) | One device: a switch, its picture and a level bar you drag; the tile takes its colour when on |
| [Thermostat](cards/thermostat.md) | Room temperature with a soft graph and the set point |
| [Timer](cards/timer.md) | Kitchen timers on a dial – drag to the minutes, presets, pause, +1 min |
| [Blind](cards/blind.md) | Blinds, rollers and gates: position and tilt bars, stop while it moves, quick choices, the automation's pause |
| [Alarms](cards/alarms.md) | Alarm clocks in one list: time, days, speakers and sound, no ringing on days off – you add them in the card |
| [Alarm ringing](cards/alarm-ring.md) | The alarm when it rings: Snooze and slide to stop, over the dashboard or in a pop-up, on a morning or a night photo under liquid glass |
| [Appliance](cards/appliance.md) | A machine that runs a job – washer, dishwasher, robot vacuum, coffee machine: ready templates for the common ones, any sensor set by hand |
| [Room map](cards/room-map.md) | Pick rooms or lawn zones on a robot's map and clean or mow just those |
| [Media player](cards/media.md) | Made for Music Assistant (and YouTube Music in it), any player too: the cover lights the glass, grouping, the library in rows, search, a player and its library side by side, a screensaver |

**Climate and energy**

| Card | |
| --- | --- |
| [Heat pump](cards/heat-pump.md) | The heat flowing from outside to the house and the hot water tank |
| [Air quality](cards/air-quality.md) | The air quality index with a picture of the level and every pollutant |
| [Graph](cards/graph.md) | A few sensors' last hours, one at a time – their names as tabs |
| [Schedule](cards/schedule.md) | A weekly heating schedule – modes or own temperatures, per radiator valve, room or the whole system |
| [Radar](cards/radar.md) | Satellite clouds and rain radar, animated over the last hour |
| [Period bar](cards/period-bar.md) | Day / week / month / year with back and forward – charts and values follow it ([how](periods.md)) |
| [Chart](cards/chart.md) | apexcharts-card in the glass look, following the period bar |
| [Automation switch](cards/automation.md) | An automation on or off, and for how long |
| [Sun and shading](cards/sun-shading.md) | The sun over a compass with your windows and the shading decision |
| [Value grid](cards/value-grid.md) | Numbers with − / + in a table, a column per season |

**Building blocks** – structure and navigation

| Card | |
| --- | --- |
| [Dashboard](cards/dashboard.md) | The full-screen layout every other card lives in |
| [Panel](cards/panel.md) | A glass frame that arranges cards in a row, column or grid |
| [Tabs](cards/tabs.md) | A switch that picks which cards of a panel show |
| [Dock](cards/dock.md) | The icon bar at the bottom that opens pages or pop-ups |
| [Pop-up](cards/popup.md) | A pop-up opened by its #hash – no Bubble Card needed |
| [Pop-up header](cards/popup-header.md) | A glass header for a pop-up (glass or Bubble Card's) |
| [Divider](cards/divider.md) | A rounded line, or a small heading |

## Guides

- [Recipes](recipes.md) – a wall tablet, a phone dashboard, energy charts, a quiet night look
- [Blinds that follow the sun](automation-cards.md) – the automation cards, with the helpers and the automation behind them
- [Questions and answers](faq.md) – performance, themes, card_mod, other cards inside, troubleshooting
- [For developers: plugin API](plugin-api.md) – build your own glass cards on the same base
- [Credits](credits.md) – the work of others Glass Cards build on: Bubble Card, apexcharts-card and more

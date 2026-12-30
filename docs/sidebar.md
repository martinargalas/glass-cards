# Sidebar

A sidebar is a panel that a card opens at the side of the screen. It holds what didn't fit on the card:
the device's other switches, its readings, graphs, a program to pick, or whole cards. A light's tile
opens its brightness, colour and scenes. A coffee machine opens its boilers and shot counter. The
*Air quality* card opens every pollutant.

![The office with the Mac mini's sidebar open: its readings and graphs from the right](images/sidebar/office.webp)

It behaves like a [panel](cards/panel.md) with exactly one column. Its parts sit one under another, and
its look has the same three levels of glass a panel has. On a phone it takes the whole screen by
default.

- [Which cards have one](#which-cards-have-one)
- [Opening it](#opening-it)
- [What goes in it](#what-goes-in-it)
- [Layout](#layout)
- [The window: header, size, position](#the-window-header-size-position)
- [Look](#look)
- [Behaviour](#behaviour)
- [Footer, and buttons that close or open a sidebar](#footer-and-buttons-that-close-or-open-a-sidebar)
- [Opening and closing it from elsewhere](#opening-and-closing-it-from-elsewhere)
- [Appliance and tile: the same with `panel_`](#appliance-and-tile-the-same-with-panel_)
- [In Dashboard Studio](#in-dashboard-studio)
- [Examples](#examples)
- [All options](#all-options)

## Which cards have one

| Card | What it shows by itself |
| --- | --- |
| [Appliance](cards/appliance.md) | A sidebar laid out from a template for its kind (coffee machine, dishwasher, computer…), or a card of its own (a robot's [room map](cards/room-map.md)). |
| [Tile](cards/tile.md) | A light's brightness, colour and scenes, or a card of its own (`panel`). |
| [Air quality](cards/air-quality.md) | Every sensor of the air. |
| [Schedule](cards/schedule.md) | Its settings: the schedules, the temperatures, how it heats. |
| [Lights](cards/light.md) | The light's settings. |
| [Alarms](cards/alarms.md) | The alarms. |
| [Blind](cards/blind.md), [Calendar](cards/calendar.md), [Clock and weather](cards/clock-weather.md), [Date header](cards/date-header.md), [Heat pump](cards/heat-pump.md), [Media player](cards/media.md), [People](cards/people.md), [Room](cards/room-card.md), [Running now](cards/now.md), [Security](cards/security.md), [Status bar](cards/status-bar.md), [Sun and shading](cards/sun-shading.md), [Thermostat](cards/thermostat.md) | Only what you put in it. |

The glass cards keep their sidebar under `sidebar:`. The appliance and the tile keep the same keys at
the card's top level, each with `panel_` in front (see [below](#appliance-and-tile-the-same-with-panel_)).

## Opening it

On a glass card, `sidebar_opens` picks the gesture:

```yaml
sidebar_opens: hold   # tap | double_tap | hold – none (or left out): no sidebar
```

The gesture counts anywhere on the card and takes over the card's own action for that gesture. With
`tap`, a tap on a slider opens the sidebar, but dragging still slides. With `double_tap`, the first tap
still does what it did.

An appliance opens its sidebar with its round button (and from its tile). A tile opens it with its round
button, and with a tap too when `tap_opens: panel` is set (a small tile does that by itself).

Any sidebar with an `id` can also be opened from anywhere else – see
[Opening and closing it from elsewhere](#opening-and-closing-it-from-elsewhere).

## What goes in it

```yaml
sidebar:
  title: Living room              # default: the card's name
  icon: mdi:sofa                  # by the title
  switches: [light.floor_lamp, switch.fan]
  pills: [sensor.living_room_temperature, sensor.living_room_humidity]
  charts:
    - { entity: sensor.living_room_co2, hours: 12, color: "#5fb3a6" }
  cards:
    - type: custom:glass-thermostat
      entity: climate.living_room
```

Its parts, from top to bottom in this order unless `order` says otherwise:

| Part | Key | Each row |
| --- | --- | --- |
| What the card shows by itself | `top` (in `order` only) | – |
| Switches | `switches` | an entity, or `{ entity, name, icon }` – on / off |
| Buttons | `buttons` | `{ entity }` (a button, script, scene, automation) or `{ action }`, with `name`, `icon`, and `close` / `open_sidebar` ([below](#footer-and-buttons-that-close-or-open-a-sidebar)) |
| Values | `pills` | an entity, or `{ entity, name, icon }` – a reading in a pill |
| Choices and numbers | `selects`, `numbers` | a select's options as chips; a number with − / + |
| Counters | `counters` | an entity – how many, in pills of their own |
| Graphs | `charts` | `{ entity, hours (24), color, min, max }` – the last hours, a soft line |
| Gauges | `meters` | `{ entity, max }` – a level that fills up |
| Cards | `cards` | any card: glass, Home Assistant, HACS |

`own: false` leaves out what the card shows by itself (Air's sensors, a light's settings), so only the
rows and cards you added are shown. Without it, they come under the card's own part.

A row with no entity picked yet (one from an appliance's template that nothing fitted) isn't shown on the
dashboard. Dashboard Studio shows it with a dashed *Not found* box so you can pick its entity.

### Tabs in it

Its cards keep their `visibility`, as in a panel – so a [tabs card](cards/tabs.md) on top switches
what it shows. The weather tile of the rooms demo: the forecast, or the radar.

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
    - type: custom:glass-clock-weather
      weather: weather.home
      show_clock: false
      daily_forecast: 4
      hourly_forecast: 4
      visibility: [{ condition: select, group: weather_side, id: forecast }]
    - type: custom:glass-radar
      height: 560
      visibility: [{ condition: select, group: weather_side, id: radar }]
```

## Layout

```yaml
sidebar:
  order: [cards, top, pills]   # these first, the rest after in their usual order
  gap: 14                      # px between the parts
  padding: 0 4px               # around them
  align: stretch               # stretch | start | center | end – across the column
  justify: start               # start | center | end | space-between | space-evenly – along it
```

It is always one column. `justify` only matters when the sidebar is taller than its content.

## The window: header, size, position

```yaml
sidebar:
  side: left            # the edge it comes in from: right (default) | left
  width: 480            # px or any CSS length (30vw); default 400
  height: auto          # full (the whole height, default) | auto (as tall as its content)
  position: center      # with height: auto – top | center | bottom
  inset: 16             # px from the screen's edges, default 12
  radius: 24            # px, its corners, default 30
  phone: bottom         # on a phone: full (the whole screen, default) | side | bottom (a sheet from the bottom)
```

**Its header.** By default the sidebar has a title bar with its title, its icon and a × to close it. The
title stays at the top while the rest scrolls.

```yaml
sidebar:
  header: false          # no title bar at all – put a header card of your own on top
  close_button: false    # the title, without the ×
  header_height: 60      # px, how tall the title bar is
  close_size: 52         # px, how large the × is (default 44)
  header_sticky: false   # the title scrolls away with the content
```

With `header: false`, something else has to close it. That can be a [Pop-up header](cards/popup-header.md),
whose × closes the sidebar it sits in, or a footer button with `close: true`. Escape, a tap beside it
(unless switched off) and `auto_close` close it too.

## Look

The look works like a [panel's](cards/panel.md) levels of glass. Without any of them the sidebar is
its own dark glass at night and light glass by day, and what is in it sits right on it.

```yaml
sidebar:
  glass: frosted                                     # the window itself
  glass_tint: { color: [40, 60, 120], strength: 30 }
  tile_glass: liquid                                 # its cards, and the boxes of its groups and graphs
  tile_tint: { color: [255, 255, 255], strength: 20 }
  control_glass: frosted                             # its buttons, chips, values, switches and − / +
  control_tint: { color: [124, 140, 240], strength: 40 }
```

Glass: `liquid` (the real WebGL liquid glass) | `dark-liquid` | `frosted` | `light` (no live blur) |
`flat` (no blur) | `solid` (fastest) | `home` (Apple Home's grey) | `none`.

A tint is `{ color: [r, g, b], strength: 0–100 }`. At 100 it is about 60 % colour.

`control_glass` also reaches the controls of the glass cards inside, the way a panel's does.

## Behaviour

```yaml
sidebar:
  scrim: blur           # behind it: dim (default) | blur | none
  close_outside: false  # a tap beside it doesn't close it
  push: true            # the dashboard shrinks into the room beside it instead of lying under it
  auto_close: 30        # closes after 30 seconds untouched
```

- **`scrim: none`** leaves the page usable while the sidebar is open. You can still tap cards and drag
  sliders. A tap beside it then closes it only with `close_outside: true`.
- **`push`** makes room for the sidebar: the whole dashboard, its dock too, shrinks into the space left
  beside it, only as far as the sidebar would cover it. Like `scrim: none`, the page stays usable. On a
  phone it does nothing.
- **`auto_close`** is meant for a wall tablet, so a sidebar isn't left open all day. Any touch inside it
  starts the count again.

## Footer, and buttons that close or open a sidebar

`footer` is a row of buttons at the bottom of the sidebar. It stays in view while the rest scrolls.
Its buttons are written like the `buttons` rows:

```yaml
sidebar:
  footer:
    - entity: script.good_night
      close: true                 # pressed: the script runs, then the sidebar closes
    - name: Kitchen
      icon: mdi:silverware-fork-knife
      open_sidebar: kitchen       # opens the sidebar with id: kitchen (this one closes)
    - name: Close
      icon: mdi:close
      close: true
```

`close` and `open_sidebar` work on any `buttons` row too. A button that only closes or opens a sidebar
needs no entity.

## Opening and closing it from elsewhere

Give the sidebar an `id`:

```yaml
sidebar:
  id: living
```

Then three things open it:

- **A link to `#living`**, the way Bubble Card's pop-ups open: a [dock](cards/dock.md) item's
  `link: "#living"`, a `navigate` action to `#living`, or the page opened with `#living` at the end of
  its address. Closing
  the sidebar takes `#living` away again, so the same link opens it next time.
- **The action `open-sidebar`**, from any glass card's tap, hold or double-tap action:

  ```yaml
  tap_action:
    action: open-sidebar
    sidebar: living
  ```

- **A button's `open_sidebar: living`** in another sidebar ([above](#footer-and-buttons-that-close-or-open-a-sidebar)).

The card that owns the sidebar has to be on the page. If the dashboard shows it more than once (a phone
and a tablet layout), the one in view opens.

**The action `close-sidebar`** closes the sidebar it is in, from any glass card inside it:

```yaml
tap_action:
  action: close-sidebar
```

Home Assistant's own action editor doesn't list `open-sidebar` and `close-sidebar`; write them in YAML,
or use a button's *Open the sidebar* and *Then close the sidebar* in Dashboard Studio.

## Appliance and tile: the same with `panel_`

The appliance and the tile keep every key at the card's top level, with `panel_` in front:

| A glass card's `sidebar:` | Appliance and tile |
| --- | --- |
| `title`, `icon` | `panel_title`, `panel_icon` |
| `id` | `panel_id` |
| `order`, `gap`, `padding`, `align`, `justify` | `panel_order`, `panel_gap`, `panel_padding`, `panel_align`, `panel_justify` |
| `side`, `width`, `height`, `position`, `inset`, `radius`, `phone` | `panel_side`, `panel_width`, … `panel_phone` |
| `header`, `close_button`, `header_sticky`, `header_height`, `close_size` | `panel_header`, `panel_close_button`, `panel_header_sticky`, `panel_header_height`, `panel_close_size` |
| `glass`, `glass_tint`, `tile_glass`, `tile_tint`, `control_glass`, `control_tint` | `panel_glass`, `panel_glass_tint`, … `panel_control_tint` |
| `scrim`, `close_outside`, `push`, `auto_close` | `panel_scrim`, `panel_close_outside`, `panel_push`, `panel_auto_close` |
| `switches`, `buttons`, `pills`, `selects`, `numbers`, `counters`, `charts`, `meters`, `footer` | the same, without `panel_` |
| `cards` | `sidebar_cards` |

```yaml
type: custom:glass-appliance
view: tile
entity: switch.linea_mini
kind: coffee
panel_id: coffee
panel_side: left
panel_glass: frosted
footer:
  - { entity: script.descale, name: Descale, close: true }
```

## In Dashboard Studio

Pick a card and choose *Edit the sidebar* in its settings, or its *Sidebar* branch in the tree. The
sidebar opens over the preview where it opens on the dashboard. You edit it the way you edit the
dashboard:

- Hover a row to see its outline, ⋮ and trash. Click a row or a group to see its settings.
- Drag rows to reorder them, in the preview or in the tree.
- A “+” at a row's edge adds a row or a card right there.

The card's own part (Air's sensors, a light's settings) can be picked too. Its ⋮, trash and “+” work as
on any card, and the inspector shows the card's whole editor for it.

The inspector has the same tabs every card has:

- **Settings**
  - *Content* – its parts top to bottom: move them up or down, remove them, add one. The footer is
    always last.
  - *Window* – title, icon, side, title bar, ×, whether the title stays at the top.
  - *Size* – width, height, where (with *As tall as its content*).
  - *Layout* – the gap.
  - *Behaviour* – what is behind it, a tap beside it, push, closing by itself, a phone, its ID.
- **Appearance** – the window, cards and groups, buttons and chips: each a glass and a colour.
- **Advanced** – padding, align, justify, the distance from the screen's edges, the corners.

In the preview the sidebar sits inside the device frame. Push, the scrim and closing by itself only
happen on the dashboard.

## Examples

**A wall tablet:** the room's other lights and the air, closing by itself after a minute.

```yaml
type: custom:glass-air-quality
entity: sensor.living_room_air_quality
sidebar_opens: tap
sidebar:
  id: living
  switches: [light.floor_lamp, light.shelf]
  charts:
    - { entity: sensor.living_room_co2, hours: 24 }
  auto_close: 60
```

**From the left, with the dashboard pushed aside** (a dock on the right):

```yaml
sidebar:
  side: left
  width: 420
  push: true
```

**A header of your own**, with its × closing the sidebar:

```yaml
sidebar:
  header: false
  order: [cards, top]
  cards:
    - type: custom:glass-popup-header
      name: Living room
      icon: mdi:sofa
```

**A small window in the middle of the edge**, as tall as what is in it:

```yaml
sidebar:
  height: auto
  position: center
  width: 340
  radius: 24
  inset: 24
  scrim: blur
```

**A dock item that opens a sidebar:**

```yaml
type: custom:glass-dock
items:
  - { icon: mdi:sofa, name: Living room, link: "#living" }
```

## All options

Written in `sidebar:` on a glass card, and with `panel_` at the top level on an appliance and a tile.

| Option | Type | Default | |
| --- | --- | --- | --- |
| `title` | string | the card's name | its title |
| `icon` | icon | – | by its title |
| `id` | string | – | opens it from elsewhere: `#id`, `open-sidebar`, `open_sidebar` |
| `own` | boolean | true | false: the card's own part left out |
| `order` | list | the order above | its parts top to bottom: `top`, `switches`, `buttons`, `pills`, `selects`, `counters`, `charts`, `meters`, `cards` |
| `gap` | number | 14 | px between its parts |
| `padding` | string | – | around them, e.g. `0 4px` |
| `align` | string | stretch | stretch / start / center / end |
| `justify` | string | start | start / center / end / space-between / space-evenly |
| `side` | string | right | right / left |
| `width` | number / string | 400 | px, or a CSS length |
| `height` | string | full | full / auto |
| `position` | string | center | with `height: auto`: top / center / bottom |
| `inset` | number / string | 12 | px from the screen's edges |
| `radius` | number | 30 | px, its corners |
| `phone` | string | full | full / side / bottom |
| `header` | boolean | true | false: no title bar |
| `close_button` | boolean | true | false: no × |
| `header_height` | number | as its title | px, the title bar's height |
| `close_size` | number | 44 | px, the size of its × |
| `header_sticky` | boolean | true | false: the title scrolls away |
| `glass`, `glass_tint` | glass, tint | its own | the window |
| `tile_glass`, `tile_tint` | glass, tint | on the window | its cards and boxes |
| `control_glass`, `control_tint` | glass, tint | as they are | its buttons, chips, values, switches, − / + |
| `scrim` | string | dim | dim / blur / none |
| `close_outside` | boolean | true (false with `scrim: none` or `push`) | a tap beside it closes it |
| `push` | boolean | false | the dashboard shrinks into the room beside it |
| `auto_close` | number | – | seconds untouched |
| `switches`, `buttons`, `pills`, `selects`, `numbers`, `counters`, `charts`, `meters` | list | – | its rows |
| `footer` | list | – | buttons at the bottom, always in view |
| `cards` | list | – | any cards (an appliance's and a tile's: `sidebar_cards`) |

On the card itself: `sidebar_opens` (tap / double_tap / hold) and the older `sidebar_title`.

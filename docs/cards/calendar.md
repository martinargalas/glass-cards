# Calendar

`custom:glass-calendar`

Upcoming events from one or more calendars, grouped by day – Today, Tomorrow, then the dates. Each calendar has its colour. The idea follows [atomic-calendar-revive](https://github.com/totaldebug/atomic-calendar-revive) by [totaldebug](https://github.com/totaldebug).

![The next days of two calendars](../images/cards/calendar.webp)

## Uses

- **The side column** – what's on today and in the next days.
- **The family's week** – each calendar in its colour.

## Quick start

```yaml
type: custom:glass-calendar
days: 7
max_events: 6
hide_empty: true
calendars:
  - entity: calendar.family
    color: blue
  - entity: calendar.utilities
    color: orange
```

## Features

### Days and events

`days` – how far ahead; `max_events` – how many (the rest as *+1 more*); `hide_empty` – days with nothing on left out. `show_location` adds where.

### Tap it

A tap opens the [Full calendar](calendar-view.md) over the dashboard: the month, the week, a day or the agenda of the same calendars, on a photo of the month. Its settings go under `calendar_view`. For Home Assistant's own calendar instead, set **A tap opens** in the card's editor to *Home Assistant's calendar* (`tap_opens: ha`); a `tap_action` of your own replaces both.

```yaml
calendar_view:
  days_off: [calendar.holidays]   # holidays tint their day
```

### Colour

Each calendar's `color` marks its events; on a panel of the rooms dashboard the text takes the panel's colours.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `calendars` | (CalendarSource \| string)[] |  |
| `entities` | string[] | Entities |
| `days` | number | Days |
| `max_events` | number | Max. events |
| `show_location` | boolean | Show location |
| `show_title` | boolean | Show title |
| `title` | string | Title |
| `hide_empty` | boolean | Hide when empty |
| `fit` | boolean | Fit the free space (scroll inside) |
| `tap_action` | action | Tap |
| `calendar_view` | map of unknown | a tap (with no tap_action of its own): the calendars in full – glass-calendar-view's settings |
| `tap_opens` | "glass" \| "ha" | what a tap opens (with no tap_action of its own): glass – the calendars in full over the dashboard (default); ha – Home Assistant's own calendar |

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

- `fit: true` – in a column it takes the space left, scrolls inside and fades out at the bottom.
- Events load when the card appears, when a calendar changes, every 15 minutes and after midnight – never on unrelated changes.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

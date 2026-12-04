# Calendar

`custom:glass-calendar`

Upcoming events from one or more calendars, grouped by day – Today, Tomorrow, then the dates. Each calendar has its colour. The idea follows [atomic-calendar-revive](https://github.com/totaldebug/atomic-calendar-revive) by [totaldebug](https://github.com/totaldebug).

![Calendar](../images/cards/calendar.webp)

**Good for:** the side column.

## Quick start

```yaml
type: custom:glass-calendar
days: 5
max_events: 6
calendars:
  - entity: calendar.family
    color: blue
  - entity: calendar.waste_collection
    color: green
```

## Tap it

A tap opens the [Full calendar](calendar-view.md) over the dashboard: the month, the week, a day or the agenda of the same calendars, on a photo of the month. Its settings go under `calendar_view`. For Home Assistant's own calendar instead, set **A tap opens** in the card's editor to *Home Assistant's calendar* (`tap_opens: ha`); a `tap_action` of your own replaces both.

```yaml
calendar_view:
  days_off: [calendar.czech_holidays]   # holidays tint their day
```

## Tips

- `fit: true` – in a column it takes the space left, scrolls inside and fades out at the bottom.
- Events load when the card appears, when a calendar changes, every 15 minutes and after midnight – never on unrelated changes.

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

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

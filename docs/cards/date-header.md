# Date header

`custom:glass-date-header`

Today's date – or a greeting (“Good afternoon”) – with one-line facts under it: today's holiday, name day, the power use, anything a sensor knows. Date format and language follow your profile.

![Date, name day and two lines](../images/cards/date-header.webp)

## Uses

- **The top of a side column** or a page's header.
- **A day at a glance** – the holiday, whose name day, is the alarm on.

## Quick start

```yaml
type: custom:glass-date-header
holidays: calendar.holidays        # HA's Holiday integration
nameday: sensor.nameday            # a sensor whose state is today's names
lines:
  - entity: sensor.house_power
    format: power                  # 1450 W → 1.5 kW
    icon: mdi:home-lightning-bolt-outline
    text: "{value} {unit} in the house"
  - entity: alarm_control_panel.home_alarm
    icon: mdi:shield-check-outline
    text: Secured
    visible: { state_not: [disarmed] }
```

## Layouts

### Date

The default – the date, today's holiday and name day, and your lines under it, one each – the picture at the top.

### Greeting

`greeting: true` – “Good morning”, “Good afternoon”… by the time of day instead of the date.

![Greeting](../images/date-header/greeting.webp)

### One line

`join: " · "` – every line on one, joined by the text you give.

![One line](../images/date-header/line.webp)

## Features

### Lines

Each line is a value: an entity's state, formatted (`format`, `precision`, `unit`), with an icon of its own. `text` fills a pattern – `{value}`, `{unit}`, `{name}`, `{state}` (raw), `{attr:name}`, `{state:sensor.other}`. `visible:` shows a line only while its condition holds.

### Size and colour

`styles: { date_size: 26px, date_line_size: 14px }` – the date's and the lines' size (default 30 / 22 px, for a header over the wallpaper). On a panel of the rooms dashboard the text takes the panel's colours; over the wallpaper it is white with a soft shadow. `align` – start, center or end.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `align` | "start" \| "center" \| "end" | Alignment |
| `date_format` | Intl.DateTimeFormatOptions | Date format (Intl, YAML) |
| `title` | string | Title |
| `lines` | Line[] | Lines |
| `holidays` | string | A calendar of public holidays (HA's Holiday integration): today's one, while it is on. |
| `nameday` | string | A sensor whose state is today's names (from a name day integration or a template). |
| `greeting` | boolean | A greeting by the time of day instead of the date. |
| `join` | string | The lines as one, joined by this. |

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

- `date_format: { weekday: short, day: numeric, month: short }` – your own date format (the narrow-phone short weekday is automatic).
- Without `holidays` and `nameday` the card is the date and your lines only.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

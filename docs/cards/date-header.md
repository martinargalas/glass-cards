# Date header

`custom:glass-date-header`

Today's date – or a greeting (“Good afternoon”) – with one-line facts under it: today's holiday, name day, the power use, anything a sensor knows. Date format and language follow your profile.

![Date header](../images/cards/date-header.webp)

**Good for:** the top of the side column or the header.

## Quick start

```yaml
type: custom:glass-date-header
greeting: true                     # "Good morning" instead of the date
holidays: calendar.holidays        # HA's Holiday integration
lines:
  - entity: sensor.grid_power
    text: "{state} from the grid"
  - entity: alarm_control_panel.home_alarm
    icon: mdi:shield-check-outline
    text: Secured
    visible: { state_not: [disarmed] }
```

## Tips

- `join: " · "` puts all lines on one: *Home 2 · 1.2 kW · secured*.
- Each line takes `visible:` – it shows only while its condition holds.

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
| `align` | "start" \| "center" \| "end" | Alignment |
| `date_format` | Intl.DateTimeFormatOptions | Date format (Intl, YAML) |
| `title` | string | Title |
| `lines` | Line[] | Lines |
| `holidays` | string | A calendar of public holidays (HA's Holiday integration): today's one, while it is on. |
| `nameday` | string | A sensor whose state is today's names (from a name day integration or a template). |
| `greeting` | boolean | A greeting by the time of day instead of the date. |
| `join` | string | The lines as one, joined by this. |

<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

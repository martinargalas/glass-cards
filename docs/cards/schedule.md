# Schedule

`custom:glass-schedule`

A weekly heating schedule: seven days in half hours, each block a **mode** (Comfort, Eco, Away…) or a **temperature of its own** (a radiator valve's 21.5° in the evening). Home Assistant does the heating; the card draws and edits the week.

![The week in the Climate pop-up](../images/cards/schedule.webp)

## Uses

- **The heating's week** – Comfort in the mornings and evenings, Eco while you're out, Away on holiday.
- **For the whole home, a room or one radiator valve** – a tab each.

## Quick start

```yaml
type: custom:glass-schedule
title: Weekly schedule
modes:                      # default Comfort 22°, Eco 19°, Away 16°
  - id: comfort
    name: Comfort
    temperature: 22
    preset: comfort         # the devices' preset of this mode, when they have it
    icon: mdi:sofa-outline
schedules:                  # schedule helpers made elsewhere, shown too (never deleted here)
  - schedule.heating
```

## Layouts

`orientation` turns the week; horizontal is the default.

### Horizontal

A row a day, the hours across – the picture at the top.

### Vertical

`orientation: vertical` – a column a day, the hours down, for a phone. `visible_days` sets how many days are in view, `peek_day` how much of the next one shows; swipe sideways for the rest.

![The week on a phone](../images/schedule/phone.webp "phone")

```yaml
type: custom:glass-schedule
responsive:
  mobile:
    orientation: vertical
    visible_days: 5
    peek_day: 35          # % of a day
```

## Features

### Change a block

A tap picks a block – it never changes anything. The picked block gets a grip at each end: drag one to move its start or end, drag its middle to move it along the day; it snaps to half hours and the neighbours take the time it leaves. The bar by it sets its mode, a temperature of its own, or none. **Undo** takes back each change.

![A picked block](../images/schedule/pick.webp)

### Schedules and their settings

Several schedules, a tab each: the whole system's, a room's, a single valve's. An administrator creates one (`+`), and in its settings renames it, picks what it heats and sets each mode's temperature – its hours a week next to it. **Delete** removes the helper and its automation; with the last schedule the blueprint goes too.

![Schedule settings](../images/schedule/settings.webp)

### How it heats

Each schedule is a [schedule helper](https://www.home-assistant.io/integrations/schedule/) whose blocks carry `mode`, `temperature` and `preset`, run by an automation from the bundled **Glass schedule** blueprint (`blueprints/automation/glass_schedule.yaml`). At each block's start it switches the thermostats to their preset of that name when they have one (a heat pump's `comfort`), else sets the temperature. A change made by hand holds until the next block. A device with its own programme inside (a Viessmann heat pump) keeps it.

### In a pop-up's header

In a [glass pop-up](popup.md) with a header (`glass-popup-header`) the tabs and the settings / new buttons go up into the header while the schedule's page is shown, as in the pictures. `controls_in_header: false` keeps them over the week.

### Colour and material

Each block is liquid glass over a glow of the dashboard's accent – as strong as the mode is warm: Comfort full, Eco lighter, Away almost clear; a mode's own `color` instead. `bars_glass` – the blocks' material; `tabs_glass` / `tabs_color` – the tabs' when they are not in a header.

## Options

| Option | Default | |
|---|---|---|
| `title` | Weekly schedule | the heading |
| `modes` | Comfort, Eco, Away | `id`, `name`, `temperature`, `preset`, `icon` |
| `schedules` | – | schedule helpers not made by the card, shown as tabs too |
| `orientation` | horizontal | `horizontal` or `vertical` |
| `visible_days` | 7 | vertical: the days in view, 1–7 |
| `peek_day` | 35 | vertical: how much of the next day shows, % of a day (0–90) |
| `tabs_glass`, `tabs_color` | liquid glass, accent | the tabs' and buttons' material |
| `bars_glass` | liquid glass | the blocks: glass over a glow of the accent (another material: its look, the glow in it) |

## Tips

- The times are half hours: a block made elsewhere at 6:45 shows (and is saved back) at the nearest half hour.
- In a pop-up with `auto_close`, give the schedule's page `auto_close: 0` so it stays open while you work in it.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

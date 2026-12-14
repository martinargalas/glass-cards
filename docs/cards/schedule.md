# Schedule

`custom:glass-schedule`

![A weekly schedule](../images/schedule/week.webp)

A weekly heating schedule: seven days in half hours, each a **mode** (Comfort, Eco, Away…) or a **temperature of its own** (a radiator valve's 21.5° in the evening).

- **Tap a block to pick it** – a tap never changes anything. The picked block gets a grip at each end: drag one to move its start or end, drag its middle to move it along the day; it snaps to half hours, its time shown over it, and the neighbours take the time it leaves (or give the time it covers). A bar by it shows its time and sets its mode, an own temperature, or none. **Undo** (top right) takes back each change.
- **A bar a day, a block a mode's run of hours** as liquid glass over a glow of the dashboard's accent – as strong as the mode is warm among the modes: Comfort full, Eco lighter, Away almost clear glass; a mode's own `color` instead of the accent. Each mode's temperature (per schedule – a bedroom's Comfort may be warmer than the office's) and its hours a week are in the settings.
- **In a [glass pop-up](popup.md) with a header** (`glass-popup-header`) the tabs and the undo / settings / new buttons go up into the header while the schedule's page is shown; without one they stay over the week. `controls_in_header: false` (in Glass Studio: *Controls*) keeps them over the week anyway.
- **Several schedules**, a tab each: the whole system's, a room's, a single radiator valve's.
- **Home Assistant does the heating**, not the card: each schedule is a [schedule helper](https://www.home-assistant.io/integrations/schedule/) whose blocks carry `mode`, `temperature` and `preset` in their data, and an automation from the bundled **Glass schedule** blueprint (`blueprints/automation/glass_schedule.yaml`). At each block's start it switches the thermostats to their preset of that name when they have one (a heat pump's `comfort` / `sleep`), else sets the temperature. A change made by hand holds until the next block.
- **An administrator** creates (`+`), renames, re-targets and deletes schedules (the settings button). Deleting removes the helper and its automation; with the last schedule the blueprint goes too – nothing is left behind.
- A device with its own time programme inside (a Viessmann heat pump) keeps it: Home Assistant can't change it.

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
tabs_glass: liquid-gl       # the tabs when not in a header (core/materials); tabs_color tints them
bars_glass: liquid-gl       # the blocks: glass over a glow of the accent
```

| Option | Default | |
|---|---|---|
| `title` | Weekly schedule | the heading |
| `modes` | Comfort, Eco, Away | `id`, `name`, `temperature`, `preset`, `icon` |
| `schedules` | – | schedule helpers not made by the card, shown as tabs too |
| `tabs_glass`, `tabs_color` | liquid glass, accent | the tabs' and buttons' material |
| `bars_glass` | liquid glass | the blocks: glass over a glow of the accent (another material: its look, the glow in it) |

The times are half hours: a schedule made elsewhere with a block at 6:45 shows (and is saved back) at the nearest half hour.

In a pop-up with `auto_close`, give the schedule's page its own `auto_close: 0` so it stays open while you work in it:

```yaml
pages:
  - name: Schedule
    hash: "#schedule"
    auto_close: 0
    cards: [ … ]
```

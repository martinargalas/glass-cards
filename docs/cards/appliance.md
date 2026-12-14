# Appliance

`custom:glass-appliance`

A machine that runs a job – a washing machine, a dishwasher, a robot vacuum, a coffee machine, a
lawn mower – told the way you'd say it: *Washing · 42 min left*, *Cleaning the kitchen*, *Ready*.
Its progress fills the card, its controls and readings wait in its sidebar.

![A washing machine](../images/appliance/washer.webp)

**Good for:** the machines of a home, on a room's page or a devices page.

**Tile or Appliance?** An Appliance *is* a [Tile](tile.md) that knows what the machine does. A tile
shows one entity; an appliance reads a handful of them (state, progress, time left, door, alerts) and
lays out its sidebar for its kind. See [Tile or Appliance?](tile.md#tile-or-appliance).

## Kinds

Pick what the machine is with `kind` – each kind is a ready template for the most common machines:
which sensors it uses, what the card says while it runs, which controls and readings its sidebar has.
You fill in the entity; the rest is laid out for you.

| | |
| --- | --- |
| ![Speaker](../images/appliance/speaker.webp) | ![Air purifier](../images/appliance/purifier.webp) |
| **Speaker** – plays, pauses, sets the volume | **Purifier** – its speed, the room's air on the bar |
| ![Vacuum](../images/appliance/vacuum.webp) | ![Coffee machine](../images/appliance/coffee.webp) |
| **Vacuum, mower** – battery, cleaning, back to its dock | **Coffee machine** – warming up, the shot, steam round it |
| ![Dishwasher](../images/appliance/dishwasher.webp) | ![Computer](../images/appliance/computer.webp) |
| **Dishwasher, washer, dryer, oven** – program, progress, time left | **Computer** – its health, one reading on the bar |

Also `heat_pump` and `aircon` (a climate entity, its set point on the bar).

![A heat pump](../images/appliance/heat-pump.webp)

## Quick start

```yaml
type: custom:glass-appliance
view: tile
kind: washer
entity: sensor.washer_job_state
remaining: sensor.washer_remaining_time
```

## Sensors: found, or set by hand

For machines from the well-known integrations the card finds the other sensors of the same device by
itself – Home Connect (Bosch, Siemens, Neff), La Marzocco, SmartThings, LG ThinQ, Miele, Electrolux,
Haier, Whirlpool. You give one entity, it finds the rest.

**Every kind also has slots you can fill in by hand** – from any integration, a smart plug, a template
sensor. A sensor set by hand always wins over the one that was found; a slot left empty is simply not
shown. In Dashboard Studio the slots are in the **Device** section, under the entity.

| Kind | `entity` | Slots |
| --- | --- | --- |
| `washer`, `dryer`, `dishwasher`, `oven` | its status (or a power sensor in W) | `progress`, `remaining`, `completion`, `program`, `door`, `power`, `alerts` |
| `vacuum`, `mower` | `vacuum.*` / `lawn_mower.*` | `battery`, `progress`, `remaining`, `charging`, `alerts` |
| `coffee` | its power switch | `brewing`, `shot`, `temperature`, `target`, `ready_at`, `program`, `alerts`, `counters` |
| `computer` | its power switch or connectivity sensor | `status`, `value` |
| `purifier` | `fan.*` | `air_quality`, `filter`, `alerts` |
| `speaker` | `media_player.*` | `alerts` |
| `heat_pump`, `aircon` | `climate.*` | as the climate gives them |

States it doesn't know: `run_states` / `pause_states` / `done_states`, or `run_above` for a power
sensor (W).

```yaml
type: custom:glass-appliance
view: tile
kind: coffee
entity: switch.coffee_machine
temperature: sensor.coffee_machine_boiler
target: number.coffee_machine_target
brewing: binary_sensor.coffee_machine_brewing
alerts: [binary_sensor.coffee_machine_water_tank]
```

## Layouts

`view: tile` is the [Tile](tile.md) – large or small, with a picture and every tile option. Without a
picture the machine's icon sits in a glass circle. The default, `view: bar`, is a bar of liquid glass
with a drawer of controls under it – for a list of machines; a washer's drawer shows the stages of
its cycle, lit in the dashboard's accent.

![An appliance as a bar](../images/appliance/bar.webp)

## The main reading

`primary` picks what the card shows first – a small tile's corner, a large tile's bar:

| `primary` | Shows |
| --- | --- |
| `auto` (default) | what the kind says – the time left while it runs, its state at rest |
| `progress` | how far it got (*62 %*) |
| `remaining` | the time left (*42 min*) |
| `state` | what it does (*Washing*, *Cleaning*) |
| `entity` | any reading – `primary_entity`: its power, its battery |

## Progress over the card

`progress_overlay: true` fills the whole card from the left while a job runs – the same % as the bar
and the ring. A washer without a progress sensor gets it from when its cycle started and when it ends.

## Sidebar

The kind's template lays out the sidebar: a coffee machine's boilers, steam and shot counter, a
dishwasher's programs and start, a computer's CPU, memory and disk. A row nothing was found for says
*Not found* – pick its entity or delete it. Add your own rows, or whole cards (a robot's
[room map](room-map.md)), as on a [tile](tile.md#sidebar). Everything about the window itself is on
the [Sidebar](../sidebar.md) page.

## Picking it

With `select_group`, tapping the card picks it – cards in the same panel can show for it (a robot's
map next to the list):

```yaml
select_group: devices
select: vacuum
```

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `view` | "bar" \| "tile" | how it looks: bar (default – a bar of glass, its drawer under it) or tile (a tile with its picture and a side panel; the tile's own look options – size, image, effect, progress_style… – apply) |
| `home_connect` | string | a Home Connect appliance (a Bosch / Siemens / Neff dishwasher or coffee machine): the prefix its entities share or any of them – the rest is found; its panel: custom:glass-program-panel |
| `la_marzocco` | string | a La Marzocco espresso machine (Linea Mini / Micra, GS3): its power switch or the prefix its entities share – its panel: custom:glass-espresso-panel |
| `shot_time` | number | la_marzocco: the shot's target in seconds – the bar (or the ring) full (default 30) |
| `sidebar` | "lists" | lists: the sidebar is exactly its lists (pills, switches, numbers…) – Glass Studio lays them out from the kind's template, each row filled from the device's entities; left out: the kind's own sidebar |
| `programs` | { name?: string; icon?: string; home_connect: string }[] | sidebar: lists – a Home Connect appliance's programs, their options and start, on top (`home_connect`: any of its entities) |
| `select_group` | string | Group |
| `picked_first` | boolean | its `select` is the group's pick until one is tapped |
| `primary` | "auto" \| "progress" \| "remaining" \| "state" \| "entity" | the main reading under the name (a tile: its corner, its bar): auto, progress, remaining, state, or entity (`primary_entity`) |
| `primary_entity` | string |  |
| `progress_overlay` | boolean | while a job runs (a cycle, a cleaning, a mowing, a bake): a light gradient over the whole card, filled as far as it got |
| `entity` **required** | string | required – unless the machine is named by `home_connect` / `la_marzocco` |
| `run_states` | string[] | washer: the states that mean each phase, for an integration whose states aren't known (see core/washer) |
| `pause_states` | string[] | Paused states |
| `done_states` | string[] | Done states |
| `run_above` | number | washer: a power sensor as `entity` – running above this many W (default 5) |
| `kind` | "vacuum" \| "mower" \| "washer" \| "coffee" \| "dishwasher" \| "dryer" \| "oven" \| "computer" \| "purifier" \| "speaker" \| "heat_pump" \| "aircon" | default: from the entity's domain (vacuum, lawn_mower, else a washer); coffee / dishwasher / dryer / computer: a machine of any integration put together from its slots |
| `name` | string | Name |
| `icon` | string | Icon |
| `battery` | string | Battery (%) |
| `progress` | string | Progress (%) |
| `room_names` | map of string | vacuum: display names of the rooms in the progress' `current_room` |
| `charging` | string |  |
| `machine` | string |  |
| `remaining` | string |  |
| `power` | string | washer: its power (on until switched off; default `binary_sensor.<name>_power` next to `sensor.<name>_washer_machine_state`) |
| `completion` | string | washer: when the cycle ends (a timestamp; default the machine state's `…_completion_time`) |
| `stages` | Stage[] |  |
| `start` | action |  |
| `pause` | action |  |
| `resume` | action |  |
| `stop` | action | mower: end the job where it is (default `mammotion.cancel_job`) |
| `nudge` | { up?: string; left?: string; right?: string; down?: string } |  |
| `select` | string | Id |
| `hold_action` | action | Hold |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | Color when on |
| `bar_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `bar_color` | string | Colour of the bar (a tint of its material). |
| `picked_glass` | material | Material of the picked one – see [Materials](../appearance.md#materials). |
| `picked_color` | string | Colour of the picked one (a tint of its material). |
| `fill_color` | string | Colour of the fill (a tint of its material). |
| `fill_style` | "fade" \| "solid" \| "glow" \| "none" |  |
| `fill_strength` | number | Fill strength (%) |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `tray_glass` | material | Material of the drawer under a bar – see [Materials](../appearance.md#materials). |
| `tray_color` | string | Colour of the drawer under a bar (a tint of its material). |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `current_glass` | material | Material of the current one – see [Materials](../appearance.md#materials). |
| `current_color` | string | Colour of the current one (a tint of its material). |
| `overlay_color` | string | the gradient's colour (default: the accent on a bar, white on a lit tile) |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

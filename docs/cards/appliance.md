# Appliance

`custom:glass-appliance`

A machine that runs a job, told the way you'd say it: *Washing · 42 min left*, *Cleaning the kitchen*, *Ready*. It reads the machine's sensors by itself, shows how far its job got, and lays out its controls and readings in its sidebar.

![A Mac mini](../images/cards/appliance.webp) ![A coffee machine](../images/appliance/coffee.webp)

## Uses

- **Washers, dryers, dishwashers, ovens** – the program, how far it got, the time left.
- **Robot vacuums and mowers** – cleaning or mowing, the battery, back to the dock.
- **Coffee machines** – warming up, the shot, the boilers.
- **Purifiers and speakers** – the room's air, the music.
- **Computers, heat pumps, air conditioners** – their health, their set point.

An appliance looks like a [Tile](tile.md) and takes every tile option. The difference: a tile shows one entity, an appliance reads a handful of them and knows what the machine does. See [Tile or Appliance?](tile.md#uses)

## Quick start

Give it the machine's kind and its main entity:

```yaml
type: custom:glass-appliance
view: tile
kind: dishwasher
entity: sensor.dishwasher_operation_state
```

The card finds the machine's other sensors by itself (see [Sensors](#sensors)). Add `size: large` and `image:` for a picture of the machine.

## Layouts

`view` picks the layout: a tile (`view: tile`, large or small), or a bar (the default).

### Large tile

A picture of the machine, its switch and a bar of liquid glass with its main reading. `image_mode: cover` lays a photo over the whole tile instead, as on a [tile](tile.md#photo).

![A robot vacuum on a large tile](../images/appliance/large.webp)

```yaml
view: tile
size: large
image: /local/devices/vacuum.png   # a transparent PNG of the machine alone
```

The picture is used as it is: a transparent PNG cropped tight to the machine. How to make one, with free tools or an AI prompt: [A picture of your device](../device-pictures.md).

### Small tile

An icon, the name and the main reading in the corner. While a job runs, the tile fills itself as far as it got.

![A washing machine on a small tile](../images/appliance/small.webp)

### Bar

`view: bar` is a bar of liquid glass with a drawer of controls under it – for a list of machines. A washer's drawer shows the stages of its cycle.

![An appliance as a bar](../images/appliance/bar.webp)

## Features

### Colour and material

While it runs, the card takes the machine's colour or the dashboard's accent; `color:` gives it your own. At rest it wears its material – `glass:` picks it, as on a [tile](tile.md#colour-and-material).

### Level

The bar of a large tile is the machine's level – drag along it: a purifier's speed, a speaker's volume. A heat pump's and an air conditioner's bar has − and + for the set point instead.

![A purifier's speed on its bar](../images/appliance/level.webp)

### Progress

While a job runs, the bar fills as far as it got and says the time left; `program` names it. A small tile shows the time left in its corner and fills itself (`progress_overlay`, on a large tile too if you like). A washer without a progress sensor gets it from when its cycle started and when it ends.

| Large | Small |
| --- | --- |
| ![A large tile with progress](../images/appliance/progress.webp) | ![A small tile with progress](../images/appliance/progress-small.webp) |

### The main reading

`primary` picks what the card shows first – a small tile's corner, a large tile's bar: `auto` (the time left while it runs, its state at rest), `progress`, `remaining`, `state`, or `entity` with `primary_entity` (its power, its battery).

### Kinds

`kind` says what the machine is. Each kind is a ready template: which sensors it reads, what the card says while it runs, which controls and readings its sidebar has.

| | |
| --- | --- |
| ![Speaker](../images/appliance/speaker.webp) | ![Air purifier](../images/appliance/purifier.webp) |
| **`speaker`** – plays, pauses, sets the volume | **`purifier`** – its speed, the room's air on the bar |
| ![Vacuum](../images/appliance/vacuum.webp) | ![Coffee machine](../images/appliance/coffee.webp) |
| **`vacuum`, `mower`** – cleaning, battery, back to its dock | **`coffee`** – warming up, the shot, steam round it |
| ![Dishwasher](../images/appliance/dishwasher.webp) | ![Computer](../images/appliance/computer.webp) |
| **`dishwasher`, `washer`, `dryer`, `oven`** – program, progress, time left | **`computer`** – its health, one reading on the bar |
| ![Heat pump](../images/appliance/heat-pump.webp) | ![Air conditioner](../images/appliance/aircon.webp) |
| **`heat_pump`** – the water it heats, its set point | **`aircon`** – cooling or heating, its set point on the bar |

### Sensors

For machines from the well-known integrations the card finds the other sensors of the same device by itself – Home Connect (Bosch, Siemens, Neff), La Marzocco, SmartThings, LG ThinQ, Miele, Electrolux, Haier and Whirlpool. You give one entity; it finds the rest.

Every kind also has slots you can fill in by hand – from any integration, a smart plug or a template sensor. A sensor set by hand wins over a found one; an empty slot is not shown. The slots are options of the card, written as in the example below. In **Dashboard Studio** the slots are in the **Device** section.

| Kind | `entity` | Slots |
| --- | --- | --- |
| `washer`, `dryer`, `dishwasher`, `oven` | its status (or a power sensor in W) | `progress`, `remaining`, `completion`, `program`, `door`, `power`, `alerts` |
| `vacuum`, `mower` | `vacuum.*` / `lawn_mower.*` | `battery`, `progress`, `remaining`, `charging`, `alerts` |
| `coffee` | its power switch | `brewing`, `shot`, `temperature`, `target`, `ready_at`, `program`, `alerts`, `counters` |
| `computer` | its power switch or connectivity sensor | `status`, `value` |
| `purifier` | `fan.*` | `air_quality`, `filter`, `alerts` |
| `speaker` | `media_player.*` | `alerts` |
| `heat_pump`, `aircon` | `climate.*` | as the climate gives them |

```yaml
type: custom:glass-appliance
view: tile
kind: coffee
entity: switch.coffee_machine
temperature: sensor.coffee_machine_boiler
brewing: binary_sensor.coffee_machine_brewing
alerts: [binary_sensor.coffee_machine_water_tank]
```

A washer, dryer or dishwasher runs when its status says so: `run`, `washing`, `rinsing`, `spinning`, `drying` and the
like, in capitals or not. When yours says something else, list its words – the list then replaces the known ones:

```yaml
run_states: [in progress, eco cycle]
done_states: [ready to unload]
```

### Picking it

With `select_group`, a tap on the card picks it, and other cards of the panel can show for it – a robot's [room map](room-map.md) next to the list of machines.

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
| `sidebar` | "lists" | lists: the sidebar is exactly its lists (pills, switches, numbers…) – Dashboard Studio lays them out from the kind's template, each row filled from the device's entities; left out: the kind's own sidebar |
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

## Look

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

## Sidebar

The kind lays out the sidebar: a coffee machine's boilers, steam and shot counter, a dishwasher's programs and start, a computer's CPU, memory and disk. A row nothing was found for says *Not found* – pick its entity or delete it. Add your own rows, or whole cards, as on a [tile](tile.md#sidebar). See [Sidebar](../sidebar.md).

## Tips

- A robot vacuum's switch starts it and sends it home; while it drives home the switch is off, and a tap starts it again.
- States the card doesn't know: list them in `run_states`, `pause_states` and `done_states`, or give a power sensor and `run_above` (W).

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

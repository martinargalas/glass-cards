# Appliance

`custom:glass-appliance`

Machines that work on their own – a washing machine, a robot vacuum, a lawn mower – as a bar of liquid glass: the name, what it's doing, its progress or battery. Under it a drawer with its controls (start, pause, dock, nudge arrows) – or, for a washer, the stages of its cycle.

![Appliance](../images/cards/appliance.webp)

**Good for:** a devices page; one card per machine, a panel of them is the list.

## Quick start

```yaml
type: custom:glass-appliance
entity: vacuum.robot_vacuum
name: Robot vacuum
battery: sensor.robot_vacuum_battery
```

### A washing machine

```yaml
type: custom:glass-appliance
kind: washer
entity: sensor.washer_job_state
machine: sensor.washer_machine_state
remaining: sensor.washer_remaining_time
completion: sensor.washer_completion_time     # the bar fills with the cycle's progress
```

The states of SmartThings, LG ThinQ, Home Connect, Miele, Electrolux, Haier and Whirlpool are known. Anything else: its status sensor with `run_states` / `done_states`, a binary sensor, or a smart plug's power in W.

### A lawn mower

```yaml
type: custom:glass-appliance
entity: lawn_mower.garden_mower
progress: sensor.garden_mower_progress
battery: sensor.garden_mower_battery
nudge: { up: button.mower_forward, left: button.mower_left, right: button.mower_right, down: button.mower_back }
```

## The main reading

`primary` picks what the appliance shows first, in each of its layouts: in a small tile's corner, on a large tile's bar, under a bar's name. Glass Studio has it under *Layout* as *Main reading* – a template fills in the sidebar, this says what you want to see at a glance.

| `primary` | shows |
| --- | --- |
| `auto` (default) | as the kind says it – a running machine its time left (else its %), at rest its state |
| `progress` | how far its job got (*62 %*) |
| `remaining` | its time left (*42 min*) |
| `state` | what it is doing (*Washing*, *Cleaning*, *Off*) |
| `entity` | any reading, `primary_entity`: its power (*1 850 W*), its battery, a temperature |

While nothing runs, `progress` and `remaining` show the state. The % is the same one the bar's fill, the tile's ring and `progress_overlay` show.

```yaml
type: custom:glass-appliance
view: tile
size: small
kind: washer
entity: sensor.washer_job_state
primary: entity
primary_entity: sensor.washer_power     # the watts in the corner
```

## Progress over the card

`progress_overlay: true` lays a light, see-through gradient over the whole card while a job runs – a washer's cycle, a vacuum's or a mop's cleaning, a mowing, a dishwasher's program, an oven's bake – filled from the left as far as it got. Everything under it stays as it is: the name, the state, the buttons, the stages. It takes the same % as the card's other progress (the bar's fill, the tile's bar and ring), so they always agree; on a bar it takes the job's fill's place (charging keeps its own). Paused, it dims. Without a job on its way – or without anything saying how far – there is none.

```yaml
type: custom:glass-appliance
kind: washer
entity: sensor.washer_job_state
machine: sensor.washer_machine_state
remaining: sensor.washer_remaining_time
view: tile                   # a tile too (in glass-devices as well): over the tile, white on the lit tile
progress_overlay: true
overlay_color: teal          # its colour (default: the accent on a bar; white on a lit tile, the tile's colour on an unlit one)
```

A washer without a progress sensor of its own: the share is worked out from when its cycle started to when it ends (`completion`, else the time left). A robot without `progress`: its device's progress sensor.

## A tile instead of a bar

`view: tile` draws the appliance as a [Tile](tile.md) – its picture, its state under the name, the bar under it, a sidebar – and takes the tile's look options too (`size`, `image`, `image_mode`, `effect`, `progress_style`, `color`…).

### A Home Connect dishwasher

A Bosch / Siemens / Neff dishwasher from the Home Connect integration takes its `entity` – any of the appliance's (its operation state, its power switch…) – and `kind: dishwasher`; its other entities are found from that one. The tile keeps only what matters: its state under the name (*Ready*, *Washing*, *Finished*, *Door open*), while a program runs the bar fills and says how far and how long (*42 % · 1 h 24 min left*) – with the ring (`progress_style: ring`) the % and the program in the ring, the time left and when it ends on the bar (*1 h 24 min left · 16:43*); at rest the program it would start. The rest is in its panel (the round button, or a tap anywhere): the state, progress, time left, end and door in pills, the programs to pick from, the program's options (Extra dry, Speed+…), and Start – or Pause / Resume and Stop (a second tap within a few seconds stops it). Start needs remote start allowed on the appliance; the panel says so when it is not.

```yaml
type: custom:glass-appliance
view: tile
entity: sensor.dishwasher_operation_state
kind: dishwasher
name: Dishwasher
image: /local/kitchen.jpg
image_mode: cover
```

With Home Assistant's entity registry the tile finds the appliance's entities by what they are, whatever they were renamed to. Any tile option set on the card wins (`program`, `panel`, `tap_opens`…); the panel on its own is `type: custom:glass-program-panel` with `home_connect` (the prefix its entities share) (`programs:` keeps only some, `chip_glass`, `button_glass`, `toggle_glass` their materials).

### A Home Connect coffee machine

A Siemens EQ / Bosch VeroCafe the same way: its `entity` and `kind: coffee`. The tile shows the machine with its state (*Ready*, *Making*, *Standby*) and on the bar the drink it would make (*Cappuccino*) – or what wants a hand first (*Water tank empty*, *Drip tray full*, *Beans empty*). While it makes one, steam curls round it and the bar fills (*Making · Espresso*). Its panel: the drinks, the strength and the temperature as capsules, the size − / +, Make, and how many it made (Coffees, Espressos…); reminders for later (*Descale in 20 cups*) wait there too.

```yaml
type: custom:glass-appliance
view: tile
entity: sensor.coffee_maker_operation_state
kind: coffee
name: Coffee maker
image: /local/devices/coffee-machine.png
```

A Home Connect tile works out what the appliance is from its programs; a coffee machine gets `effect: steam` by default.

Which integration the machine comes from is found from its entity – Glass Studio shows only the kind and the entity, nothing integration-specific. Cards of old naming the machine by `home_connect: <prefix>` or `la_marzocco: <prefix>` keep working; Glass Studio shows them as the entity and the kind and writes that on the next change.

### A La Marzocco espresso machine

A lever machine on the counter – a Linea Mini, Linea Micra or GS3 from the La Marzocco integration – with its power switch as `entity` and `kind: coffee`. The tile keeps its switch; under the name *Standby*, *Warming up*, *Ready*, *Brewing*; while it warms up the bar fills towards the moment the boiler is hot and says when (*Ready at 7:42*), while a shot runs it counts its seconds against `shot_time` (default 30) and steam curls round the machine. The ring in the picture's place too only when asked: `progress_style: ring` or `both`. At rest the bar shows the boiler's temperature. Its panel: the power and the steam boiler, when the boilers are hot, the coffee temperature − / +, the steam level, prebrew / preinfusion, a backflush (a second tap starts it) and how many coffees it made.

```yaml
type: custom:glass-appliance
view: tile
entity: switch.linea_mini
kind: coffee
name: Linea Mini
image: /local/devices/linea-mini.png
```

Every machine – a Home Connect one, a La Marzocco – works as a bar (`view: bar`, the default: its state and what it does on the bar, filling while it runs; in the drawer its power and its panel) and as a tile, large and small, its progress as `progress_style` says: `bar` (default – the picture stays, its steam too; the bar fills and says the % with the rest, *42 % · 1 h 24 min left*), `ring` (the ring with the % in the picture's place; the bar keeps only what the ring does not say – the time left, when it ends) or `both`. The small tile says how far it got in words (*1 h 24 min*, *40 %*, *18 s*).


## The sidebar: a template for its kind

Picking the *Appliance* in Glass Studio lays out its sidebar from a template for that kind – a coffee machine's power, steam boiler, ready time, last shot, water tank, coffee temperature, steam level, prebrew, backflush and how many coffees it made; a dishwasher's power, state, time left, end, door, program and start; a computer's uptime, temperature, network, traffic, CPU, memory and disk… Each row is filled with an entity of the same device, found by its domain, its device class and its name. A row nothing fits is marked *Not found*: pick its entity, or delete it. *Fill in again from the device* fills the empty rows anew (a new entity, the device changed). The rows are the sidebar's lists – rename, reorder, delete or add any – and `sidebar: lists` says the sidebar is exactly them. A Home Connect appliance gets its programs (their options and start) as one row.

In Glass Studio the sidebar is edited where it shows: *Edit the sidebar* in the card's settings (or its *Sidebar* branch in the tree, under the card) opens it over the preview, the way it opens on the dashboard. It is edited the way the dashboard is: hover a row for its outline, its trash and ⋮ buttons; click it (or a group of rows) and the inspector shows its settings, with chips for the entities of the same device to pick from; drag rows to reorder them (in the preview or the tree); a “+” at a row's edge opens the same choice as on the dashboard – what kind of row – and adds it right there. An appliance's own sidebar (a card of its own, like a vacuum's room map, or what it shows by itself) is one block on top; rows you add come under it. Day / night and the schematic show it too. On a phone it opens as a sheet from the bottom.

Besides rows, the sidebar takes whole cards – any glass, Home Assistant or HACS card, picked by category as on the dashboard (“+” → *Or a card*). They go in `sidebar_cards`, under the rows:

```yaml
sidebar_cards:
  - type: custom:glass-air-quality
    entity: sensor.living_room_air_quality
```

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; the appliance
and the tile write it at the top level with `panel_` in front (`panel_side`, `panel_width`, `panel_id`…).

```yaml
type: custom:glass-appliance
view: tile
entity: switch.linea_mini
kind: coffee
sidebar: lists
switches:
  - { entity: switch.linea_mini, name: Power }
  - { entity: switch.linea_mini_steam_boiler, name: Steam boiler }
numbers:
  - { entity: number.linea_mini_coffee_target_temperature, name: Coffee temperature }
selects:
  - { entity: select.linea_mini_steam_level, name: Steam }
```

Without `sidebar: lists` (a card written by hand) the kind's own sidebar shows, as before.

## Another integration? Put it together

A plain [Tile](tile.md) becomes one too: pick its *Appliance* in Glass Studio and it turns into `glass-appliance` with `view: tile`, its look kept.

Not a Home Connect or a La Marzocco one? Pick its `kind` and fill in what it has – each slot is one entity, and a slot left empty simply isn't shown. The look stays ours: the same tile, bar and panel as above. In Glass Studio the kind shows only its own slots.

| kind | `entity` | slots |
| --- | --- | --- |
| `coffee` | its power switch | `brewing` (on while it makes one), `shot` (s), `temperature` (the boiler now), `target` (its target – a number gets − / + in the panel), `ready_at` (when it is hot), `program` (the drink: a sensor, or a select to pick it), `alerts` (water tank, beans… the first one stops it), `counters` |
| `dishwasher`, `dryer`, `washer`, `oven` | its status (or a power sensor in W; an oven's switch: on while it bakes) | `progress`, `remaining`, `completion`, `program`, `door`, `alerts`, `power`; states it doesn't know: `run_states` / `pause_states` / `done_states`, `run_above` |
| `mower`, `vacuum` | `lawn_mower.*` / `vacuum.*` | `battery`, `progress`, `remaining`, `charging`, `alerts`; `start` / `pause` / `stop` instead of the domain's own |
| `computer` | its power switch or connectivity sensor | `status` (its health), `value` (one reading on the bar); graphs in its sidebar |
| `purifier` | `fan.*` | `air_quality` (PM2.5, AQI – on the bar; `value_scale: air` draws its scale, green to red, under the bar's glass), `filter` (life left, %), `alerts`; its modes and speed in the panel come from the fan |
| `speaker` | `media_player.*` | none needed – the tile plays, pauses and sets the volume itself; its sources in the panel |

Warming up without a ready time: while `temperature` is more than 1.5 °C short of `target`, the bar fills towards it (*94 / 96 °C*).

```yaml
type: custom:glass-appliance
view: tile
kind: coffee
entity: switch.coffee_machine
temperature: sensor.coffee_machine_boiler
target: number.coffee_machine_target
brewing: binary_sensor.coffee_machine_brewing
alerts: [binary_sensor.coffee_machine_water_tank]
program: select.coffee_machine_drink
```

A mower of any integration – Home Assistant's `lawn_mower` gives Mow, Pause and Go home; with Mammotion installed *End the job* (`mammotion.cancel_job`) comes too:

```yaml
type: custom:glass-appliance
view: tile
kind: mower
entity: lawn_mower.garden_mower
battery: sensor.garden_mower_battery
progress: sensor.garden_mower_progress
remaining: sensor.garden_mower_time_left
charging: binary_sensor.garden_mower_charging
```

As a bar a mower or vacuum keeps its own drawer (Mow, Pause, End the job, Go home, the nudge buttons).

### More in its sidebar

Its own controls are in its sidebar already (the round button – Settings – opens it). Anything else goes there too, as on a [tile](tile.md#the-sidebar) – in Glass Studio *+ Add to the sidebar*: `buttons` (an entity to press – button, script, scene – or `{ action: … }`), `selects` (their options as chips), `numbers` (− value +), `pills`, `charts` (the last hours), `meters`, `switches`.

```yaml
buttons:
  - { entity: button.coffee_machine_espresso, name: Espresso, icon: mdi:coffee }
  - { entity: script.coffee_descale, name: Descale, icon: mdi:water-sync }
selects: [select.coffee_machine_strength]
charts: [{ entity: sensor.coffee_machine_power, hours: 6 }]
```

### Picking what shows beside it

With `select_group`, tapping the bar picks it – cards in the same panel can show for it (a robot's map next to the list):

```yaml
select_group: devices
select: vacuum
picked_first: true       # picked until another one is tapped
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

# Tile

`custom:glass-tile`

One device on a tile of its own. The large tile shows the device's name, a switch in the corner, a picture of the device that breathes while it runs, and a bar of liquid glass with its level – the light's brightness, the speaker's volume, the fan's speed – that you set by dragging along it. The small tile is an icon in a glass circle with the name under it. A tap on either switches the device. Switched on, the glass takes the device's colour.

**Good for:** a room's page – the speaker, the purifier, the lamp, a few switches beside the bigger cards.

## Quick start

```yaml
type: custom:glass-tile
entity: media_player.living_room
name: Speaker
label: Living room
image: /local/devices/speaker.png   # a transparent PNG; without one the large tile shows the icon
```

```yaml
type: custom:glass-tile             # the small tile: no picture
entity: switch.coffee_maker
icon: mdi:coffee-maker-outline
```

### The level bar

| Device | The bar | Drag sets |
| --- | --- | --- |
| Light | brightness | brightness |
| Speaker (media player) | volume | volume |
| Fan, purifier | speed | speed |
| Cover | position | position |
| anything else | its state | – |

`value: sensor.purifier_airflow` shows another entity on the bar instead (e.g. 150 m³/h). The round button at the bar's end opens the device's dialog; `button: { icon: mdi:timer-outline, tap_action: … }` gives it another job, `button: false` leaves it out.

## The picture

- **Cut out** (`image_mode: cutout`, the default): a PNG with a transparent background showing the device alone – one object, nothing around it, seen from the front. It stands on the tile's colour with a shadow.
- **Whole** (`image_mode: cover`): any photo over the whole tile. The switch, the bar and its round button – and a cycle's ring (`progress`), on a disc – become liquid glass over it, as on a room card – one bar, or split in two with `bar_style: split`.

Either picture turns grey (and a touch dimmer) while the device is off, as a room card's photo with nothing on; `image_color: always` keeps it in colour.

Without a picture the tile shows the device's icon on its colour: its own `color`, else the dashboard's `accent`, else one by the device.

## A light's panel

A light's round button (Settings) opens its panel from the right edge – on a phone a sheet from the bottom. It holds the light's whole settings at once: the bulb (a tap switches it) glowing in the light's colour, the brightness, the colour temperature with warm / neutral / daylight, the colour (a hue strip and a few colours), the tile's `scenes` as cards with their names, and the light's effects – each only where the light can do it. A tap on the tile switches the light; `tap_opens: panel` makes it open the panel too.

Any tile can open a card of its own there: `panel` takes a card's config, the round button opens it from the right (`panel_title` names it). A smart display's alarms, say:

```yaml
type: custom:glass-tile
entity: media_player.bedroom_display
name: Nest Hub Max
image: /local/devices/nest-hub-max.png
button: { icon: mdi:alarm }
panel: { type: custom:glass-alarms }
panel_title: Alarms
```

```yaml
type: custom:glass-tile
entity: light.living_room
size: large
scenes:
  - { entity: scene.living_room_relax, name: Relax, icon: mdi:sofa }
  - scene.living_room_read
```

## Text and icons

On its colour (switched on) and over a whole photo the tile picks its text and icons itself – the name, the state under it, the icon, the readings, the bar's text: white or dark (`#1c1c1e`), whichever stands out more on the colour (WCAG contrast), or by how light the photo's top is. `ink: light` or `ink: dark` sets it instead. Off, the tile keeps the dashboard's glass text.

## By the device

| Device | The bar | Its round button | Over the picture |
| --- | --- | --- | --- |
| Media player | the volume (drag) | power | sound waves while it plays |
| Speaker that can't be switched off (a Sonos) | the volume (drag) | play / pause – the switch too; on while it plays | sound waves while it plays |
| Fan, air purifier | the speed (drag) | power | air flowing while it runs |
| Vacuum | the battery and what it does (the battery only with `show_state`: its state is under the name) | start / back to its dock | |
| Climate, water heater (a fridge, an oven) | − / + the temperature | | |
| With `progress` (any device whose run you follow) | the % and the time left (`remaining`), the bar filling | pause (`pause_action`) | the picture (a ring with the % with `progress_style: ring`) |
| Switch (a coffee maker) | its own icon and state | power | |
| Sensor, binary sensor (a fridge's door) | `value`, or none (`show_bar: false`) | | `stats`: readings, big |

```yaml
type: custom:glass-tile
entity: switch.dishwasher
name: Dishwasher
progress: sensor.dishwasher_progress
remaining: sensor.dishwasher_remaining
program: Eco 50°
pause_action: { action: perform-action, perform_action: script.dishwasher_pause }
```

`show_state: true` puts the device's state under the name (Running, Open, Cleaning…) where no `label` is given. A sensor switches nothing: no switch, a tap opens its dialog. `stats` shows readings big in the picture's place – a fridge, coloured while its door is open:

```yaml
type: custom:glass-tile
entity: binary_sensor.fridge_door
name: Fridge
size: large
show_state: true
show_bar: false
color: orange
stats:
  - { entity: sensor.fridge_temperature, name: Fridge }
  - { entity: sensor.freezer_temperature, name: Freezer }
```

### Saved places

A desk's heights, a blind's half-way: `presets` puts a short mark on the bar for each and a capsule above it; a tap takes the device there, a drag holds at a mark as it passes. The value is in the entity's units – a number's centimetres (`number.desk_height`), a blind's or a light's %. The bar names the place it stands at: *Sitting · 72 cm*.

```yaml
type: custom:glass-tile
entity: number.desk_height
name: Desk
presets:
  - { name: Sitting, value: 72, icon: mdi:chair-rolling }
  - { name: Standing, value: 112, icon: mdi:human-handsup }
```

`status: binary_sensor.mac_mini_problem` shows the device's health as a room card shows a device: under the name *Running*, *Problem* or *Off* (where no `label` is given), and in the bar's round button's place a disc – in the accent with its icon white while it runs, orange with a warning on a problem, plain glass while off (`status_icon`, default a server). Nothing more on the tile: the bar keeps its `value` (a CPU's load, a PC's power), the details belong in its panel (`panel:`). A binary sensor of the class problem is good while off, any other (connectivity, running) while on; a switch or a sensor saying on / ok / online / error / off works too.

The small tile shows its `stats` in its corner instead of On / Off (a fridge: 4° · −18°), a sensor its state.

### A Home Connect dishwasher

A Bosch / Siemens / Neff dishwasher from the Home Connect integration takes one line: `home_connect` – the prefix its entities share (`dishwasher`) or any of them. The tile keeps only what matters: its state under the name (*Ready*, *Washing*, *Finished*, *Door open*), while a program runs the bar fills and says how far and how long (*42 % · 1 h 24 min left*) – with the ring (`progress_style: ring`) the % and the program in the ring, the time left and when it ends on the bar (*1 h 24 min left · 16:43*); at rest the program it would start. The rest is in its panel (the round button, or a tap anywhere): the state, progress, time left, end and door in pills, the programs to pick from, the program's options (Extra dry, Speed+…), and Start – or Pause / Resume and Stop (a second tap within a few seconds stops it). Start needs remote start allowed on the appliance; the panel says so when it is not.

```yaml
type: custom:glass-tile
home_connect: dishwasher
name: Dishwasher
image: /local/kitchen.jpg
image_mode: cover
```

With Home Assistant's entity registry the tile finds the appliance's entities by what they are, whatever they were renamed to. Any option set on the tile wins (`program`, `panel`, `tap_opens`…); the panel on its own is `type: custom:glass-program-panel` with `home_connect` (`programs:` keeps only some, `chip_glass`, `button_glass`, `toggle_glass` their materials).

### A Home Connect coffee machine

A Siemens EQ / Bosch VeroCafe the same way: `home_connect: coffee_maker`. The tile shows the machine with its state (*Ready*, *Making*, *Standby*) and on the bar the drink it would make (*Cappuccino*) – or what wants a hand first (*Water tank empty*, *Drip tray full*, *Beans empty*). While it makes one, steam curls round it and the bar fills (*Making · Espresso*). Its panel: the drinks, the strength and the temperature as capsules, the size − / +, Make, and how many it made (Coffees, Espressos…); reminders for later (*Descale in 20 cups*) wait there too.

```yaml
type: custom:glass-tile
home_connect: coffee_maker
name: Coffee maker
image: /local/devices/coffee-machine.png
```

A Home Connect tile works out what the appliance is from its programs; a coffee machine gets `effect: steam` by default.

### A La Marzocco espresso machine

A lever machine on the counter – a Linea Mini, Linea Micra or GS3 from the La Marzocco integration – with `la_marzocco`: its power switch or the prefix its entities share. The tile keeps its switch; under the name *Standby*, *Warming up*, *Ready*, *Brewing*; while it warms up the bar fills towards the moment the boiler is hot and says when (*Ready at 7:42*), while a shot runs it counts its seconds against `shot_time` (default 30) and steam curls round the machine. The ring in the picture's place too only when asked: `progress_style: ring` or `both`. At rest the bar shows the boiler's temperature. Its panel: the power and the steam boiler, when the boilers are hot, the coffee temperature − / +, the steam level, prebrew / preinfusion, a backflush (a second tap starts it) and how many coffees it made.

```yaml
type: custom:glass-tile
la_marzocco: linea_mini
name: Linea Mini
image: /local/devices/linea-mini.png
```

Every appliance tile – a Home Connect one, a La Marzocco – works large and small, its progress as `progress_style` says: `bar` (default – the picture stays, its steam too; the bar fills and says the % with the rest, *42 % · 1 h 24 min left*), `ring` (the ring with the % in the picture's place; the bar keeps only what the ring does not say – the time left, when it ends) or `both`. The small tile says how far it got in words (*1 h 24 min*, *40 %*, *18 s*).

A robot vacuum with its map a tap away: `tap_opens: panel` and `panel: { type: custom:glass-room-map, entity: vacuum.robot, map: image.robot_rooms_map }`.

## Tips

- `size: large` makes the large tile without a picture (the icon in its place); `size: small` the small one even with a picture.
- `color` is the tile's colour when on. By default it follows the device: amber lights, green speakers, teal fans, blue switches.
- A tap anywhere on the tile switches the device, holding it opens the device's dialog; `tap_action` / `hold_action` change that.
- When the dashboard opens, the level and the bar's number count up from nothing as the tile rises in.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` | string | Entity |
| `name` | string | Name |
| `label` | string | under the name (a room, a model); default: none |
| `show_state` | boolean | under the name: the device's state (Running, Open, Cleaning…) – where no label is given |
| `presets` | { name: string; value: number; icon?: string }[] | the bar's saved places – a desk's sitting and standing height: a mark on the bar each, a capsule above it that takes the device there; value in the entity's units (a number's cm, else %) |
| `status` | string | the health: Running / Problem / Off under the name, a disc as a room card's device in the round button's place – All good / Problem / Offline – read from this entity (a server's or a computer's health: binary_sensor problem / connectivity, or a sensor saying ok…) |
| `stats` | (string \| { entity: string; name?: string; icon?: string })[] | the large tile without a picture: readings in its place, big (a fridge's and its freezer's temperature) |
| `icon` | string | Icon |
| `image` | string | a picture of the device (a transparent PNG) – makes the tile large |
| `size` | "auto" \| "large" \| "small" | large: the picture and a level bar; small: an icon and the name; auto: by the picture |
| `color` | string | the tile's colour when on (default: by the device – amber lights, green speakers…) |
| `ink` | "auto" \| "light" \| "dark" | text and icons on its colour (on) and over a whole photo: auto (default – white or dark, whichever stands out), light, dark |
| `value` | string | an entity whose state the bar shows instead of the device's level |
| `show_bar` | boolean | false: no level bar on the large tile |
| `show_toggle` | boolean | false: no switch in the corner |
| `button` | { icon?: string; tap_action?: action; play_pause?: boolean } \| false | the bar's round button; default: the device's dialog (a speaker's or a fan's: its power) – play_pause: a speaker's play / pause |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |
| `double_tap_action` | action | Double tap |
| `image_mode` | "cutout" \| "cover" | the picture: cutout – a transparent PNG of the device on the tile's colour (default); cover – a photo over the whole tile |
| `image_position` | string | image_mode: cover – the part of the photo kept where the tile cuts it (CSS background-position, default center: "30% 40%", "left") |
| `bar_style` | "full" \| "split" | the bar whole, or split: its text in one glass capsule, its round button in another (as a room card's) |
| `effect` | "auto" \| "none" \| "waves" \| "air" | the animation over the picture while it runs: auto (default) – sound waves on a speaker (while it plays), air on a fan; or picked for any device |
| `show_effects` | boolean | old: false = `effect: none` |
| `effect_position` | string | where on a whole photo (cover) the device stands, for its waves / air: "78% 55%" (default the middle) |
| `progress` | string | a run's progress in % (any device whose run you follow): the bar filling (`progress_style` – a ring in the picture's place instead or too) |
| `progress_style` | string | `bar` (default: the bar fills and says the % too, the picture stays), `ring` (the ring only – the bar keeps what the ring does not say, no fill), `both` |
| `remaining` | string | its time left: minutes, or the time it ends |
| `program` | string | under the ring's % (e.g. Eco 50°); default: the state |
| `pause_entity` | string | on while the cycle is paused (binary sensor / input_boolean): the ring and bar say Paused, the button resumes; a device whose state is `paused` needs none |
| `pause_action` | action | the round button while a cycle runs; default: `pause_entity` toggled (an input_boolean or switch), else the device's dialog. Off, the button switches the device on |
| `battery` | string | a vacuum's battery when not an attribute of it |
| `scenes` | (string \| { entity: string; name?: string; icon?: string; image?: string })[] | a light's scenes in its panel: entities, or { entity, name, icon / image } |
| `tap_opens` | "toggle" \| "panel" | a light or a tile with a `panel`: a tap switches it (default), or opens its panel from the right – the round button always opens it (without one, only this does) |
| `panel` | BaseCardConfig | a card of its own the round button opens in the side panel (a speaker's alarms: { type: custom:glass-alarms }) |
| `panel_title` | string | the side panel's title (default: the tile's name) |
| `home_connect` | string | a Home Connect appliance (a Bosch / Siemens dishwasher or coffee machine): the prefix its entities share or any of them – the tile shows only what matters, the rest in its panel (custom:glass-program-panel) |
| `la_marzocco` | string | a La Marzocco espresso machine (Linea Mini / Micra, GS3): its power switch or the prefix its entities share – heating, ready and the shot on the tile, the rest in its panel (custom:glass-espresso-panel) |
| `shot_time` | number | la_marzocco: the shot's target in seconds – the ring full (default 30) |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" | active (default): the picture greyscale while the device is off, in colour while on; always: in colour |
| `tile_color` | "active" \| "always" | active: the tile in its colour while the device is on, the card's surface while off; always: in its colour off too – the device's picture rests (smaller, paler, still). Default: always on a large tile with a cut-out picture, else active |
| `bar_glass` | material | the bar's (and its round button's) material (core/materials); default: liquid glass (WebGL) |
| `bar_color` | string | tints a CSS material of the bar |
| `toggle_glass` | material | the switch's material; default: liquid glass (WebGL) |
| `toggle_color` | string | Colour of the toggle (a tint of its material). |
| `button_glass` | material | the bar's round button(s) – a thermostat's − / + too; default: a light fill in the bar, on its own (split) the bar's material |
| `button_color` | string | Colour of the round button (a tint of its material). |
| `ring_glass` | material | the ring's disc; default over a whole photo the bar's material, elsewhere none (picking one adds the disc) |
| `ring_color` | string | Colour of the ring's disc (a tint of its material). |
| `ring_arc_color` | string | the ring's arc; default the dashboard's accent with a light gradient |
| `icon_glass` | material | the small tile's icon disc; default: a faint round fill |
| `icon_color` | string | Colour of the icon disc (a tint of its material). |

The editor shows only what the tile uses: a small tile has no bar, picture or cycle settings; a whole photo (cover) its part and where the device stands; a thermostat no round button; the time left and the pause button only with a progress; the battery only on a vacuum.
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

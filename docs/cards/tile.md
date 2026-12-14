# Tile

`custom:glass-tile`

One device on a tile of its own. The large tile shows the device's name, a switch in the corner, a picture of the device that breathes while it runs, and a bar of liquid glass with its level – the light's brightness, the speaker's volume, the fan's speed – that you set by dragging along it. The compact tile is an icon in a glass circle with the name under it and, in its corner, its one value – what the large tile's bar says (the purifier's 150 m³/h, the lamp's 60 %, the time a cycle has left). A tap on either switches the device. Switched on, the glass takes the device's colour.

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

`value: sensor.purifier_airflow` shows another entity on the bar instead (e.g. 150 m³/h). The round button at the bar's end does what `button` says: `sidebar`, `power`, `play_pause` (a speaker), `run` (a cycle's pause / resume), `clean` (a robot's start / back to its dock), `open_close` or `slats` (a blind), `dialog` (the device's own), `action` (with `button_icon` and `button_action`) or `none`. Left out, it is what fits the device – the sidebar if the tile has one, a speaker's play / pause, a blind's open / close, a switch's power, else the dialog – and Glass Studio writes that in, so the settings show the button the tile really has.

More buttons go on the bar with `bar_buttons` – each an entity as a room card's buttons: its icon (`icon_active` while on, `state_icons`), lit in its colour while on (`active_color`, `active_states`), a `badge`, an `animation`, its own `tap_action` / `hold_action`. A problem sensor lit orange, a light, a scene. As many show as fit; a narrow tile keeps its icon and one button – the round one, else the first of these.

```yaml
bar_buttons:
  - light.living_room_lamp
  - { entity: binary_sensor.purifier_filter, icon: mdi:air-filter, active_color: orange }
```

In Glass Studio the tile's settings follow the room card's: **Device**, **Layout** (picture or compact – and an appliance's bar or tile – as pictures), **Buttons**, **Photo**, **Status line**, then its colours, its sidebar and its actions.

## The picture

- **Cut out** (`image_mode: cutout`, the default): a PNG with a transparent background showing the device alone – one object, nothing around it, seen from the front. It stands on the tile's colour with a shadow.
- **Whole** (`image_mode: cover`): any photo over the whole tile. The switch, the bar and its round button – and a cycle's ring (`progress`), on a disc – become liquid glass over it, as on a room card – one bar, or split in two with `bar_style: split`.

Either picture turns grey (and a touch dimmer) while the device is off, as a room card's photo with nothing on; `image_color: always` keeps it in colour.

Without a picture the tile shows the device's icon on its colour: its own `color`, else the dashboard's `accent`, else one by the device.

## The sidebar

Anything the tile has more – readings, graphs, switches, buttons – goes in its sidebar, which opens from the right edge (on a phone a sheet from the bottom). Add the parts and it is there, nothing to connect: a large tile opens it with the round button at the bar's end, a small one with a tap. In Glass Studio *Edit the sidebar* (or the **Sidebar** branch under the tile in the tree) opens it over the preview, edited the way the dashboard is – click a row or a group of rows to change it, drag rows to reorder them, “+” at a row's edge opens the choice of what to add there (an empty sidebar: *+ Add to the sidebar*):

| Part | Option | What it shows |
| --- | --- | --- |
| Values | `pills` | a reading in a pill |
| Graphs | `charts` | a sensor's last hours (`hours`, `color`, `min` / `max`) |
| Gauges | `meters` | a level that fills up (`max`) |
| Switches | `switches` | on / off |
| Buttons | `buttons` | one press – a button, a script, a scene, or an `action` |
| Choices | `selects` | a select's options as chips |
| Numbers | `numbers` | a number with − / + |

```yaml
type: custom:glass-tile
entity: switch.mac_mini
size: large
image: /local/devices/mac-mini.png
pills: [sensor.mac_mini_cpu, sensor.mac_mini_memory]
charts: [{ entity: sensor.mac_mini_power, hours: 12 }]
switches: [switch.mac_mini_fan]
```

Each item is an entity, or `{ entity, name, icon }`. `panel_title` names the sidebar; `tap_opens: panel` makes a tap on a large tile open it too.

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; the appliance
and the tile write it at the top level with `panel_` in front (`panel_side`, `panel_width`, `panel_id`…).

Besides rows, the sidebar takes whole cards – any glass, Home Assistant or HACS card, picked by category as on the dashboard (“+” → *Or a card*). They go in `sidebar_cards`, under the rows:

```yaml
sidebar_cards:
  - type: custom:glass-air-quality
    entity: sensor.living_room_air_quality
```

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

A small lamp's, media player's or blind's tile takes a drag across it: sideways it sets the brightness (the volume, the position) from where it is – a gate or a garage door that only opens and shuts doesn't, the corner says it in % and an overlay fills as far as it goes; let go, it is sent, the overlay lights up and fades. Up and down the page still scrolls; `drag_level: false` turns it off (a tile only to switch). A media player's corner otherwise says what it does (Playing, Paused).

Appliances – a coffee machine, dishwasher, washer, dryer, vacuum, mower, computer, air purifier or speaker, from Home Connect, La Marzocco or any integration – are an [Appliance](appliance.md) with `view: tile`: the same tile, told what the machine is doing, with a side panel of its own. In Glass Studio pick the tile's *Appliance* and it becomes one, its look kept.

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
| `status` | string | on the bar: the word – All good / Problem / Offline – and its dot in the round button's place, read from this entity (a server's or a computer's health: binary_sensor problem / connectivity, or a sensor saying ok…) |
| `status_icon` | string | the status disc's icon (default a server) |
| `stats` | (string \| { entity: string; name?: string; icon?: string })[] | the large tile without a picture: readings in its place, big (a fridge's and its freezer's temperature) |
| `icon` | string | Icon |
| `image` | string | a picture of the device (a transparent PNG) – makes the tile large |
| `image_scale` | number | a cut-out picture larger (or smaller) than it fits: 1.25 = a quarter larger (it may reach under the name and the bar) |
| `size` | "auto" \| "large" \| "small" | large: the picture and a level bar; small (compact): an icon, the name and its one value; auto: by the picture |
| `color` | string | the tile's colour when on (default: by the device – amber lights, green speakers…) |
| `ink` | "auto" \| "light" \| "dark" | text and icons on its colour (on) and over a whole photo: auto (default – white or dark, whichever stands out), light, dark |
| `value` | string | an entity whose state the bar shows instead of the device's level |
| `value_scale` | "air" | air: the bar shows the value's air on its scale (CO₂, VOC, PM, AQI) – green to red under the glass, bright as far as the air is, faint after – a purifier's room |
| `show_bar` | boolean | false: no level bar on the large tile |
| `show_toggle` | boolean | false: no switch in the corner |
| `button` | { icon?: string; tap_action?: action; play_pause?: boolean } \| false \| "auto" \| RoundJob | the bar's round button: sidebar, power, play_pause, run (a cycle's pause / resume), clean (a robot), open_close / slats (a blind), dialog, action (button_icon + button_action), none; left out (auto): what fits the device |
| `button_icon` | string | button: action – its icon and what it does |
| `button_action` | action | Button action |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |
| `double_tap_action` | action | Double tap |
| `image_mode` | "cutout" \| "cover" | the picture: cutout – a transparent PNG of the device on the tile's colour (default); cover – a photo over the whole tile |
| `image_position` | string | image_mode: cover – the part of the photo kept where the tile cuts it (CSS background-position, default center: "30% 40%", "left") |
| `bar_style` | "full" \| "split" | the bar whole, or split: its text in one glass capsule, its round button in another (as a room card's) |
| `effect` | "auto" \| "none" \| "waves" \| "air" \| "steam" \| "dust" \| "edge" \| "window" | the animation over the picture while it runs: auto (default – sound waves on a speaker, air on a fan, dust streaks under a vacuum while it cleans), none, waves, air, steam (round a coffee maker), dust, edge (a light running along the device's outline – a computer at work; a cut-out picture only), window (a blind without a picture: drawn in its window, down as far as it is) |
| `show_effects` | boolean | old: false = effect: none |
| `effect_position` | string | where on a whole photo (cover) the device stands, for its waves / air: "78% 55%" (default the middle) |
| `progress` | string | a run's progress in % (any device whose run is followed): a ring in the picture's place and the bar filling |
| `progress_style` | "both" \| "ring" \| "bar" | how the progress shows: the bar only (default – the picture stays), the ring only (in the picture's place), both |
| `primary` | "auto" \| "progress" \| "remaining" \| "state" \| "entity" | the main reading – a small tile's corner, a large one's bar: auto (by the device), progress (%), remaining (time left), state, or entity (`primary_entity`: any reading – its power, its battery); at rest a run's falls back to the state |
| `primary_entity` | string |  |
| `progress_overlay` | boolean | while it runs: a light gradient over the whole tile as well, filled as far as it got (the same % as the bar / ring) |
| `remaining` | string | its time left: minutes, or the time it ends |
| `program` | string | under the ring's % (e.g. Eco 50°); default: the state |
| `pause_action` | action | the round button while a cycle runs; default: pause_entity toggled, else the device's dialog |
| `pause_entity` | string | on while the cycle is paused (a binary sensor, an input_boolean – the button toggles one it can); a device whose state is "paused" needs none |
| `battery` | string | a vacuum's battery when not an attribute of it |
| `scenes` | (string \| { entity: string; name?: string; icon?: string; image?: string })[] | a light's scenes in its panel: entities, or { entity, name, icon / image } |
| `tap_opens` | "toggle" \| "panel" | a large tile with a sidebar: a tap switches it (default) or opens the sidebar too – a small tile with one opens it on a tap |
| `drag_level` | boolean | a small lamp's / media player's tile: a drag across it sets the brightness / volume (default true) |
| `panel` | BaseCardConfig | a card of its own the round button opens in the side panel (a speaker's alarms: { type: custom:glass-alarms }) |
| `panel_title` | string | the side panel's title (default: the tile's name) |
| `panel_icon` | string | an icon by the sidebar's title |
| `bar_buttons` | RoomEntityConfig[] | buttons on the bar, before its round button – each an entity as a room card's (icon, colour when on, its states, badge, actions); a narrow tile shows as many as fit |
| `pills` | unknown[] | what its sidebar shows (glass-device-panel's lists) – set any and the round button opens it; a small tile on a tap |
| `charts` | unknown[] |  |
| `meters` | unknown[] |  |
| `switches` | unknown[] |  |
| `buttons` | unknown[] | Buttons (name, icon, tap_action) |
| `selects` | unknown[] |  |
| `numbers` | unknown[] |  |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" | active (default): the picture greyscale while the device is off, in colour while on; always: in colour |
| `tile_color` | "active" \| "always" | active: the tile in its colour while the device is on, the card's surface while off; always: in its colour off too, the device resting (default on a large tile with its cut-out picture) |
| `overlay_color` | string | the gradient's colour (default white on the lit tile, the tile's colour on an unlit one) |
| `bar_glass` | material | the bar's (and its round button's) material (core/materials); default: liquid glass (WebGL) |
| `bar_color` | string | tints a CSS material of the bar |
| `toggle_glass` | material | the switch's material; default: liquid glass (WebGL) |
| `toggle_color` | string | Colour of the toggle (a tint of its material). |
| `button_glass` | material | the bar's round button(s) (core/materials); default: in the bar as it is – on its own (split) the bar's material |
| `button_color` | string | Colour of the button (a tint of its material). |
| `ring_glass` | material | the ring's disc; default over a whole photo the bar's material, else none |
| `ring_color` | string | Colour of the ring (a tint of its material). |
| `ring_arc_color` | string | the ring's arc; default the dashboard's accent (with its light gradient) |
| `icon_glass` | material | the small tile's icon disc; default: a faint round fill |
| `icon_color` | string | Icon color |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

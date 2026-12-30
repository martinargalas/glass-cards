# Tile

`custom:glass-tile`

One device on a tile of its own. A tap switches it, a drag sets its level, and its sidebar holds the rest. Switched on, the tile takes the device's colour.

![An air purifier on a large tile](../images/cards/tile.webp)

## Uses

- **Lights and plugs** – on and off, brightness by a drag.
- **Speakers and TVs** – play and pause, the volume on the bar.
- **Fans and purifiers** – the speed on the bar.
- **Machines on a smart plug** – an oven or a kettle, with its progress and time left.
- **Sensors** – one or two readings, big.

A machine with a job and several sensors – a washer, a robot vacuum – is better as an [Appliance](appliance.md): it looks the same, and it knows what the machine is doing.

## Quick start

Give it an entity:

```yaml
type: custom:glass-tile
entity: light.floor_lamp
```

That is a small tile. Add `size: large` for the large one, `image:` for a picture of the device.

## Layouts

`size` picks the layout: a small tile without a picture, a large one with it.

### Small

An icon, the name and one value in the corner – the lamp's 67 %. Off, it takes the card's material – by default the dashboard's tiles (light grey by day, graphite at night).

| On | Off |
| --- | --- |
| ![A small tile, on](../images/tile/small.webp) | ![A small tile, off](../images/tile/small-off.webp) |

### Large

A picture of the device, its switch, and a bar of liquid glass with its level. Without a picture, the device's icon takes its place. Off, a tile with a picture keeps its colour and the device rests, paler; `tile_color: active` turns it to the card's material instead.

| On | Off |
| --- | --- |
| ![A large tile, on](../images/tile/large.webp) | ![A large tile, off](../images/tile/large-off.webp) |

```yaml
type: custom:glass-tile
entity: media_player.living_room_speaker
size: large
image: /local/devices/speaker.png   # a transparent PNG of the device alone
```

The card doesn't cut out or trim the picture – it needs a transparent PNG cropped tight to the device. How to make one, with free tools or an AI prompt: [A picture of your device](../device-pictures.md).

### Photo

`image_mode: cover` lays a photo over the whole tile. The switch and the bar become liquid glass over it, and the photo turns grey while the device is off.

![A tile with a whole photo](../images/tile/photo.webp)

```yaml
type: custom:glass-tile
entity: media_player.bedroom_tv
size: large
image: /local/bedroom-tv.jpg
image_mode: cover
```

## Features

### Colour and material

On, the tile takes its device's colour – amber for a light, green for a speaker – or the dashboard's accent. `color:` gives it your own. Off, it wears its material: `glass:` picks it (`home`, `solid`, `frosted`, `liquid`…), the same as for any card – see [Materials](../appearance.md#materials).

![A lamp in its own colour](../images/tile/color.webp)

```yaml
type: custom:glass-tile
entity: light.floor_lamp
color: "#e0a040"
```

### When it is lit

A tile is lit while its device is on. `active` takes any [condition](../actions-and-conditions.md#conditions) instead. A scene or a button has no on or off, a tap only runs it – `last_of` lights the one that was run last:

```yaml
type: custom:glass-tile
entity: scene.living_room_relax
name: Relax
size: small
active:
  last_of: [scene.living_room_relax, scene.living_room_read, scene.living_room_movie]
```

### Level

The bar of a large tile is the device's level – drag along it. It sets a light's brightness, a speaker's volume, a fan's speed or a blind's position. On a small tile the same drag goes across the whole tile; `drag_level: false` turns it off.

![Dragging a small tile](../images/tile/drag.webp)

`value:` shows another entity on the bar (a purifier's airflow), and `presets:` puts saved places on it (a desk's sitting and standing height).

### Progress

For a machine that runs a job: `progress` (a % sensor) fills the bar, `remaining` adds the time left and `program` names it. A small tile shows the time left in its corner and fills itself as far as the run got (`progress_overlay`, on a large tile too if you like).

| Large | Small |
| --- | --- |
| ![A large tile with progress](../images/tile/progress.webp) | ![A small tile with progress](../images/tile/progress-small.webp) |

```yaml
type: custom:glass-tile
entity: switch.oven
size: large
progress: sensor.oven_progress
remaining: sensor.oven_remaining
program: Hot air 180°
```

### Readings

A sensor has nothing to switch: `stats` shows its readings big, in the picture's place.

![A tile with two readings](../images/tile/stats.webp)

```yaml
type: custom:glass-tile
entity: sensor.heat_pump_supply_temperature
name: Heating water
size: large
stats:
  - { entity: sensor.heat_pump_supply_temperature, name: Supply, icon: mdi:arrow-right }
  - { entity: sensor.heat_pump_return_temperature, name: Return, icon: mdi:arrow-left }
```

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
| `active` | condition | when the tile is lit (default: by its entity's state) – any condition: a scene that is the last one run, a script by a helper |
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
| `progress_overlay` | boolean | while it runs: a light gradient over the whole tile as well, filled as far as it got (the same % as the bar / ring); default on for a small tile (it has no bar), off for a large one |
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

## Look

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

## Sidebar

Everything more – switches, readings, charts, buttons – goes in the tile's sidebar. A large tile opens it with the round button at the bar's end, a small one with a tap. A light's sidebar has its brightness, colour and scenes without any setup. See [Sidebar](../sidebar.md).

```yaml
type: custom:glass-tile
entity: switch.christmas_tree
pills: [sensor.christmas_tree_power]
charts: [{ entity: sensor.christmas_tree_power, hours: 12 }]
switches: [switch.christmas_tree]
```

## Tips

- An alarm shows its state (*Disarmed*, *Armed away*) and has no switch: a tap opens its details. To arm it, use [Security](security.md).
- A robot vacuum's switch starts it and sends it home.
- In **Dashboard Studio** the tile's settings come in sections: **Device**, **Layout**, **Buttons**, **Photo**, **Level**, **Progress**, **Status line**, **Sidebar**, **Colours and motion** and **Actions**.
- A picture with a box round it, or a device that looks small: see [A picture of your device](../device-pictures.md).
- `button:` changes the round button at the bar's end – its icon and what a tap does – or hides it (`false`).
- To turn a tile into an [Appliance](appliance.md), pick **Appliance** in its **Device** section – its look stays.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

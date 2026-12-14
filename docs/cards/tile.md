# Tile

`custom:glass-tile`

One device on a tile of its own: a lamp, a speaker, a blind, a purifier, a switch. A tap switches it,
a drag sets its level, its sidebar holds the rest. Switched on, the tile takes the device's colour.

![A large tile](../images/tile/large.webp)

**Good for:** a room's page – the devices beside the bigger cards.

## Tile or Appliance?

Both look the same on the dashboard. The difference is what they know:

| | **Tile** | **[Appliance](appliance.md)** |
| --- | --- | --- |
| What it is | any one entity | a machine that runs a job – a washer, a vacuum, a coffee machine |
| What it shows | the entity's state and level | what the machine is doing, its progress, time left, what wants a hand |
| Sidebar | the rows you add | laid out for you by a template for its kind |
| Use it for | lights, speakers, blinds, fans, switches, sensors | appliances with several sensors |

Start with a Tile. When the device is a machine with a job and a handful of sensors, make it an
Appliance – in Dashboard Studio pick **Appliance** in the tile's **Device** section; its look stays.

## Layouts

### Large

A picture of the device, its switch and a bar of liquid glass with its level. Without a picture the
device's icon takes its place.

```yaml
type: custom:glass-tile
entity: media_player.bedroom_display
name: Tablet
size: large
image: /local/devices/nest-hub.png   # a transparent PNG of the device alone
```

### Small

An icon in a glass circle, the name under it and one value in the corner – the lamp's 67 %, the
fridge's 4° · −18°.

| On | Off |
| --- | --- |
| ![](../images/tile/small.webp) | ![](../images/tile/small-off.webp) |

```yaml
type: custom:glass-tile
entity: light.floor_lamp
icon: mdi:floor-lamp-outline
```

### Photo

`image_mode: cover` puts any photo over the whole tile; the switch and the bar become liquid glass
over it. The photo turns grey while the device is off.

![A tile with a whole photo](../images/tile/photo.webp)

```yaml
type: custom:glass-tile
entity: media_player.bedroom_tv
size: large
image: /local/bedroom-tv.jpg
image_mode: cover
image_position: 30% 55%
```

### Blind

A blind's large tile shows its icon and a bar with the position. `effect: window` draws the blind in
its window instead, down as far as it is.

| Icon and bar | `effect: window` |
| --- | --- |
| ![](../images/tile/cover.webp) | ![](../images/tile/window.webp) |

## Level

The bar of a large tile is the device's level – drag along it:

| Device | The bar sets |
| --- | --- |
| Light | brightness |
| Speaker | volume |
| Fan, purifier | speed |
| Blind | position |
| anything else | – (it shows the state, or `value`) |

A **small** lamp's, speaker's or blind's tile takes the same drag across the whole tile: the overlay
fills as far as you go, lights up when you let go and fades. Up and down the page still scrolls.
`drag_level: false` turns it off.

![Dragging a small tile](../images/tile/drag.webp)

- `value: sensor.purifier_airflow` shows another entity on the bar (150 m³/h).
- `presets` puts saved places on the bar – a desk's sitting and standing height.
- The round button at the bar's end opens the sidebar, plays / pauses a speaker or opens / closes a
  blind – whatever fits the device (`button` picks another).

## Progress

For a device that runs a job – an oven, a dishwasher on a smart plug: `progress` (a % sensor) fills
the bar, `remaining` adds the time left, `program` names it. `progress_style: ring` shows a ring in
the picture's place, `progress_overlay: true` fills the whole tile.

![A tile with progress](../images/tile/progress.webp)

```yaml
type: custom:glass-tile
entity: switch.oven
name: Oven
size: large
progress: sensor.oven_progress
remaining: sensor.oven_remaining
program: Hot air 180°
```

## Readings

A sensor has nothing to switch: `stats` shows its readings big in the picture's place – a fridge
and its freezer.

![A tile with readings](../images/tile/stats.webp)

```yaml
type: custom:glass-tile
entity: binary_sensor.fridge_door
name: Fridge
stats:
  - sensor.fridge_temperature
  - sensor.freezer_temperature
```

## Sidebar

Anything more – switches, readings, graphs, buttons – goes in the tile's sidebar. Add rows and it is
there: a large tile opens it with the round button, a small one with a tap. A light's sidebar has
its brightness, colour and scenes by itself. See [Sidebar](../sidebar.md).

```yaml
type: custom:glass-tile
entity: switch.christmas_tree
pills: [sensor.christmas_tree_power]
charts: [{ entity: sensor.christmas_tree_power, hours: 12 }]
switches: [switch.christmas_tree]
```

## In Dashboard Studio

The tile's settings come in sections: **Device**, **Layout**, **Buttons**, **Photo**, **Level**
(the bar, its value, saved places and dragging), **Progress** (progress, time left, program, how it
shows), **Status line**, **Sidebar**, **Colours and motion** and **Actions**.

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

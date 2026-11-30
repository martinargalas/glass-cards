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
- **Whole** (`image_mode: cover`): any photo over the whole tile. The switch, the bar and its round button become liquid glass over it, as on a room card – one bar, or split in two with `bar_style: split`.

Either picture turns grey (and a touch dimmer) while the device is off, as a room card's photo with nothing on; `image_color: always` keeps it in colour.

Without a picture the tile shows the device's icon on its colour: its own `color`, else the dashboard's `accent`, else one by the device.

## A light's panel

A light's round button (Settings) opens its panel from the right edge – on a phone a sheet from the bottom. It holds the light's whole settings at once: the bulb (a tap switches it) glowing in the light's colour, the brightness, the colour temperature with warm / neutral / daylight, the colour (a hue strip and a few colours), the tile's `scenes` as cards with their names, and the light's effects – each only where the light can do it. A tap on the tile switches the light; `tap_opens: panel` makes it open the panel too.

```yaml
type: custom:glass-tile
entity: light.living_room
size: large
scenes:
  - { entity: scene.living_room_relax, name: Relax, icon: mdi:sofa }
  - scene.living_room_read
```

## By the device

| Device | The bar | Its round button | Over the picture |
| --- | --- | --- | --- |
| Media player | the volume (drag) | power | sound waves while it plays |
| Speaker that can't be switched off (a Sonos) | the volume (drag) | play / pause – the switch too; on while it plays | sound waves while it plays |
| Fan, air purifier | the speed (drag) | power | air flowing while it runs |
| Vacuum | the battery and what it does | start / back to its dock | |
| Climate, water heater (a fridge, an oven) | − / + the temperature | | |
| With `progress` (a dishwasher, a washer) | the time left (`remaining`) | pause (`pause_action`) | a ring with the cycle's % |

```yaml
type: custom:glass-tile
entity: switch.dishwasher
name: Dishwasher
progress: sensor.dishwasher_progress
remaining: sensor.dishwasher_remaining
program: Eco 50°
pause_action: { action: perform-action, perform_action: script.dishwasher_pause }
```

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
| `icon` | string | Icon |
| `image` | string | a picture of the device (a transparent PNG) – makes the tile large |
| `size` | "auto" \| "large" \| "small" | large: the picture and a level bar; small: an icon and the name; auto: by the picture |
| `color` | string | the tile's colour when on (default: by the device – amber lights, green speakers…) |
| `value` | string | an entity whose state the bar shows instead of the device's level |
| `show_bar` | boolean | false: no level bar on the large tile |
| `show_toggle` | boolean | false: no switch in the corner |
| `button` | { icon?: string; tap_action?: action } \| false | the bar's round button; default: the device's dialog |
| `tap_action` | action | Tap |
| `hold_action` | action | Hold |
| `double_tap_action` | action | Double tap |
| `image_mode` | "cutout" \| "cover" | the picture: cutout – a transparent PNG of the device on the tile's colour (default); cover – a photo over the whole tile |
| `bar_style` | "full" \| "split" | the bar whole, or split: its text in one glass capsule, its round button in another (as a room card's) |
| `show_effects` | boolean | false: no sound waves / air flow over the picture while it runs |
| `effect_position` | string | where on a whole photo (cover) the device stands, for its waves / air: "78% 55%" (default the middle) |
| `progress` | string | a cycle's progress in % (a dishwasher, a washing machine): a ring instead of the picture |
| `remaining` | string | its time left: minutes, or the time it ends |
| `program` | string | under the ring's % (e.g. Eco 50°); default: the state |
| `pause_action` | action | the round button while a cycle runs; default: the device's dialog |
| `battery` | string | a vacuum's battery when not an attribute of it |
| `scenes` | (string \| { entity: string; name?: string; icon?: string; image?: string })[] | a light's scenes in its panel: entities, or { entity, name, icon / image } |
| `tap_opens` | "toggle" \| "panel" | a light: a tap switches it (default), or opens its panel from the right too – its round button (Settings) always opens the panel |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `image_color` | "active" \| "always" | active (default): the picture greyscale while the device is off, in colour while on; always: in colour |
| `bar_glass` | material | the bar's (and its round button's) material (core/materials); default: liquid glass (WebGL) |
| `bar_color` | string | tints a CSS material of the bar |
| `toggle_glass` | material | the switch's material; default: liquid glass (WebGL) |
| `toggle_color` | string | Colour of the toggle (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

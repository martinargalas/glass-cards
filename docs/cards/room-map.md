# Room map

`custom:glass-room-map`

A robot's map: the rooms of a robot vacuum or the zones of a robotic lawn mower. Pick them on the map or in the list and clean or mow just those – with the robot's own options (suction power, passes) as drop-downs.

![The vacuum's sidebar: its map, options and rooms](../images/cards/room-map.webp)

## Uses

- **A robot vacuum's rooms** – clean just the kitchen.
- **A mower's zones** – mow the meadow only.
- **In the robot's sidebar** – under its [appliance](appliance.md) card (`sidebar_cards`), as in the pictures.

## Quick start

```yaml
type: custom:glass-room-map
entity: vacuum.robot_vacuum
map: image.robot_vacuum_rooms_map
room_names:
  Living Room: Living room
options:
  - entity: select.robot_vacuum_suction
    name: Suction
    icon: mdi:fan
```

## Layouts

### Rooms

A vacuum's map – rooms as shapes from its `image.*_rooms_map`; a tap picks a room (on the map or its pill), numbered in the order they'll be cleaned – the picture at the top.

### Zones

A mower's map – its zones from Mammotion, the mower on it (`tracker`), the cutting settings as sliders over it.

![A mower's zones](../images/room-map/mower.webp)

```yaml
type: custom:glass-room-map
entity: lawn_mower.mower
tracker: device_tracker.mower
satellite: false                 # the drawn map; true – satellite under it
settings:
  angle: number.mower_cutting_path_angle
  height: number.mower_blade_height
  speed: number.mower_working_speed
```

## Features

### Robots it knows

**Roomba+** – rooms from its `image.*_rooms_map`, cleaned with `roomba_plus.clean_room` (or your own `service`). **Mammotion** mowers – zones from `mammotion.get_geojson`, mowed with `mammotion.start_mow`. For mowers `tiles: cuzk` gives a sharp orthophoto under Czech gardens; elsewhere the default satellite map is used.

### Options

`options:` – the robot's `select` entities (suction, passes, water) as rows of pills; `option_names` renames their choices.

### In the robot's sidebar

```yaml
type: custom:glass-appliance
entity: vacuum.robot_vacuum
sidebar_cards:
  - type: custom:glass-room-map
    entity: vacuum.robot_vacuum
    map: image.robot_vacuum_rooms_map
```

### Colour and material

`rooms_glass` / `picked_glass` – the room pills and the picked ones; `button_glass` – the start button; `options_glass`, `settings_glass` – the options' and settings' panels; `accent_color` – the picked rooms' colour.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` **required** | string | Entity |
| `map` | string | Map image |
| `tracker` | string | Mower on the map (device tracker) |
| `room_names` | map of string | Room names |
| `service` | string | Clean-rooms service |
| `satellite` | boolean | Aerial picture under the zones |
| `picture` | boolean | vacuum: show the robot's own (dark) map picture instead of drawing the rooms |
| `tiles` | string | the aerial picture: `esri` (world), `cuzk` (Czech orthophoto, sharper) or a `{z}/{y}/{x}` URL |
| `max_zoom` | number | Sharpest satellite zoom |
| `settings` | { angle?: string; height?: string; speed?: string; spacing?: string } | Before mowing (angle, height, speed, spacing entities) |
| `current` | string | where it works now – default `sensor.<name>_work_area` (mower) / `sensor.<name>_mission_progress` (its `current_room`) |
| `charging` | string | mower: charging (default `binary_sensor.<name>_charging`) – during a job, the button then resumes it |
| `live` | { height?: string; speed?: string } | during a job, the values it mows with (default `sensor.<name>_blade_height` / `_mowing_speed`) |
| `options` | { entity: string; name?: string; icon?: string; option_names?: map of string }[] | Choices under the map (select entities) |
| `title` | string | Title |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `accent_color` | string | Colour of the accent (a tint of its material). |
| `settings_glass` | material | Material of the settings – see [Materials](../appearance.md#materials). |
| `settings_color` | string | Colour of the settings (a tint of its material). |
| `settings_fill_color` | string | Colour of the settings fill (a tint of its material). |
| `options_glass` | material | Material of the options – see [Materials](../appearance.md#materials). |
| `options_color` | string | Colour of the options (a tint of its material). |
| `rooms_glass` | material | Material of the rooms – see [Materials](../appearance.md#materials). |
| `rooms_color` | string | Colour of the rooms (a tint of its material). |
| `picked_glass` | material | Material of the picked one – see [Materials](../appearance.md#materials). |
| `picked_color` | string | Colour of the picked one (a tint of its material). |
| `button_glass` | material | Material of the button – see [Materials](../appearance.md#materials). |
| `button_color` | string | Colour of the button (a tint of its material). |
<!-- /options -->

## Tips

- `room_names` – your names for the robot's rooms (`Living Room: Living room`); rooms left out keep the robot's.
- `max_zoom` – how close the mower's satellite map may zoom.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

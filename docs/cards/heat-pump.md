# Heat pump

`custom:glass-heat-pump`

A heat pump drawn like Home Assistant's energy card: glowing nodes and beams of light along the pipes – outside air → the pump → the heating and / or the hot water tank. Under it the heating mode, the hot water's set point and its settings: the water heating, the heating curve and the service counters.

![The heat pump in its appliance's sidebar](../images/cards/heat-pump.webp)

## Uses

- **In a heat pump's sidebar** – the [appliance](appliance.md) tile's button opens it, as in the picture.
- **A climate or energy page** – the pump at a glance.

## Quick start

```yaml
type: custom:glass-heat-pump
entities:
  climate: climate.heat_pump
  water_heater: water_heater.hot_water
  compressor: binary_sensor.heat_pump_compressor
  outside: sensor.outdoor_temperature
  supply: sensor.heat_pump_supply_temperature
  return: sensor.heat_pump_return_temperature
  dhw: sensor.hot_water_temperature
  curve_shift: number.heating_curve_shift
  curve_slope: number.heating_curve_slope
```

**Viessmann ViCare:** `device: <the pump's device id>` finds all of its entities by name – no list needed.

Whatever has no entity is left out and the rest closes up. Where the heat goes: `heating_active` / `dhw_active` when given (binary sensors), otherwise the climate's `heating` state decides. `rod:` (the electric heating rod) turns the pump red while it runs.

## Features

### The flow

Each node glows while it works: the outside air, the compressor, the heating, the hot water tank. A beam runs along the pipe to where the heat goes – the heating, the tank or both. The electric heating rod (`rod:`) turns the pump red while it runs.

### Modes and hot water

The heating mode as one row of pills (off, Comfort, Home, Sleep… – the climate's presets), the hot water's set point with − / +.

### Settings

The water heating mode, the heating curve's shift and slope, and the service counters – compressor starts and hours, the rod's, pressure and flow. Folded under **Settings** on a card (`settings_open: true` opens it), shown whole in a sidebar.

### In the appliance's sidebar

```yaml
type: custom:glass-appliance
entity: climate.heat_pump
kind: heat_pump
button: sidebar            # its sidebar: this card, its graphs under it
```

### Colour and material

`outside_color`, `heating_color`, `dhw_color`, `rod_color`, `idle_color` – the nodes' and beams' colours; `modes_glass` / `active_glass` – the mode pills and the picked one; `buttons_glass` – the − / + buttons.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `device` | string | Device |
| `entities` | Partial<Record<Role, string>> | Entities |
| `name` | string | Name |
| `show_dhw_setpoint` | boolean | The hot water set point (− / +) under the scheme; false hides it. |
| `show_animation` | boolean | Animation |
| `show_modes` | boolean | Heating mode |
| `show_settings` | boolean | Settings drawer |
| `settings_open` | boolean | the settings drawer open to start |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `modes_glass` | material | Material of the picked mode – see [Materials](../appearance.md#materials). |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
| `active_glass` | material | Material of the active one – see [Materials](../appearance.md#materials). |
| `active_color` | string | Color when on |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `outside_color` | string | Colour of the outside (a tint of its material). |
| `heating_color` | string | Colour of the heating (a tint of its material). |
| `dhw_color` | string | Colour of the dhw (a tint of its material). |
| `rod_color` | string | Colour of the rod (a tint of its material). |
| `idle_color` | string | Colour of the idle (a tint of its material). |
<!-- /options -->

## Sidebar

The card can open a sidebar of your own – rows of entities (switches, buttons, values, choices,
graphs, gauges) and any card at all (glass, Home Assistant, HACS). Set it in the editor's
**Sidebar** section, and fill it in Dashboard Studio (**Edit the sidebar**) as you edit the
dashboard: click a row to change it, drag to reorder, “+” adds a row or a card.

```yaml
sidebar_opens: hold          # tap | double_tap | hold – none: no sidebar, the card as before
sidebar_title: Living room   # its title (default: the card's name)
sidebar:
  switches: [light.floor_lamp]
  pills: [sensor.living_room_temperature]
  cards:
    - type: custom:glass-air-quality
      entity: sensor.living_room_air_quality
```

Everything else – its layout, the side it comes from, its size and header, its look, a footer, closing by
itself, opening it from another card or a `#link` – is on the [Sidebar](../sidebar.md) page; all of it
goes in `sidebar:`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

## Tips

- `show_modes: false`, `show_settings: false`, `show_dhw_setpoint: false` – a calmer card.
- `show_animation: false` – no beams or breathing.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

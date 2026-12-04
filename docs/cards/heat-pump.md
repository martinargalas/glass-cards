# Heat pump

`custom:glass-heat-pump`

A heat pump drawn like Home Assistant's energy card: glowing nodes and beams of light along the pipes – outside air → the pump → the heating and / or the hot water tank. Under it the heating mode, the hot water's set point and a settings drawer with the heating curve and the service counters.

![Heat pump](../images/cards/heat-pump.webp)

**Good for:** a climate or energy page.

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

## Tips

- `show_modes: false`, `show_settings: false`, `show_dhw_setpoint: false` – a calmer card.
- `show_animation: false` – no beams or breathing.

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

The sidebar is a panel of one column – its parts one under another. In `sidebar`, `order` sets them
top to bottom (`top` – what the card shows by itself, `switches`, `buttons`, `pills`, `selects`,
`counters`, `charts`, `meters`, `cards`; the rest follow in that order), `gap` the px between them,
`padding`, `align` (stretch | start | center | end), `justify`, and `icon` an icon by its title.

`side: left` brings it in from the left edge (default right – e.g. with the dock on the right). Its look
is set as a panel's levels: `glass` / `glass_tint` the window itself, `tile_glass` / `tile_tint` the cards
in it and the boxes of its groups and graphs, `control_glass` / `control_tint` its buttons, chips, values,
switches and − / + (and the controls of its cards). Glass: liquid | dark-liquid | frosted | light | flat |
solid | home | none; a tint is `{ color: [r, g, b], strength: 0–100 }`.

The gesture counts anywhere on the card and takes it over from the card's own action (a tap on a slider then opens the sidebar – dragging still slides). With `double_tap` the first tap still does what it did.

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

#### Look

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

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

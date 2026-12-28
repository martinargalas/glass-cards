# Gas boiler

`custom:glass-gas-boiler`

A gas boiler drawn like the [heat pump](heat-pump.md): glowing nodes and beams of light along the pipes – gas → the boiler → the circulation pump → the house. Under it the heating modes.

![A gas boiler with hot water and the outside temperature](../images/cards/gas-boiler.webp)

## Uses

- **In a sidebar or a pop-up** – the boiler with its gas meter under it.
- **A climate or energy page** – the boiler at a glance.
- **Any boiler** – heating only, a combi or one with a hot water tank, with or without weather compensation.

## Quick start

```yaml
type: custom:glass-gas-boiler
entities:
  boiler: switch.boiler
  gas: sensor.gas_today
  indoor: sensor.indoor_temperature
```

That is the simplest scheme: gas → boiler → house. Every entity is optional: what has no entity is left out and the rest closes up.

## Entities

| Entity | What it shows |
| --- | --- |
| `boiler` | On while the boiler burns: the gas and the boiler glow |
| `gas` | The number in the gas node, in the sensor's own unit |
| `indoor` | The temperature in the house node |
| `pump` | The circulation pump: it spins while it runs |
| `demand` | The house asks for heat: a ring around it until the heat flows |
| `dhw` | The hot water's temperature, in a node of its own |
| `dhw_active` | On while the boiler heats the water |
| `outside` | The outside temperature, over the boiler |
| `mode` | The heating modes: an `input_select`, a `select` or a `climate` |
| `blocked`, `manual_hold` | A badge on the boiler while on |

## Features

### The flow

Heat reaches the house while the `pump` runs. Without a pump entity it does while the boiler burns – and, with `demand` set, while the house asks for heat.

### Hot water

With `dhw` or `dhw_active` the hot water joins the end of the row, on a pipe of its own. While the boiler heats the water, the beam runs there and the house is idle.

```yaml
entities:
  dhw: sensor.hot_water_temperature
  dhw_active: binary_sensor.hot_water_heating
```

### Weather compensation

A boiler that sets its heat by the weather: `outside` shows the outside temperature over it, joined by a dotted line.

### Modes

`mode` takes the entity you switch the heating with. The options of an `input_select` or a `select` become the buttons; a `climate` gives its presets and an off button. Up to four modes are buttons, more are a drop-down; `modes_style: buttons` or `dropdown` picks one for good.

```yaml
entities:
  mode: input_select.heating_mode
modes_style: dropdown
```

### A gas meter under it

Gas used, its cost and the boiler's runtime are a [status bar](status-bar.md) with `layout: figures`, in the same panel, pop-up or sidebar:

```yaml
type: custom:glass-panel
title: Gas meter
icon: mdi:meter-gas
padding: 18
cards:
  - type: custom:glass-status-bar
    layout: figures
    columns: 2
    items:
      - name: Today
        entity: sensor.gas_today
        precision: 1
        secondary: { entity: sensor.gas_cost_today, precision: 2 }
      - name: Month
        entity: sensor.gas_month
        precision: 1
        secondary: { entity: sensor.gas_cost_month, precision: 2 }
      - name: Runtime today
        entity: sensor.boiler_runtime_today
        precision: 1
      - name: Runtime this month
        entity: sensor.boiler_runtime_month
        precision: 1
```

### Colour and material

`gas_color`, `heating_color`, `dhw_color`, `idle_color` – the nodes' and beams' colours; `modes_glass` / `active_glass` – the modes' track and the picked one.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `entities` | Partial<Record<Role, string>> | Entities |
| `show_animation` | boolean | Animation |
| `show_modes` | boolean | Show the modes |
| `modes_style` | "buttons" \| "dropdown" | the modes as buttons or a drop-down – unset: buttons, a drop-down from five modes on |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `modes_glass` | material | Material of the picked mode – see [Materials](../appearance.md#materials). |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
| `active_glass` | material | Material of the active one – see [Materials](../appearance.md#materials). |
| `active_color` | string | Color when on |
| `gas_color` | string | Colour of the gas (a tint of its material). |
| `heating_color` | string | Colour of the heating (a tint of its material). |
| `dhw_color` | string | Colour of the dhw (a tint of its material). |
| `idle_color` | string | Colour of the idle (a tint of its material). |
<!-- /options -->

## Tips

- `show_modes: false` – the scheme alone.
- `show_animation: false` – no beams or breathing.
- A relay as `boiler` shows when the relay is on, which need not be when the burner burns.

---

[All cards](../README.md#the-cards) · [Heat pump](heat-pump.md) · [Status bar](status-bar.md)

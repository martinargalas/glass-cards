# Gas boiler

`custom:glass-gas-boiler`

A configurable gas-boiler card: an animated schematic for the boiler, heating demand and gas supply, with a compact gas counter split into **Today** and **Month**. Each period can show four values: gas volume, energy, cost and runtime.

The card does not assume a particular boiler brand or integration. It reads only the entities you assign. Missing entities are omitted; it does not invent pump, flow, pressure or combustion data, and it does not call Home Assistant services.

## Quick start

```yaml
type: custom:glass-gas-boiler
name: Gas boiler
entities:
  boiler_switch: switch.boiler
  demand: binary_sensor.heating_demand
  outside: sensor.outdoor_temperature
  indoor: sensor.indoor_temperature
  gas_m3_day: sensor.gas_today_m3
  gas_kwh_day: sensor.gas_today_kwh
  gas_cost_day: sensor.gas_cost_today
  runtime_today: sensor.boiler_runtime_today
  gas_m3_month: sensor.gas_month_m3
  gas_kwh_month: sensor.gas_month_kwh
  gas_cost_month: sensor.gas_cost_month
  runtime_month: sensor.boiler_runtime_month
```

Replace the example entity IDs with your own. All entity roles are optional.

## Runtime is a supplied measurement

`runtime_today` and `runtime_month` display the values reported by the configured sensors. The card does not calculate runtime itself or infer that the burner is combusting. If a sensor measures the time a relay is on, the displayed value represents relay-on time.

## Entities

| Role | Purpose |
| --- | --- |
| `boiler_switch` | Boiler relay or state |
| `demand` | Heating demand |
| `blocked`, `manual_hold` | Optional block/hold indicators |
| `pump` | Optional real pump state |
| `outside`, `indoor` | Outdoor and indoor temperatures |
| `gas_m3_day`, `gas_kwh_day`, `gas_cost_day` | Today's gas volume, energy and cost |
| `runtime_today` | Today's runtime supplied by a sensor |
| `gas_m3_month`, `gas_kwh_month`, `gas_cost_month` | Month-to-date gas volume, energy and cost |
| `runtime_month` | Month-to-date runtime supplied by a sensor |

## Options

| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Optional card title |
| `entities` | object | Entity IDs for the roles above |
| `show_animation` | boolean | Show or hide the animated schematic |
| `show_modes` | boolean | Show the visual-only mode placeholders |
| `show_gas` | boolean | Show or hide the gas counter |
| `outside_color`, `heating_color`, `gas_color`, `idle_color` | string | Colours of the schematic |

The mode pills are visual placeholders only; they do not change the boiler or call services.

---

[All cards](../README.md#the-cards) · [Heat pump](heat-pump.md)

# Divider

`custom:glass-divider`

A soft rounded line between cards – or a small heading with an icon.

**Good for:** separating parts of a panel.

## Quick start

```yaml
type: custom:glass-divider
name: Energy          # optional heading
icon: mdi:flash
line: false           # just the heading
```


## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `secondary` | string \| Partial<Record<PeriodKind, string>> | a quieter line under the name ("Each hour, kWh") |
| `period` | PeriodSource | the period bar whose period {period} in `secondary` names (its group / helpers) |
| `icon` | string | Icon |
| `line` | boolean | Line – Off: only the heading |
| `width` | string \| number | Length – e.g. 92% or 120px |
| `thickness` | number | Thickness |
| `opacity` | number | Opacity |
| `margin` | number | Space above and below – On top of the panel's gap |

<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

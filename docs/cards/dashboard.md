# Dashboard

`custom:glass-dashboard`

The full-screen layout every other glass card lives in. It divides the screen into areas (a side column, a header, the main area…), picks the look, the wallpaper and day or night, and rearranges itself for phones, tablets and computers. Dashboard Studio opens when you edit it.

![Dashboard](../images/tablet-day.webp)

**Good for:** the one card of a full-screen dashboard view.

## Quick start

```yaml
type: custom:glass-dashboard
preset: sidebar              # a side column and a main area
look: liquid
appearance: sun              # dark from sunset to sunrise
wallpaper: glass:hills-day
dark:
  wallpaper: glass:hills-night-blue-soft
left:
  - type: custom:glass-panel
    cards:
      - type: custom:glass-clock-weather
        weather: weather.home
main:
  - type: custom:glass-panel
    layout: grid
    columns: 3
    cards:
      - type: custom:glass-room-card
        name: Living room
        entities:
          - entity: light.living_room
```

Put it in a view of type **Panel (single card)** – it needs the whole screen. Everything about areas, presets and phones is in [Layout](../layout.md); looks and wallpapers in [Look and feel](../appearance.md).

### Demo mode

`demo: true` runs every card inside on the made-up home of the [demo dashboard](../demo.md): invented devices, made-up history and forecast. Switching anything changes nothing in your home. Handy for trying a card before you have the device for it.

### Motion

When the dashboard opens, its cards rise into place one after another – top to bottom, left to right – and the docks slide in from their edge. When a page changes (a [dock](dock.md) or [tabs](tabs.md) picking another one), the page's cards sink away together and the new ones rise in. Small tiles land with a little tilt and spring, big cards just ease up. `motion: false` keeps everything still; it is also off by itself when the system asks for reduced motion, and in Dashboard Studio.

## Accent colour

`accent` colours the side dock's open button, a thermostat's mode buttons and the tiles that have no colour of their own: `teal` (#0f7f86), `blue` (#3563ea), `rust` (#c4501f), `green` (#2c7a47), `slate` (#56677f) or any CSS colour. A card's own colour comes first; with `accent_first: true` the accent wins over it.

```yaml
type: custom:glass-dashboard
accent: teal
```

## Tips

- `overlay:` holds what floats over everything – the dock, notifications, Bubble Card pop-ups.
- `left_width` sets the side column's width, e.g. `minmax(340px, 0.34fr)`; or drag the line in Dashboard Studio's Schematic.
- `dock_space: auto` keeps room at the bottom for a floating dock.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `look` | Look |  |
| `layout` | "auto" \| "mobile" \| "tablet" \| "desktop" | Layout |
| `breakpoint` | number | Legacy single breakpoint = breakpoints.mobile. |
| `breakpoints` | { mobile?: number; desktop?: number } |  |
| `left_width` | string | Left panel width (CSS) |
| `column_widths` | string \| (string \| number)[] | Exact width of each layout column, as a panel's: "340px 1" (1 = the rest), "30% 1", "300px 1 300px". |
| `row_heights` | string \| (string \| number)[] | Height of each layout row, as column_widths: "120px 1". Rows not given keep the layout's own. |
| `gap` | number | Gap (px) |
| `padding` | string | Margin |
| `max_width` | string | Max. width |
| `offset` | string | Subtract header height |
| `dock_space` | number \| "auto" | Space kept free at the bottom for a floating dock (bubble navigation). |
| `appearance` | "auto" \| "light" \| "dark" \| "sun" | Light / dark mode |
| `wallpaper` | string | Wallpaper over the HA theme's; the night one in `dark: { wallpaper }`, switched with the appearance. |
| `liquid` | map of number | Liquid glass shader parameters (edge_intensity, rim_intensity, blur, tint, dispersion…). |
| `accent` | string | Accent colour: teal, blue, rust, green, slate or any CSS colour – the side dock's open button, a thermostat's mode, the tiles without a colour of their own |
| `accent_first` | boolean | the accent wins over the cards' own colours (default false: a card's own colour first) |
| `preset` | Preset |  |
| `grid` | { columns?: string; rows?: string; areas?: string \| string[] } | Lines at values |
| `areas` | Record<string, BaseCardConfig[]> |  |
| `header` | BaseCardConfig[] | Header (YAML) |
| `top` | BaseCardConfig[] | Top panel (YAML) |
| `left` | BaseCardConfig[] | Left panel (YAML) |
| `main` | BaseCardConfig[] | Main panel (YAML) |
| `overlay` | BaseCardConfig[] | Overlay – pop-ups (YAML) |
| `overlay_source` | OverlaySource \| OverlaySource[] | Load pop-ups / navigation from another dashboard instead of listing them here. |
| `overlay_theme` | string | HA theme whose variables the pop-ups get (their card_mod styles usually read theme variables), independent of the theme the user has selected. A name, or { light, dark } following the dashboard's appearance. |
| `demo` | boolean | Run every card on the made-up demo home instead of this Home Assistant's devices (src/demo). |
| `motion` | boolean | Cards rise into place when the dashboard shows and when a page changes (default on). |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `glass` | GlassMode | Background material |
| `tile_glass` | GlassMode | Material of cards inside panels |
| `control_glass` | GlassMode | Material of the items inside |
| `fill_height` | boolean | Full height |
| `time_tint` | boolean | Time-of-day tint |
| `round_button_size` | number | Every card's round button one size, px (default `40`) – lights, thermostat, player, blinds, tiles, air quality, alarms. Smaller only where a card has no room for it |
| `round_button_primary_size` | number | The player's play / pause, px (default `48`) – the one round button bigger than the rest |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

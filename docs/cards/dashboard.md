# Dashboard

`custom:glass-dashboard`

The card a whole glass dashboard is: it divides the screen into areas, holds the other cards in them, and sets the look, the wallpaper, day or night and the accent for all of them. It rearranges itself for phones, tablets and computers. Dashboard Studio opens when you edit it.

![The rooms dashboard: the living room, the places in a dock at the side](../images/rooms/home.webp)

## Uses

- **Your main dashboard** – a wall tablet, a computer, a phone; the one card of a **Panel (single card)** view.
- **Pop-ups and docks for everything** – what floats over the page lives in it too.
- **Trying cards on a made-up home** – the demo mode.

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

Put it in a view of type **Panel (single card)** – it needs the whole screen. Areas and panels in detail: [Layout](../layout.md); looks and wallpapers: [Look and feel](../appearance.md).

## Layouts

`preset` picks the screen's areas; each holds [panels](panel.md) of cards.

### Column left

`preset: classic` (default) – a column at the left for the time, weather and people, a header and the main area for the rooms. The classic demo dashboard.

![The classic demo dashboard: a column left, rooms in pictures](../images/look-liquid.webp)

### Main area only

`preset: single` – the whole screen is one area; the pages come from [docks](dock.md) at the side and the bottom. The rooms and the house demo dashboard.

![A page of the rooms dashboard: big figures](../images/rooms/number.webp)

### The others

| `preset` | Areas |
| --- | --- |
| `right` | The column at the right |
| `sidebar` | The column full height, no header |
| `three` | A column at each side, the main area between |
| `stacked` | No column: header, top, main under each other |

Your own grid: `grid: { columns, rows, areas }` and the cards of each area in `areas:` – see [Layout](../layout.md#the-dashboard-and-its-areas).

## Features

### Phones, tablets and computers

Below `breakpoints.mobile` (700 px) the areas stack and every card takes its phone settings; above `breakpoints.desktop` (1500 px) the desktop ones. `layout: tablet` keeps one layout whatever the width. Cards show only on some (`visible_on`) – see [Layout](../layout.md#phones-tablets-and-computers).

| A room | Another room | A pop-up |
| --- | --- | --- |
| ![The living room on a phone](../images/rooms/phone-home.webp "phone") | ![The bedroom on a phone](../images/rooms/phone-bedroom.webp "phone") | ![The Energy pop-up on a phone](../images/rooms/phone-energy.webp "phone") |

### Look, wallpaper, day and night

`look` sets every card's materials at once, `wallpaper` the picture behind (the night one under `dark:`), `appearance` light, dark, by the system or by the sun. All of it: [Look and feel](../appearance.md).

`house` puts [a house that follows the weather](../live-weather.md) in the wallpaper's place.

### Pop-ups and docks

What floats over the page – the [docks](dock.md), [pop-ups](popup.md), [notifications](notifications.md) – goes into `overlay:`; or from another dashboard with `overlay_source`, so several dashboards share them.

### Theme colours

`palette` picks three colours for the whole dashboard: the accent of docks, switches and bars, and two more for the parts you set to them. `glass_tone` makes all the glass cooler or warmer. Palettes, your own colours and pictures: [Theme colours](../appearance.md#theme-colours).

```yaml
type: custom:glass-dashboard
palette: lagoon
```

A card's own colour comes first; with `accent_first: true` the accent wins over it. `accent` alone (`teal`, `blue`, `rust`, `green`, `slate` or any CSS colour) sets only the accent, as on dashboards from before the palettes.

### Demo mode

`demo: true` runs every card inside on the made-up home of the [demo dashboard](../demo.md): invented devices, made-up history and forecast. Switching anything changes nothing in your home. Handy for trying a card before you have the device for it.

### Motion and animations

When the dashboard opens, its cards rise into place one after another – top to bottom, left to right – and the docks slide in from their edge. When a page changes (a [dock](dock.md) or [tabs](tabs.md) picking another one), the page's cards sink away together and the new ones rise in. Small tiles land with a little tilt and spring, big cards just ease up. `motion: false` leaves out this entrance and the page changes; it is also off by itself when the system asks for reduced motion, and in Dashboard Studio.

`animations: false` stops every motion on the dashboard: the entrance, each card's own animations (beams, glowing chips, counting numbers), the dock's highlight, sliding pop-ups and sidebars. For a weak tablet, or a calmer screen. A single card holds still with its own `animations: false`.

### Full screen

`fullscreen: true` hides Home Assistant's header and sidebar while the dashboard is shown, without a separate kiosk plugin. In Dashboard Studio: **Layout → Full screen**.

```yaml
type: custom:glass-dashboard
fullscreen: true
```

The page's address has the last word on one device:

| Address | On this device |
| --- | --- |
| `/my-dashboard/home` | as the dashboard is set |
| `/my-dashboard/home?fullscreen=on` | full screen, also with the setting off – e.g. only the wall tablet |
| `/my-dashboard/home?fullscreen=off` | the header and sidebar are back, also with the setting on |

What the address says stays in it as you move between the dashboard's pages.

- **Only on tablets or phones** – the setting can differ by screen: `responsive: { mobile: { fullscreen: false } }`.
- **The way back** – `?fullscreen=off`. In edit mode the bars are always there.
- **With the header shown** – a [panel](panel.md)'s rows with `pages` and `pages_fill` get lower by its height, so the cards stay on one page as they do without it. `fit_header: false` keeps their height: what doesn't fit goes to the next page. In Dashboard Studio: **Layout → Full screen → Fit the cards to Home Assistant's header**.
- **Home Assistant's version** – the sidebar is hidden by its own kiosk mode; a version without it hides only the header.
- **The browser's own bars** stay: a kiosk app, or the page added to the home screen, hides those.

### Folding panels

See more of the picture behind the cards: drag a panel's left or right edge over them and it folds away, column by column. Near a column the edge jumps to it, like a magnet, and near the end the panel goes away by itself. A round button brings it back.

![A panel with one column folded away](../images/dashboard/fold-column.webp)

![The panel folded away, the button that brings it back at the right](../images/dashboard/fold-away.webp)

In Dashboard Studio: **Layout → Folding panels → Fold panels away by their edge**.

```yaml
type: custom:glass-dashboard
fold_panels: true
fold_glass: frosted   # the round button's material; left out: as the panel
```

- **A column** is as wide as its widest card. A card across the whole panel makes it one column: it folds away at once.
- **The edge** has no handle to see: with a mouse the pointer changes over it, on a touch screen put a finger on the edge and drag. With a keyboard, Tab to the edge and use the arrow keys.
- **The round button** is always at the panel's side nearer the screen's edge, whichever edge you dragged. Tap it, or drag it to open only some of the columns.
- **The other cards** can make way too: `when_folded` on a card beside the panels sends it to a place while they are all gone – `top-left`, `top`, `top-right`, `middle-left`, `middle`, `middle-right`, `bottom-left`, `bottom`, `bottom-right` – or takes it away with `hide`. In the card's settings: **When the panel is folded away**. Without it the card stays; docks always do. Step by step: [See more of the picture](../recipes-intermediate.md#see-more-of-the-picture).
- **Remembered on the device** – the panel stays folded after a reload, only on the tablet or computer where you folded it.
- **Which panels** – those with a grid of cards. One stays put with its own `fold: false` (**Folds away by its edge** in the [panel](panel.md)'s settings). Panels in pop-ups don't fold.
- **On a phone** nothing folds; in Dashboard Studio's preview the edges can't be dragged.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `look` | Look | The look: liquid, frosted, light, solid or apple-home – the materials of every card at once. |
| `layout` | "auto" \| "mobile" \| "tablet" \| "desktop" | auto: by the screen's width; or always the mobile, tablet or desktop layout. |
| `breakpoint` | number | Legacy single breakpoint = breakpoints.mobile. |
| `breakpoints` | { mobile?: number; desktop?: number } | Widths (px) where the phone layout ends and the desktop one starts: default { mobile: 700, desktop: 1500 }. |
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
| `house` | HouseConfig | A house that follows the weather, in the wallpaper's place by day and at night: `scene`, `weather`, `garden`, `snow` – see docs/live-weather.md. A phone shows its photo, or its own wallpaper. |
| `liquid` | map of number | Liquid glass shader parameters (edge_intensity, rim_intensity, blur, tint, dispersion…). |
| `round_button_size` | number | Every card's round button one size, px (default 40) – the player's play / pause round_button_primary_size (default 48) |
| `round_button_primary_size` | number | Play / pause – The player's main button (px, default 48) |
| `accent` | string | Accent colour: teal, blue, rust, green, slate or any CSS colour – the side dock's open button, a thermostat's mode, the tiles without a colour of their own |
| `palette` | string | Theme colours: lagoon, harbour, ember, grove, slate, dune or custom – the accent and two more, for the colours set to accent-2 / accent-3 |
| `custom_palette` | (string \| null)[] | `palette: custom`: the user's own accent, second and third colour – kept while another palette is on |
| `glass_tone` | "cool" \| "warm" | the tone of the whole dashboard's glass; none = neutral |
| `accent_first` | boolean | the accent wins over the cards' own colours (default false: a card's own colour first) |
| `preset` | Preset | The screen's areas: classic (column left), right, sidebar (column full height), three, stacked or single (main area only). |
| `grid` | { columns?: string; rows?: string; areas?: string \| string[] } | Lines at values |
| `areas` | Record<string, BaseCardConfig[]> | Cards of each area of your own `grid:`, by the area's name. |
| `header` | BaseCardConfig[] | Header (YAML) |
| `top` | BaseCardConfig[] | Top panel (YAML) |
| `left` | BaseCardConfig[] | Left panel (YAML) |
| `main` | BaseCardConfig[] | Main panel (YAML) |
| `overlay` | BaseCardConfig[] | Overlay – pop-ups (YAML) |
| `overlay_source` | OverlaySource \| OverlaySource[] | Load pop-ups / navigation from another dashboard, or another page of this one (`view` without `dashboard`), instead of listing them here. |
| `overlay_theme` | string | HA theme whose variables the pop-ups get (their card_mod styles usually read theme variables), independent of the theme the user has selected. A name, or { light, dark } following the dashboard's appearance. |
| `demo` | boolean | Run every card on the made-up demo home instead of this Home Assistant's devices (src/demo). |
| `motion` | boolean | Cards rise into place when the dashboard shows and when a page changes (default on). |
| `animations` | boolean | false: nothing on the dashboard moves – the entrance, every card's own animations, sliding pop-ups and sidebars. |
| `fullscreen` | boolean | Home Assistant's header and sidebar hidden while the dashboard is shown, on every device. `?fullscreen=off` in the page's address brings them back on one, `?fullscreen=on` hides them on one without this setting. |
| `fit_header` | boolean | With Home Assistant's header shown, a panel's pages (`pages_fill`) get lower by it, so all stays on one page (default on). |
| `fold_panels` | boolean | A panel of cards folds away by its edge, dragged column by column until it is gone – to see more of the picture behind it; a round button brings it back. Tablets and computers. A panel's `fold: false` keeps it in place; any other card's `when_folded` moves it out of the picture's way meanwhile. |

## Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `glass` | GlassMode | Background material |
| `tile_glass` | GlassMode | Material of cards inside panels |
| `control_glass` | GlassMode | Material of the items inside |
| `fill_height` | boolean | Full height |
| `time_tint` | boolean | A faint warm tint of the glass at sunrise and sunset (on when not set; new dashboards have it off). |
| `fold_glass` | material | fold_panels: the material of the button that brings a panel back (default: the panel's own glass) |
<!-- /options -->

## Tips

- `overlay:` holds what floats over everything – the dock, notifications, glass pop-ups (or Bubble Card's).
- `left_width` sets the side column's width, e.g. `minmax(340px, 0.34fr)`; or drag the line in Dashboard Studio's Schematic.
- `dock_space: auto` keeps room at the bottom for a floating dock.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

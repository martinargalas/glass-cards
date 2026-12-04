# Lights

`custom:glass-light`

A room's lights on one tile: its scenes as round buttons, and a bar of liquid glass for each light – tap the bulb to switch it, drag the bar to dim. The bar fills as bright as the light is, in the light's own colour. Lights with colour or white temperature get a switch between brightness, temperature and colour.

![Lights](../images/cards/light.webp)

**Good for:** a room's pop-up or page; anywhere you dim lights.

## Quick start

```yaml
type: custom:glass-light
name: Living room
icon: mdi:sofa
scenes:
  - entity: scene.living_room_relax
    name: Relax
    icon: mdi:sofa-outline
  - entity: scene.living_room_movie
    name: Movie
    icon: mdi:movie-open-outline
lights:
  - entity: light.living_room
    name: Ceiling
    levels: [25, 50, 75, 100]       # quick brightness chips under the bar
  - entity: light.living_room_lamp
    name: Floor lamp
  - switch.bathroom_light            # a switch: on / off only
```

### More kinds of lights

```yaml
lights:
  - entity: switch.bath_1          # one bar for several: on while any is on
    entities: [switch.bath_1, switch.bath_2]
  - entity: light.led_strip
    presets: select.led_strip_preset   # its presets as chips
  - entity: scene.stars_on          # two scenes as one switch
    off_scene: scene.stars_off
```

`temperatures: true` on a light puts warm, neutral and cool white as chips under its bar, also while it dims and while it is off (a chip tapped lights it in that white) – handy for bedside lamps. The bar then has no temperature mode of its own: the chips set it. `fill_height: true` makes the card as tall as its place, the last light's drawer growing down to its foot:

```yaml
fill_height: true
lights:
  - entity: light.bedside_lamps
    temperatures: true
```

A light's drawer (its scenes, presets, quick temperatures) opens while it is on, so the card grows when a light goes on. `drawers: always` keeps the drawers open while the lights are off too: the card keeps its height – for a card with a fixed place on a tablet. A scene or preset tapped there turns the light on.

`drawers: panel` has no drawers at all: a button on each bar opens the light's whole settings from the right – brightness, colour temperature, colour, its scenes. The card stays as small as its bars.

`layout: buttons` shows the lights as round buttons instead of bars.

## Tips

- In a grid row lower than the lights need (a paged room grid, say), the bars move closer together and then get smaller buttons until all of them fit – nothing to set.

- Scenes can show a picture: `image: /local/scenes/relax.png` instead of an icon.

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

With `drawers: panel` the card's own sidebar (a light's settings, from its settings button) is the same one: the rows and cards of `sidebar` come under the light's settings. `own: false` in `sidebar` leaves the card's own part out: only the rows and cards are shown.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `name` | string | Name |
| `icon` | string | Icon |
| `lights` **required** | (LightItem \| string)[] |  |
| `scenes` | (SceneItem \| string)[] |  |
| `show_name` | boolean | Show name |
| `layout` | "bars" \| "buttons" | Layout |
| `drawers` | "lit" \| "always" \| "panel" | the drawers under the bars: while the light is on (default), always (the card keeps its height), or panel – none: a button on each bar opens the light's whole settings (brightness, temperature, colour, its scenes) in the side panel |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `active_color` | string | Color when on |
| `fill_height` | boolean | bars: the card as tall as its place – the last light's drawer grows down to the card's foot |
| `pill_glass` | material | Material of the bar – see [Materials](../appearance.md#materials). |
| `pill_color` | string | Colour of the bar (a tint of its material). |
| `icon_glass` | material | Material of the icon – see [Materials](../appearance.md#materials). |
| `icon_on_glass` | material | Material of the icon while on – see [Materials](../appearance.md#materials). |
| `icon_background` | string |  |
| `modes_glass` | material | Material of the picked mode – see [Materials](../appearance.md#materials). |
| `modes_color` | string | Colour of the picked mode (a tint of its material). |
| `presets_glass` | material | Material of the picked preset – see [Materials](../appearance.md#materials). |
| `presets_color` | string | Colour of the picked preset (a tint of its material). |
| `scenes_glass` | material | Material of the scene buttons – see [Materials](../appearance.md#materials). |
| `scenes_color` | string | Colour of the scene buttons (a tint of its material). |
| `tray_glass` | material | Material of the drawer under a bar – see [Materials](../appearance.md#materials). |
| `tray_color` | string | Colour of the drawer under a bar (a tint of its material). |
| `settings_glass` | material | drawers: panel – the settings button on each bar |
| `settings_color` | string | Colour of the settings (a tint of its material). |
| `fill_source` | "light" \| "accent" | the brightness fill in the bar: the light's own colour (default) or the card's colour when on |
| `fill_color` | string | Colour of the fill (a tint of its material). |
| `fill_style` | "fade" \| "solid" \| "glow" \| "none" | fade (default, stronger on the left), solid, glow (bright edge at the value), none |
| `fill_strength` | number | how strong the fill is, % (default 34) |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

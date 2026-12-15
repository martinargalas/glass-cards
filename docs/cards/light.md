# Lights

`custom:glass-light`

A room's lights on one card: a bar of liquid glass for each light – tap the bulb to switch it, drag the bar to dim – filled as bright as the light is, in its own colour. Its scenes, presets and whites sit in a drawer under it, or in a sidebar of its own.

![The office's lights: the ceiling, a desk lamp and an LED strip](../images/cards/light.webp)

## Uses

- **A room's lights** – every light of a room on one card, dimmed by a drag.
- **Scenes** – a room's moods as round buttons, with a picture if you like.
- **Bedside lamps** – warm, neutral and cool white a tap away.
- **Switches** – a plug or a relay as a bar that only switches.

## Quick start

```yaml
type: custom:glass-light
name: Living room
lights:
  - entity: light.living_room
    name: Ceiling
  - entity: light.living_room_lamp
    name: Floor lamp
  - switch.bathroom_light            # a switch: on / off only
```

## Layouts

### Bars

The default: a bar for each light.

![The bars](../images/cards/light.webp)

### Buttons

`layout: buttons` – each light as a round button with its name; a tap switches it.

![The lights as round buttons](../images/light/buttons.webp)

## Features

### Colour and material

A bar fills in the light's own colour – its white or its colour – as far as it is bright; `fill_color` sets one of your own. Every part has its material: `pill_glass` the bar, `icon_glass` / `icon_on_glass` the bulb, `tray_glass` the drawer, `scenes_glass` the scenes, `settings_glass` the settings button.

### Brightness, white and colour

Drag a bar to dim. A light with colour or white temperature gets a switch at the bar's end between brightness, temperature and colour – the bar then sets that. `levels: [25, 50, 75, 100]` puts quick brightness marks on the bar.

### The drawer

A light's drawer – its scenes, presets, quick temperatures – opens under its bar while it is on, so the card grows when a light goes on. `drawers: always` keeps them open while off too: the card keeps its height, for a fixed place on a tablet. A scene or preset tapped there turns the light on.

![The kitchen's ceiling with its scenes in the drawer](../images/light/drawer.webp)

```yaml
lights:
  - entity: light.kitchen
    name: Ceiling
    levels: [25, 50, 75, 100]
    scenes:
      - { entity: scene.kitchen_relax, name: Relax, image: /local/scenes/relax.png }
      - { entity: scene.kitchen_cooking, name: Cooking, icon: mdi:pot-steam }
```

### The light's sidebar

`drawers: panel` has no drawers: a button on each bar opens the light's whole settings from the side – brightness, colour temperature with warm, neutral and daylight, colour with its swatches, and its scenes. The card stays as small as its bars.

![The LED strip's settings in the sidebar](../images/light/panel.webp)

### Whites

`temperatures: true` on a light puts warm, neutral and cool white as chips under its bar, also while it dims and while it is off (a chip tapped lights it in that white) – handy for bedside lamps. The bar then has no temperature mode of its own. `fill_height: true` makes the card as tall as its place.

![Bedside lamps with their whites](../images/light/temperatures.webp)

```yaml
fill_height: true
lights:
  - entity: light.bedside_lamps
    temperatures: true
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

### Scenes of the room

`scenes:` on the card (not on a light) shows the room's scenes as round buttons above the bars; `image:` gives a scene a picture instead of an icon.

```yaml
scenes:
  - entity: scene.living_room_relax
    name: Relax
    icon: mdi:sofa-outline
  - entity: scene.living_room_movie
    name: Movie
    image: /local/scenes/movie.png
```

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

## Look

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

With `drawers: panel` the card's own sidebar (a light's settings, from its settings button) is the same one: the rows and cards of `sidebar` come under the light's settings. `own: false` in `sidebar` leaves the card's own part out: only the rows and cards are shown.

## Tips

- In a grid row lower than the lights need (a paged room grid, say), the bars move closer together and then get smaller buttons until all of them fit – nothing to set.
- A switch in `lights` is a bar that only switches; `entities` makes one bar for several.

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

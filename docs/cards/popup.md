# Pop-up

`custom:glass-popup`

A pop-up of its own – no [Bubble Card](https://github.com/Clooos/Bubble-Card) needed. It waits, unseen, in
the dashboard's pop-ups and opens over the page when the address gets its `#hash`: a dock's button, a
room card's tap, a link, `navigate` to `#lights`. Closing it takes the hash away again, so the same
button opens it next time and the dock lights the right button.

It comes up from the bottom edge, in the middle of a tablet or a computer and across the whole width of
a phone, in the same glass window a card's [sidebar](../sidebar.md) opens in.

On a glass dashboard it keeps out of the docks' way, as Bubble Card's pop-ups do there: a dock at the
screen's left or right stays beside it (the pop-up is centred in the room left), and the dock at the
bottom stays over it – the pop-up's bottom edge is the dashboard's, its lower corners rounded (on a phone it takes the whole screen, its content fading out where that dock is).
A tap on a floating dock's button – home, another page, a room – closes it, as does going to another page or back; its own button leaves it open.

**Good for:** a dashboard without Bubble Card – the [demo dashboard](../demo.md) uses it for all its
pop-ups. Bubble Card's pop-ups keep working as before; use whichever you like, or both.

## Quick start

```yaml
type: custom:glass-popup
hash: "#lights"
name: Lights
icon: mdi:lightbulb-group
cards:
  - type: custom:glass-panel
    cards: [ … ]
```

Put it where the dashboard's pop-ups are – its `overlay`, or the hidden dashboard `overlay_source`
loads them from (see [Layout → Pop-ups](../layout.md#pop-ups)). In
[Dashboard Studio](../studio.md#pop-ups) **New pop-up** makes one when Bubble Card isn't installed.

## Its own header

The window has a title bar with the icon, the name and ×. For a glass bar with buttons instead, turn
it off and put a [Pop-up header](popup-header.md) first – its × closes the pop-up:

```yaml
type: custom:glass-popup
hash: "#energy"
header: false
cards:
  - type: custom:glass-popup-header
    name: Energy
    icon: mdi:solar-power-variant
  - …
```

## Costs nothing until it opens

A closed pop-up is an empty element: its cards are made when it opens and dropped when it closes, and
only an open one follows the states of the house.

## Options

| Option | Type | What it does |
| --- | --- | --- |
| `hash` | string | **Required.** What opens it, e.g. `"#lights"` |
| `name` | string | Its title |
| `icon` | string | Its icon, by the title |
| `cards` | list | What is in it, one under another |
| `fit` | string | `width` (default): its `width`, from `top`. `dashboard`: over a glass dashboard's own box on a tablet or computer – beside its docks, within its top, left and right edges, with the corners and the inner edge of the panel filling the dashboard (a phone's is the whole screen either way) |
| `width` | length | On a tablet or a computer (`540px`); a phone's whole width |
| `top` | length | Its distance from the screen's top (`0`) |
| `header` | boolean | The title bar (default `true`) |
| `close_button` | boolean | The × in the title bar (default `true`) |
| `header_sticky` | boolean | `false`: the title scrolls away with the content |
| `gap` | number | Between its cards, px (`14`) |
| `glass` | string | Its own glass (liquid, frosted, light, solid…); empty: the window's dark or light glass |
| `glass_tint` | object | A colour over its glass: `{ color: [r, g, b], strength: 30 }` |
| `background_opacity` | number | Without `glass`: how much of the window's own colour shows, 0–100 (80 by day, 74 by night). `0` with a blur shows only the page behind it, blurred – Bubble Card's `bg_opacity` |
| `background_blur` | number | Without `glass`: how much it blurs the page behind it, px (30) – Bubble Card's `bg_blur` |
| `scrim` | string | Behind it: `dim` (default), `blur` or `none` |
| `close_outside` | boolean | A tap beside it closes it (default `true`) |
| `auto_close` | number | Closes after this many seconds untouched |
| `radius` | number | Its top corners, px (`30`) |

# Timer

`custom:glass-timer`

Kitchen timers on a dial, a sibling of the thermostat's: drag the handle along the arc to the minutes and let go – it starts – or tap a preset. While it runs the arc runs down to 0, the time left large in the middle and when it ends under it; pause, +1 min and cancel sit beside it. Several timers (the eggs and the roast): chips at the top pick the one on the dial, each with its time left.

It runs Home Assistant's own timer helpers, so a timer started here keeps running when the tablet sleeps, and shows on every screen.

![Timer](../images/timer/timer.webp)

**Good for:** a kitchen tablet.

## Quick start

Make a timer helper first: **Settings → Devices & services → Helpers → Create helper → Timer** (one per timer you want at once).

```yaml
type: custom:glass-timer
entities:
  - entity: timer.kitchen
    name: Kitchen
  - entity: timer.eggs
    name: Eggs
presets: [3, 5, 10, 15]     # minutes – a tap starts it at once
max_minutes: 60             # the arc's end
```

On a wide card the buttons stand beside the dial, on a tall one under it.

## The ring

The card shows **Done** (blinking) when a timer runs out; the sound is Home Assistant's – an automation on the timer's `timer.finished` event:

```yaml
alias: Kitchen timer rings
triggers:
  - trigger: event
    event_type: timer.finished
    event_data:
      entity_id: timer.kitchen
actions:
  - action: media_player.play_media
    target:
      entity_id: media_player.kitchen_speaker
    data:
      media_content_id: media-source://media_source/local/timer.mp3
      media_content_type: music
      announce: true
```

## Tips

- +1 min starts the timer again with a minute more: Home Assistant's `timer.change` can't go past the length a timer started with.
- The arc's colour is the dashboard's accent unless `color` says otherwise.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` | string | Entity |
| `entities` | (string \| TimerItem)[] | several timers: chips at the top pick the one on the dial |
| `name` | string | Name |
| `max_minutes` | number | the arc's end, minutes (default 60) |
| `presets` | number[] | quick starts, minutes (default 1, 3, 5, 10) |
| `color` | string | the arc and the start button (default the dashboard's accent) |

#### Look

Materials and colours of the card's parts – set them in the card's **Appearance** tab, or here.

| Option | Type | What it does |
| --- | --- | --- |
| `buttons_glass` | material | Material of the buttons – see [Materials](../appearance.md#materials). |
| `buttons_color` | string | Colour of the buttons (a tint of its material). |
| `chips_glass` | material | Material of the chips – see [Materials](../appearance.md#materials). |
| `chips_color` | string | Colour of the chips (a tint of its material). |
<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

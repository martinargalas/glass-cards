# Notifications

`custom:glass-notifications`

One pill with the most important message – the others counted (+2); a tap opens the list. A new message drops in from the top. Two kinds: messages your automations send, and alerts defined in the card that show while their condition holds.

![Notifications](../images/cards/notifications.webp)

**Good for:** the top bar of a wall tablet.

## Quick start

```yaml
type: custom:glass-notifications
entity: sensor.glass_notifications     # optional: messages from automations
alerts:
  - id: window_open
    level: warning                     # info | warning | alert
    icon: mdi:window-open-variant
    title: Bedroom window is open
    message: It's going to rain
    condition:
      entity: binary_sensor.bedroom_window
      state: "on"
```

### Messages from automations

Copy [`packages/glass_notifications.yaml`](../../packages/glass_notifications.yaml) to your
`config/packages/` – it adds the sensor `sensor.glass_notifications` and two scripts. Then, from
any automation:

```yaml
- action: script.glass_notify
  data:
    id: washer_done            # the same id replaces the message
    level: info                # info | warning | alert
    title: Washing is done
    icon: mdi:washing-machine
    ttl: 900                   # seconds; info expires after 15 min by default, the rest stays
```

`script.glass_notify_dismiss` (with the `id`) removes it on every screen. Dismissing an alert
hides it for an hour everywhere.

## The alerts list

`place: list` shows every message in a list of its own – for an alerts pop-up behind a dock
button. On top the filters: **All**, **Unread** (newer than when this user last opened it –
remembered per user in Home Assistant) and one per category the messages have. Each row: a
round icon tinted by its level (warning orange, alert red) or its category's colour, the title
and text, when (*now*, *30 min ago*, *Today, 14:05*, *Yesterday, 18:14*, *Mon, 16:20*) and ×.
A tap on a row with a `link` goes there.

```yaml
type: custom:glass-popup
hash: "#alerts"
name: Alerts
icon: mdi:bell-outline
cards:
  - type: custom:glass-popup-header
    name: Alerts
    icon: mdi:bell-outline
  - type: custom:glass-panel
    glass: home
    cards:
      - type: custom:glass-notifications
        entity: sensor.glass_notifications
        place: list
        categories:                      # optional – the default is these three
          - { id: security, name: Security, icon: mdi:shield-home-outline }
          - { id: devices, name: Devices, icon: mdi:devices }
          - { id: energy, name: Energy, icon: mdi:lightning-bolt-outline, color: "#e0a43a" }
```

Messages send their category, and may send a link and `important`:

```yaml
- action: script.glass_notify
  data:
    id: mower_stuck
    level: alert
    category: devices
    important: true            # counted on the dock's button until tapped in the list or dismissed
    link: "#garden"            # a tap on it in the list opens this pop-up
    icon: mdi:robot-mower-outline
    title: The mower is stuck
```

The list keeps every message a week (`keep`, in seconds) or until dismissed; the bar's pill still
shows info messages only for their `ttl` (15 min).

### A number on the dock's button

Only for what needs a reaction: give the dock's button `badge: sensor.glass_notifications` and it
shows how many **important** messages wait (nothing while there are none – everything else waits
in the list until opened). Tapping one in the list takes it off the count (`script.glass_notify_ack`);
it stays in the list until dismissed.

```yaml
type: custom:glass-dock
side: left
items:
  - icon: mdi:bell-outline
    name: Alerts
    link: "#alerts"
    badge: sensor.glass_notifications
```

### In the editor

**Where the alerts come from** holds both sources: the sensor of messages from automations (with a
note when the package isn't installed yet) and **Alerts from your sensors** – each picks a sensor and
the state it shows in (or a number it goes above or below), its title, icon, level, category, link
and whether it is important. Several sensors at once: the alert's **Condition (YAML)** under *More*.
**Categories** is a list of its own (name, id, icon, colour) – the three defaults until you change one.

### The list's look

```yaml
row_style: tiles        # lines (default) – lines between the rows; tiles – each row a glass tile
row_glass: liquid-gl    # tiles: their material (WebGL liquid glass by default) and colour (row_color)
icon_glass: frosted     # the round icons: a material of their own (default: a tinted circle), icon_color
```

## Tips

- `place: between` sits in a row next to the status chips; `block` takes a full line; `overlay` covers its panel while shown (phones); `list` is the alerts list.
- Alerts defined in the card take `category`, `link` and `important` too.

## Options

<!-- options -->
| Option | Type | What it does |
| --- | --- | --- |
| `entity` | string | Entity |
| `place` | "between" \| "block" \| "overlay" | Placement |
| `size` | number | Size (px) |
| `alerts` | AlertConfig[] | Alerts |
| `snooze` | number | Dismissed alert hidden for |

<!-- /options -->

---

[All cards](../README.md#the-cards) · [Look and feel](../appearance.md) · [Actions and conditions](../actions-and-conditions.md)

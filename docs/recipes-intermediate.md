# Recipes: putting it together

Guides that join a few cards into one working thing. You should know [panels](recipes-easy.md#how-panels-work) and how to
[open a pop-up](recipes-easy.md#open-a-pop-up-from-a-card).

**Before:** [First steps](recipes-easy.md) · **Next:** [For the whole house](recipes-advanced.md)

## A pop-up with scenes

A row for each room: its photo and the moods of its lights. The scene that was run last is lit.

![The Scenes pop-up: three rooms with five scenes each](images/recipes/scenes.webp)

### What you need

Scenes in Home Assistant: **Settings → Automations & scenes → Scenes**. Those of Hue and other lights are there by
themselves.

### Step by step

1. Create a pop-up named *Scenes* – its link is `#scenes` – and give it a dock button. See
   [A dock button](recipes-easy.md#a-dock-button-pop-up-or-page).
2. Add a **Panel** into it, without glass. In **Layout** pick **Grid** and type the **Column widths** `2 1 1 1 1 1`: a wide
   column for the room, five for its scenes.
3. Add a **Room** card, then a **Tile** for each scene. The grid fills row by row, so the next room starts the next row.
4. In each tile pick the scene as its **Entity**, and turn off **On / off switch** – a scene has nothing to turn off.
5. Under **Lit when** list all the scenes of that room. Without it no scene looks picked, because a scene has no *on*.

![A scene's tile and its Lit when](images/recipes/scene-tile.webp)

```yaml
type: custom:glass-tile
entity: scene.living_room_relax
name: Relax
icon: mdi:weather-sunset
size: small
show_toggle: false
tap_action:
  action: perform-action
  perform_action: scene.turn_on
  target: { entity_id: scene.living_room_relax }
active:
  last_of:                       # lit while it is the last one run of these
    - scene.living_room_relax
    - scene.living_room_read
    - scene.living_room_nightlight
```

> Looking for the colours of the dashboard itself? Those are [theme colours](recipes-easy.md#pick-theme-colours).

## A different design for phone and tablet

One dashboard serves every screen. You change on the phone only what should differ there; the rest follows the tablet.

![The dashboard as a phone shows it: changes apply to the phone only](images/recipes/phone-only.webp)

### Step by step

1. Finish the tablet first. The phone starts from it.
2. Switch the top bar to **Mobile**.
3. Pick a card. Above its settings **Changes apply to** reads **Phone only**.
4. Change what you need: its size, layout, materials, the order of cards.
5. Switch back to **Tablet / desktop** and check that nothing moved there.

### What to change where

| You want | Do this |
| --- | --- |
| A card only on the tablet | **Placement → Shown on**: untick the phone |
| A card only on the phone | The same, the other way round |
| Rooms as a strip to swipe | Mobile, the panel: layout **Line** and scrolling |
| Fewer columns | Mobile, the panel: **Columns** |
| The dock at another edge | The dock's **Position → On a phone** |
| Another picture behind | Mobile, **Dashboard → Appearance → Background** |

### Good to know

- **Cards are shared.** Adding or removing one does it on every screen. To have a card on one of them only, use
  **Shown on**.
- **All screens**, next to **Phone only**, makes the change everywhere while you look at the phone.
- **Remove the phone's settings** returns a card to how the tablet has it.
- **Two designs with nothing in common?** Make two dashboards and
  [share the pop-ups](recipes-advanced.md#one-set-of-pop-ups-for-several-dashboards).

More: [Settings for the phone](studio.md#settings-for-the-phone).

## Show a card only sometimes

A dashboard is calmer when it shows what matters now: the washing machine while it runs, a warning while a window is open.

![The status bar has both Secured and Not secured; the dashboard shows the one that holds](images/recipes/sometimes.webp)

### A whole card

1. The card has to be **in a panel**. Pick that panel and open its **Cards** tab.
2. Click the card in the list.
3. Under **Visible when** add a condition – they are the same ones as on the **Visibility** tab of Home Assistant's cards: an
   entity's state, a number above or below, the user, the size of the screen.
4. Several conditions must all hold. For *either of them* add an **Or** and put them in it.

The space of a hidden card closes up, and a camera that is hidden stops streaming.

```yaml
type: custom:glass-tile
entity: sensor.washing_machine_status
visibility:
  - condition: state
    entity: sensor.washing_machine_status
    state: running
```

A **whole panel** hides the same way, from the panel around it. A panel can also hide by itself when a **Room filter** or a
**Floor filter** leaves nothing in it.

### A chip, a button, an item of a menu

Parts of a card have a condition of their own. In the item open **Visibility and rules** and write it under **Show only
when**:

![Show only when, in a chip of the status bar](images/recipes/sometimes-chip.webp "phone")

| It shows | Write |
| --- | --- |
| while its entity is on | `state: "on"` |
| unless it is off | `state_not: "off"` |
| above a number | `above: 25` |
| by another entity | `entity: binary_sensor.kitchen_window`, and `state: "on"` on the next line |

*On* and *off* need their quotes, otherwise YAML reads them as yes and no.

### Always there, but in another colour

Often a card shouldn't disappear, only call for attention. That is what **Rules** in the same place do:

```yaml
rules:
  - above: 25
    color: orange
  - above: 28
    color: red
    animation: pulse
```

The last rule that holds wins.

### A card has disappeared

It is still in the structure on the left. Pick the panel it is in, open **Cards**, click it and look at **Visible when**, and
at which devices it is shown on.

More: [Conditions](actions-and-conditions.md#conditions).

## Filters in a pop-up's header

A Devices pop-up with everything in it, and in its header **All · Lights · Blinds** and a list of rooms. A tap leaves only
what you picked.

![The Devices pop-up, its filters in the header picked](images/recipes/filters.webp)

Two things make it work, tied by a name you choose – the **group**:

- **Tabs** in the header say *what is picked in the group*.
- **Panels** in the pop-up show *only when their own thing is picked*.

### 1. The header

1. Pick the pop-up, open **Window** and turn off **Title bar**: a header of your own takes its place.
2. Add a **Pop-up header** card as the first card of the pop-up.
3. Add a **Tabs** card into the header. Set **Group** to `devices` and **Style** to **Chips**.
4. Under **Tabs** add `all`, `lights` and `blinds` with their names and icons.

### 2. The panels

1. Under the header add one panel without glass, and into it **a panel for each kind**: Lights, Blinds.
2. Pick the outer panel, open **Cards** and click the *Lights* panel in the list.
3. Under **Visible when** click **+ Picked in a group** and fill in `devices` = `lights, all`. With a comma it shows for
   either of them.

Do the same for *Blinds* with its own id. Click the chips in the preview: the panels come and go.

### 3. A filter by room

This one needs no conditions. The panels know which room each device is in from its area in Home Assistant.

1. Add a second **Tabs** card into the header: **Group** `devices_room`, **Style** a drop-down, and **no tabs**.
2. In every panel of devices open **Layout** and type `devices_room` into **Room filter**.

![Room filter in a panel's Layout](images/recipes/room-filter.webp "phone")

The drop-down lists the rooms by itself, and a panel with no device in the picked room hides.

### Filters that are ready

Some cards bring their own – turn them on in the card's settings:

| Card | What moves into the header |
| --- | --- |
| [Notifications](cards/notifications.md#the-filter-in-the-pop-ups-header) | All, unread and the categories |
| [Full calendar](cards/calendar-view.md#in-a-pop-ups-header) | Month, week, day; the calendars |
| [Camera](cards/camera.md#all-cameras-at-once) | A list of the cameras |

**Doesn't filter?** The group must be written the same in the tabs and in the panels. And **Visible when** works on panels
*inside a panel*, not on the pop-up's own cards. The whole YAML:
[Devices by category and room](cards/panel.md#devices-by-category-and-room).

## A ring of choices

Tap the TV's button on a room card and its sources open around it. This is the **radial menu**: a few choices for one
button, without a pop-up.

![The ring of the TV in the living room](images/recipes/menu.webp)

### Step by step

1. Pick a **Room** card and open **Buttons**.
2. Click the button the menu should open from, or add one.
3. Click **+ Radial menu on tap**. To keep the tap for on / off, use **+ Radial menu on hold**.
4. Click **+ Add menu item**. Give it an icon and a name, and say what it does.
5. Turn on **Names under the icons**.

![The items of the menu](images/recipes/menu-editor.webp "phone")

Four to six items read well. For more, open a [pop-up](recipes-easy.md#open-a-pop-up-from-a-card).

### Light the current one, hide what makes no sense

- `active` lights an item while it holds – the source that plays now.
- `visible` shows an item only while it holds – *Turn on* only when the TV is off.

```yaml
entity: media_player.living_room_tv
icon: mdi:television
tap_action:
  action: menu
  labels: true
  items:
    - icon: mdi:power
      name: Turn on
      perform_action: media_player.turn_on
      target: { entity_id: media_player.living_room_tv }
      visible: { state: "off" }
    - icon: mdi:netflix
      name: Netflix
      perform_action: media_player.select_source
      target: { entity_id: media_player.living_room_tv }
      data: { source: Netflix }
      active: { attribute: source, state: Netflix }
      color: accent
```

The names of the sources are in **Developer tools → States**, in the player's `source_list`. More:
[Menus](actions-and-conditions.md#menus).

## An alarm clock

The Alarms card is a whole alarm clock: you set the time on the dashboard and the speaker wakes you, even when no
dashboard is open.

![The alarms](images/alarms/list.webp)

### Create an alarm

1. Add the **Alarms** card. It needs no settings.
2. Leave Dashboard Studio and tap **+** on the card. You have to be an administrator.
3. Set the time, the days, the speaker and the sound, and tap **Done**.
4. Add the **Alarm ringing** card once to the dashboard: it shows **Snooze** and **Stop** when an alarm rings.

![The settings of an alarm](images/alarms/settings.webp)

### What it makes in Home Assistant

The dashboard is not always open, so the alarm has to live in Home Assistant. For the first alarm the card creates:

| | Entity | What it keeps |
| --- | --- | --- |
| 1 | `input_boolean.glass_alarm_1` | On or off |
| 2 | `input_datetime.glass_alarm_1_time` | The time |
| 3 | `input_text.glass_alarm_1_days` | The days |
| 4 | `input_text.glass_alarm_1_name` | Its name |
| 5 | `input_text.glass_alarm_1_player` | The speakers |
| 6 | `input_text.glass_alarm_1_sound` | The sound |
| 7 | `input_boolean.glass_alarm_1_holidays` | Whether it skips days off |
| 8 | `input_boolean.glass_alarm_1_ringing` | Whether it is ringing |
| 9 | `input_datetime.glass_alarm_1_snooze` | When a snooze ends |

…and the automation **Glass alarm 1**, made from the **Glass alarm** blueprint. The second alarm has the same with a `2`.
You don't have to touch any of it. **Don't rename the helpers** – the card finds its alarms by their names.

### Add a sunrise

Open **Settings → Automations & scenes → Glass alarm 1** and add your own **Actions**: raise the blinds, turn on a lamp. The
volume, getting louder and when it stops are there too.

### Clean up

**An alarm you don't need:** tap it, then **Delete the alarm** twice. Its nine helpers and the automation go with it.

**The whole card:** delete the alarms **first**, then remove the card. Removing the card alone leaves the alarms in Home
Assistant, and they keep ringing.

**Already removed the card?** Add it again – the alarms come back in it – and delete them there. Or by hand:

1. **Settings → Automations & scenes**: search for *Glass alarm* and delete the automations.
2. **Settings → Devices & services → Helpers**: search for *Glass alarm* and delete what it finds.
3. The **Glass alarm** blueprint stays under **Blueprints**. It does nothing by itself; delete it if you like.

More: [Alarms](cards/alarms.md) and [Alarm ringing](cards/alarm-ring.md).

## What the Dashboard item sets

At the very top of the structure is **Dashboard**. It holds what is true for the whole screen: everything under it starts
from here, and a card's own setting wins over it.

![The Dashboard item and its settings](images/recipes/dashboard.webp)

### Layout

| Section | What it does |
| --- | --- |
| **Devices** | From which width it is a phone, a tablet or a computer – or always one of them |
| **Screen layout** | The areas: a column at the left, at the right, at both sides, or the main area only |
| **Sizes and spacing** | The width of the columns, the gaps, the space at the edges |
| **Full screen** | Hides Home Assistant's header and sidebar |
| **Folding panels** | A panel folds away by its edge, to [see more of the picture](#see-more-of-the-picture) |
| **Motion** | How cards arrive, and all animations – turn them off on a weak tablet |
| **Demo home** | Every card runs on a made-up home, nothing reaches your devices |
| **Bottom bar (dock)** | A dock for the whole dashboard |
| **Pop-ups** | Whether they are here or [come from another dashboard](recipes-advanced.md#one-set-of-pop-ups-for-several-dashboards) |

### Appearance

| Section | What it does |
| --- | --- |
| **Day and night** | Light, dark, by the system or by the sun |
| **Theme colours** | [Three colours](recipes-easy.md#pick-theme-colours) for docks, switches and bars, and the tone of the glass |
| **Background** | A picture, by day and at night – or [a house that follows the weather](live-weather.md) |
| **Glass** | The look of all cards at once: Liquid, Frosted, Apple Home, Light, Solid |
| **Round buttons**, **Cards that are not glass** | Their look, so that they fit the others |

### In which order to set it

1. **Screen layout** – moving cards between areas later is more work.
2. **Background**, then **Glass**: the glass takes its colour from the picture. On a weak tablet pick **Light glass**.
3. **Theme colours**.
4. **Day and night**, and then the night: switch to *At night* and change only what should differ.
5. Single cards last.

Every setting: [Dashboard](cards/dashboard.md) and [Look and feel](appearance.md).

## See more of the picture

A photo of the house is the wallpaper and the cards cover half of it. Let them fold away: drag the panel's edge, column by
column, and a round button brings it back. The cards that are left – a clock, a player – can step out of the house's way.

![The panel folded away: the clock, the chips and the player at the right, the house free](images/dashboard/fold-away.webp)

1. Open the dashboard in [Dashboard Studio](studio.md) and pick **Dashboard** at the top of the structure.
2. **Layout → Folding panels**: turn on **Fold panels away by their edge**.
3. **Material of the button that brings it back** – leave it as the panel, or pick your own.
4. A panel that should stay put: pick it and turn off **Folds away by its edge** in its **Layout**.
5. Save. On the tablet, put a finger on the panel's left or right edge and drag it over the cards. Near a column, and
   near the end, the edge jumps there by itself.

### Move the other cards out of the way

Each card beside the panel can have a second place, for the time the panel is gone. The docks stay where they are.

![The player's place while the panel is folded away, picked in its settings](images/recipes/when-folded.webp)

1. Turn on the folding panels as above – the setting shows only with them.
2. Pick a card beside the panel, the clock for example. In its **Settings** open **When the panel is folded away**.
3. **The card**: **Moves to a place**, and pick one of the nine places in the picture. **Hides** takes the card away
   until the panel is back.
4. Do the same with the others. Look where the house stands in your photo: with the house at the left, the right side is
   free. Cards at one place stand under each other.
5. Save, fold the panel away and look. With more panels the cards move once all of them are gone.

```yaml
type: custom:glass-dashboard
wallpaper: /local/house.jpg
fold_panels: true
main:
  - type: custom:glass-panel
    layout: grid
    glass: none
    column_widths: 0.8 1
    cards:
      - type: custom:glass-panel        # beside the panel
        glass: none
        cards:
          - type: custom:glass-screensaver
            layout: glass
            background: none
            when_folded: top-right
          - type: custom:glass-media
            entity: media_player.living_room_speaker
            when_folded: bottom-right
      - type: custom:glass-panel        # the one that folds away
        layout: grid
        columns: 2
        cards:
          - type: custom:glass-tile
            entity: light.floor_lamp
          - type: custom:glass-tile
            entity: light.dining
```

With [a house that follows the weather](live-weather.md) as the background you then see the rain or the snow over all of it.

How the columns are counted and what is remembered: [Folding panels](cards/dashboard.md#folding-panels).

## Messages from an automation

*The washing is done* on the dashboard, with a mark on the bell in the dock.

![The bell on the dock with its mark](images/notifications/dock.webp)

1. Copy [`glass_notifications.yaml`](../packages/glass_notifications.yaml) to `config/packages/`.
2. In `configuration.yaml` turn packages on, if they aren't yet, and restart Home Assistant:

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```

3. Make a pop-up *Alerts* and add the **Notifications** card. Set its **Layout** to **A list of every message**.
4. Give the pop-up a dock button with a bell. In a glass pop-up the button gets its mark by itself.
5. In your automation add the action `script.glass_notify`:

   ```yaml
   - action: script.glass_notify
     data:
       id: washer_done          # the same id replaces the message before
       level: info              # info | warning | alert
       category: devices
       important: true          # counts on the bell
       title: Washing is done
       icon: mdi:washing-machine
       link: "#devices"         # where a tap on it goes
   ```

To take a message away when it no longer holds, call `script.glass_notify_dismiss` with the same `id`.

A window left open or a warm freezer needs no automation: add the alert in the card itself, with its condition. More:
[Notifications](cards/notifications.md).

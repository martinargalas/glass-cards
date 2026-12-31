# Blinds that follow the sun

The slats close as the sun gets stronger and open again when it leaves the window. You see why on the dashboard, change how
far they close, and switch it off for an hour when you want the view.

| | |
| --- | --- |
| ![The switch of the automation](images/cards/automation.webp) | [Automation switch](cards/automation.md) – on, or off for a while |
| ![The sun over the compass](images/cards/sun-shading.webp) | [Sun and shading](cards/sun-shading.md) – where the sun is and what was decided |
| ![The slat tilts](images/cards/value-grid.webp) | [Value grid](cards/value-grid.md) – how far the slats close, in summer and in winter |

The cards show and change values. **The deciding is done by Home Assistant**, with the helpers and automations you make here.

**What you need:** blinds Home Assistant can tilt (or move), and a sensor of the light outside in lux. You make everything else
under **Settings → Devices & services → Helpers → Create helper**. The names matter, the templates below use them.

## 1. Find out when the sun shines in

1. Open **Developer tools → States** and find `sun.sun`.
2. When the sun starts to shine into the window, write down its `azimuth`. Do the same when it stops.
3. Is there a roof or a hill in the way? Write down its `elevation` too, when it disappears behind it.

An azimuth is a direction: 90° is east, 180° south, 270° west. The examples use 195° to 305°, a window to the south-west, and
a horizon of 4°.

## 2. How far the slats close

Create six **Number** helpers, from 0 to 100 with a step of 5:

| | Strong sun (summer) | Weak sun (winter) |
| --- | --- | --- |
| Light shading | `input_number.blinds_summer_min` | `input_number.blinds_winter_min` |
| Medium shading | `input_number.blinds_summer_mid` | `input_number.blinds_winter_mid` |
| Strong shading | `input_number.blinds_summer_max` | `input_number.blinds_winter_max` |

And two more, from 1 to 12, for the months the summer starts and ends: `input_number.blinds_summer_from` and
`input_number.blinds_summer_to`.

> In Home Assistant a tilt of 100 means open and 0 closed. Some blinds have it the other way round, or are open in the middle –
> try yours before you fill in the numbers.

## 3. Let Home Assistant decide

Create three helpers **Template → Sensor**.

**`blinds_season`** – summer or winter. Months over New Year work too, e.g. from 10 to 3:

```jinja
{% set from = states('input_number.blinds_summer_from') | int(6) %}
{% set to = states('input_number.blinds_summer_to') | int(9) %}
{% set m = now().month %}
{{ 'summer' if ((from <= m <= to) if from <= to else (m >= from or m <= to)) else 'winter' }}
```

**`blinds_shading_level`** – how much to shade. Put in your own azimuths, horizon, light sensor and limits:

```jinja
{% set azimuth = state_attr('sun.sun', 'azimuth') | float(0) %}
{% set height = state_attr('sun.sun', 'elevation') | float(0) %}
{% set lux = states('sensor.outdoor_illuminance') | float(0) %}
{% if not 195 <= azimuth <= 305 or height < 4 %}open
{% elif lux > 60000 %}max
{% elif lux > 40000 %}mid
{% elif lux > 20000 %}min
{% else %}open{% endif %}
```

**`blinds_target_tilt`** – the number from step 2 that belongs to it. The `100` is your blinds' open position:

```jinja
{% set level = states('sensor.blinds_shading_level') %}
{% set season = states('sensor.blinds_season') %}
{{ states('input_number.blinds_' ~ season ~ '_' ~ level) | int(100) if level in ['min', 'mid', 'max'] else 100 }}
```

## 4. Move the blinds

Create an automation named **Blinds auto**, choose **Edit in YAML** and paste:

```yaml
alias: Blinds auto
triggers:
  - trigger: state
    entity_id: sensor.blinds_target_tilt
    for: "00:10:00"          # a passing cloud doesn't move them
conditions:
  - condition: state
    entity_id: sun.sun
    state: above_horizon     # at night they stay as they are
actions:
  - action: cover.set_cover_tilt_position
    target:
      entity_id: cover.office
    data:
      tilt_position: "{{ states('sensor.blinds_target_tilt') | int(100) }}"
```

Blinds that only go up and down use `cover.set_cover_position` with `position` instead.

## 5. Switch it off for a while

Optional – without it the card is a plain on and off. Create three more helpers:

| Helper | Type | What for |
| --- | --- | --- |
| `input_select.blinds_auto_pause` | Dropdown | `1 hour`, `3 hours`, `Until tomorrow`, `Until a time`, `For good` |
| `input_datetime.blinds_auto_resume` | Date and time | When it comes back; the automation below fills it in |
| `input_datetime.blinds_auto_until` | Time | The time for *Until a time* |

The option with the word *time* gets a field for it on the card, so don't use that word in another one.

This automation works out when the blinds' automation comes back:

```yaml
alias: Blinds pause
triggers:
  - trigger: state
    entity_id: automation.blinds_auto
    to: "off"
  - trigger: state
    entity_id:
      - input_select.blinds_auto_pause
      - input_datetime.blinds_auto_until
conditions:
  - condition: state
    entity_id: automation.blinds_auto
    state: "off"
actions:
  - action: input_datetime.set_datetime
    target:
      entity_id: input_datetime.blinds_auto_resume
    data:
      datetime: >-
        {% set choice = states('input_select.blinds_auto_pause') %}
        {% set at = today_at(states('input_datetime.blinds_auto_until')) %}
        {% if choice == '1 hour' %}{% set back = now() + timedelta(hours=1) %}
        {% elif choice == '3 hours' %}{% set back = now() + timedelta(hours=3) %}
        {% elif choice == 'Until tomorrow' %}{% set back = today_at('06:00') + timedelta(days=1) %}
        {% elif choice == 'Until a time' %}{% set back = at if at > now() else at + timedelta(days=1) %}
        {% else %}{% set back = now().replace(year=2099) %}{% endif %}
        {{ back.strftime('%Y-%m-%d %H:%M:%S') }}
```

And this one switches it on again:

```yaml
alias: Blinds resume
triggers:
  - trigger: time
    at: input_datetime.blinds_auto_resume
actions:
  - action: automation.turn_on
    target:
      entity_id: automation.blinds_auto
  - action: automation.trigger       # catch up with the sun right away
    target:
      entity_id: automation.blinds_auto
    data:
      skip_condition: false
```

## 6. Put it on the dashboard

1. Add a panel, for example into a *Blinds* pop-up or into the [sidebar](sidebar.md) of the blind's card.
2. Add an **Automation switch**, **Sun and shading** and a **Value grid** into it, in this order.
3. In the value grid add two **Columns**: *Strong sun* with its two month helpers, and *Weak sun* without months. It is the rest
   of the year.
4. Add three **Rows**, each with its two numbers in the same order as the columns.

```yaml
type: custom:glass-panel
cards:
  - type: custom:glass-automation
    entity: automation.blinds_auto
    title: Blinds follow the sun
    pause_for: input_select.blinds_auto_pause
    resume_at: input_datetime.blinds_auto_resume
    pause_until: input_datetime.blinds_auto_until
  - type: custom:glass-sun-shading
    sun: sun.sun
    light: sensor.outdoor_illuminance
    shading: sensor.blinds_shading_level
    target_tilt: sensor.blinds_target_tilt
    azimuth_from: 195
    azimuth_to: 305
    horizon: 4
  - type: custom:glass-value-grid
    title: Slat tilt
    unit: "%"
    columns:
      - name: Strong sun
        icon: mdi:white-balance-sunny
        months_from: input_number.blinds_summer_from
        months_to: input_number.blinds_summer_to
      - name: Weak sun
        icon: mdi:weather-sunny-off
    rows:
      - name: Light
        entities: [input_number.blinds_summer_min, input_number.blinds_winter_min]
      - name: Medium
        entities: [input_number.blinds_summer_mid, input_number.blinds_winter_mid]
      - name: Strong
        entities: [input_number.blinds_summer_max, input_number.blinds_winter_max]
```

The azimuths on the card only draw the band on the compass. When you change them, change them in the template as well.

## When the blinds do something else

| What happens | Look at |
| --- | --- |
| **They never shade** | `sensor.blinds_shading_level` in **Developer tools → States**. If it is *open* in the sun, the limits in lux are too high for your sensor |
| **They close instead of opening** | Your blinds count the other way round: change the `100` in step 3 and the numbers |
| **They move all the time** | Make the 10 minutes in the automation longer |
| **They don't shade in the low sun** | The light sensor is behind a roof before the window is. Lower the limits, or let the direction alone decide: `min` instead of the last `open` |
| **They don't come back on** | `input_datetime.blinds_auto_resume` has to have both a date and a time |

## For something else than blinds

- The **automation switch** works with any automation, and with a plain switch: lights by motion, watering, heating.
- The **value grid** can have a column for any mode. Set **Current column by a state** to a sensor and give each column its
  **State**, e.g. `home` and `away`.

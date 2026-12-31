# Recipes: first steps

Short guides for Dashboard Studio, one thing at a time. Each takes a few minutes, and none needs YAML.

Open Dashboard Studio first: [Opening it](studio.md#opening-it). Everything here can be tried on the
[demo dashboard](demo.md) – most pictures are from its **House** layout – and nothing you do there reaches your
devices.

**Next:** [Putting it together](recipes-intermediate.md) · [For the whole house](recipes-advanced.md)

## How panels work

A dashboard is made of two things: **cards** show something, **panels** arrange them. Once panels are clear, the rest
of Dashboard Studio is too.

![A panel with eight cards picked: its cards on the right, its place in the structure on the left](images/recipes/panels.webp)

### Add your first panel and cards

1. Hover the preview and click a **+**. Pick **Panel**.
2. With the panel picked, click **+ Add card into this panel** and choose a card.
3. Add a few more. They appear on the right under **Cards in the panel** – drag them into the order you want.
4. Open the panel's **Layout** tab and pick how they stand: **Column** (under each other), **Line** (side by side) or
   **Grid** (rows and columns).
5. In a grid, drag a card's corner in the preview to make it wider or taller.

![The Layout tab of a panel](images/recipes/panel-layout.webp "phone")

### Why put a panel in a panel

One panel has one layout. The moment two parts of the screen need to be arranged differently, each gets a panel of its
own, and a panel around them says how the two stand beside each other.

The home page in the picture above is built like this:

```text
Panel                         a page: two cards side by side, no glass
├─ Panel                      left: the clock, the status, the player – under each other
└─ Panel                      right: the glass surface
   └─ Panel                   a grid of eight cards
      ├─ Thermostat
      ├─ Graph
      └─ …
```

A panel inside a panel is worth it when you want to:

| You want | How |
| --- | --- |
| Two parts arranged differently | A panel for each, both in a panel with the layout **Line** |
| One part wider than the other | The outer panel's **Column widths**: `2 1` is twice as wide, `300px 1` is fixed and the rest |
| Several pages on one screen | A panel per page, each shown for its dock button – see [A dock button: pop-up or page](#a-dock-button-pop-up-or-page) |
| To move or copy a whole part | Pick its panel: everything in it comes along |
| Another arrangement on a phone | The panel's layout can differ there, its cards stay the same |

### Visible and invisible panels

A panel doesn't have to be seen. In **Appearance**, set its material to **None (no glass)** and it only arranges. As a rule: **one
glass panel, everything around it and in it without glass**. Glass on glass looks muddy, and only panels blur what is
behind them – a few of them keep a wall tablet fast.

### Tips

- Lost among panels that are all called *Panel*? Double-click one in the structure and name it – *Home, right side*.
  Only Dashboard Studio shows the name.
- A click in the preview picks the card. To get to the panel around it, click it in the structure on the left.
- More on panels: [Panel](cards/panel.md) and [Layout](layout.md).

## Open a pop-up from a card

Tap a camera, and the Security pop-up opens. Any glass card can do this.

1. **Make the pop-up**, if you don't have it yet: in the structure find **Pop-ups**, click **New pop-up**, type its name
   and click **Create**. It opens over the preview, empty – fill it with **+** as any panel.
2. Click **Close the pop-up preview**.
3. Pick the card that should open it.
4. In its **Settings** open **Goes to a pop-up** and choose the pop-up.
5. **Opens on** picks the gesture: **Tap**, **Double tap** or **Press and hold**.

![Goes to a pop-up, in the settings of a camera](images/recipes/popup-link.webp "phone")

The card's own buttons keep working: a switch on the card still switches.

The name of a pop-up becomes its link: *Garden* is `#garden`. That link opens it from anywhere – a dock button, a menu,
a message.

```yaml
type: custom:glass-camera
cameras: [{ camera: camera.front_door }]
popup_link: "#security"
popup_opens: tap
```

> A pop-up marked *unused* in the structure has nothing that opens it. More: [Pop-up](cards/popup.md).

## Open a sidebar from a card

A sidebar is a small panel at the edge of the screen that belongs to one card: the weather tile opens the forecast, a
lamp its details. Use it for *more about this*, and a pop-up for a whole topic.

1. Pick the card and open **Sidebar** in its **Settings**.
2. **Opens the sidebar**: pick **Tap**, **Double tap** or **Press and hold**.
3. Click **Edit the sidebar**. It opens over the preview.
4. Add what goes in it: values, graphs, switches, buttons – or **Card** for any card at all.
5. **Back to the card** returns you.

![The Sidebar section](images/recipes/sidebar-opens.webp "phone")

![The weather tile's sidebar being edited: what can be added is on the right](images/recipes/sidebar.webp)

- **A pop-up and a sidebar on one card?** Give each its own gesture. On the same one the sidebar goes first.
- **Tile and Appliance** open theirs with their round button, and have their settings for it.
- More: [Sidebar](sidebar.md).

## A dock button: pop-up or page

A dock button doesn't have to open a pop-up. It can also switch the dashboard to another **page**, with nothing floating
over it.

| | Pop-up | Page |
| --- | --- | --- |
| **How it looks** | A window over the dashboard | The dashboard itself changes |
| **Good for** | A quick look: alerts, cameras, the calendar | Places you stay in: rooms, devices |
| **How to close it** | ✕, a tap beside it, or by itself | It has nothing to close – pick another button |

### A button that opens a pop-up

1. Hover the dock in the preview and click the **+** after its last button.
2. Type a name and click **Create** – you get a new pop-up and its button. Or pick a pop-up you already have in the list.

![Adding a page to the dock](images/recipes/dock-add.webp)

To change where a button leads, pick the dock, open **Buttons**, click the button and choose its **Link**.

![The settings of a dock button](images/recipes/dock-button.webp "phone")

### A button that opens a page

1. Pick the dock. Under **Pages without pop-ups** type a **Page group**, for example `page`.
2. Open **Buttons** and give each button a **Page id**: `home`, `lights`…
3. On the dashboard put a panel in the main area, without glass, and **a panel for each page** into it.
4. Pick the outer panel, open its **Cards** tab and click the first page's panel in the list.
5. Under **Visible when** click **+ Picked in a group** and fill in `page` = `home`. Do the same for the others.

![Visible when: the panel shows for the page home](images/recipes/visible-when.webp "phone")

Click the dock's buttons in the preview: the pages change. The structure shows *Only page = home* by each panel.

> **Visible when** works for cards and panels **in a panel**. That is why the pages sit in one outer panel.

### A pop-up turned into a page

Already have a pop-up and want it as a page? Pick it, open **Size** and choose **A page of the dashboard (no window)**.
Keep its dock button as it is. The dock needs a **Page group**, and there has to be at least one page made as above – the
new one opens in its place. This is how *Rooms* in the House demo works. More: [A page of the
dashboard](cards/popup.md#a-page-of-the-dashboard).

## Connect a calendar

The cards show the calendars Home Assistant has, so a calendar is connected there first.

### 1. Add it to Home Assistant

Go to **Settings → Devices & services → Add integration** and pick one:

| Integration | What for | Add events from the dashboard |
| --- | --- | --- |
| **Local calendar** | A calendar that lives only in Home Assistant. The fastest start | ✓, change and delete too |
| **Google Calendar** | The calendar you have in your phone. Home Assistant guides you through signing in | ✓, and delete |
| **Holiday** | Public holidays of your country | – |

Others work too, as long as they make an entity that starts with `calendar.`.

### 2. Show it on the dashboard

1. Click **+** and add the **Calendar** card.
2. Under **Calendars** add each calendar and give it a colour – its events carry it.
3. Set how many **days** ahead and how many events it shows.

![The Calendar card with two calendars](images/cards/calendar.webp)

### 3. Open the full calendar

A tap on the card opens the **full calendar** – a month, a week, a day – by itself. For a calendar of its own behind a
dock button, make a pop-up and put the **Full calendar** card in it.

![The full calendar in a pop-up, its settings on the right](images/recipes/calendars.webp)

- Leave its calendars empty and it shows every calendar Home Assistant has.
- Put holidays under **Days off**: they tint the day instead of filling it with an event.
- More: [Calendar](cards/calendar.md) and [Full calendar](cards/calendar-view.md).

## Add an event

Events are added in the **full calendar**. The small Calendar card only lists them – tap it to get there.

1. Open the full calendar.
2. Tap **+** at the top. Or tap the place where the event should be: a day in the month, a free time in the week.
3. Pick the **calendar** first: it decides who sees the event.
4. Fill in the name and when. If you like, also whether it repeats, where it is, and notes.
5. Save it. It is in Home Assistant at once, and in Google Calendar if you picked that one.

![Adding an event: its form, and a dashed outline where it will be](images/calendar-view/add.webp)

**To move an event**, tap it and drag it to another time. Its top and bottom handles change how long it takes.

![A picked event](images/calendar-view/pick.webp)

### There is no +, or an event can't be moved

What is possible depends on the calendar, not on the card:

| Calendar | Add | Change | Delete |
| --- | --- | --- | --- |
| Local calendar | ✓ | ✓ | ✓ |
| Google Calendar | ✓ | – | ✓ |
| Holiday, a calendar from a link | – | – | – |

With no calendar that takes events there is no **+**. Add a **Local calendar** and it appears.

> Want your home to **do** something at an event – heat before you come back? That is an automation: in Home Assistant pick
> the trigger **Calendar**. For a message on the dashboard, see
> [Messages from an automation](recipes-intermediate.md#messages-from-an-automation).

## Name and copy cards

### Name it first

A name makes a card easy to find when you copy. Double-click a card or a panel in the structure, or pick it and press
**F2**, type the name and press Enter.

![A name of a panel's own](images/studio/rename.webp)

It shows only in Dashboard Studio. The name people see on the dashboard is the card's own **Name**.

### From one dashboard to another

1. Open the dashboard the cards should go **to**.
2. Click **+** where you want them.
3. Under **From another dashboard** choose where they come from.
4. Tick the cards and panels and click **Add selected cards**.

![Cards of another dashboard, some of them ticked](images/studio/import.webp)

Or the other way round: pick a card, ⌘C (Ctrl+C), open the other dashboard in the same browser, pick the card it goes
after and ⌘V (Ctrl+V). Several cards at once: ⌘ / Ctrl + click each of them. A copy waits in your browser for a day.

### From dock to dock

**In one dashboard** drag the button in the preview from one dock to the other.

**To another dashboard:**

1. Pick the dock and open **Buttons**.
2. Click **⋮** at the button and pick **Copy** – or **Cut** to move it.
3. Open the other dashboard and pick its dock.
4. Under the list of buttons click **Paste**.

![Copying a button of the dock](images/recipes/dock-copy.webp "phone")

### What to check after

- **The pop-up.** The button or card is copied, not the pop-up it opens. Copy the pop-up too: in the other dashboard it
  is under **Pop-ups**.
- **Pages.** A button with a **Page id** works only in a dock with the same **Page group**.
- **Entities** stay as they were. Cards from the demo need your own devices.

All of it, with the shortcuts: [Working with cards](studio-cards.md).

## Pick theme colours

A theme is three colours that go together. Change it, and the docks, switches and bars change with it.

1. In the structure pick **Dashboard**, at the very top.
2. Open **Appearance → Theme colours**.
3. Pick a palette: **Lagoon**, **Harbour**, **Ember**, **Grove**, **Slate** or **Dune**.
4. To make your own, change any of the three colours. It becomes **Custom** and stays in the list.

![Theme colours in Dashboard Studio](images/appearance/theme.webp)

| Lagoon | Ember | Grove |
| --- | --- | --- |
| ![Lagoon](images/appearance/theme-lagoon.webp) | ![Ember](images/appearance/theme-ember.webp) | ![Grove](images/appearance/theme-grove.webp) |

**One card in another colour of the theme:** pick the card, open **Appearance** and choose one of the three under
**Theme** instead of a fixed colour. It then changes with the theme.

**A card didn't change?** It has a colour of its own. **Accent first**, under the theme colours, makes the theme win over
such colours on the whole dashboard.

More: [Theme colours](appearance.md#theme-colours). For scenes – the mood of the lights – see
[A pop-up with scenes](recipes-intermediate.md#a-pop-up-with-scenes).

## When something goes wrong

You can try things without fear: nothing changes on the dashboard until you save, and a save can be taken back.

### Take back a step

**↶** in the top bar, or ⌘Z (Ctrl+Z), as many times as you need. **↷** brings the step back. It works until you close
Dashboard Studio, and a removed card or a whole pop-up comes back too.

### Take back a save

1. Open [Dashboard Studio](studio.md#opening-it) with the dashboard.
2. Click the **clock with an arrow** next to **Close**. It asks which version it puts back, with its time.
3. Confirm. The dashboard is saved as it was before.

The last five versions of each dashboard are kept, **in the browser you saved from**. Another computer doesn't have them. When
you opened Dashboard Studio from a card's editor, it has **Done** instead: **Cancel** in Home Assistant's editor drops
everything.

### Someone else was editing too

Two people can work on one dashboard. When you save, Dashboard Studio puts both sets of changes together by itself. It asks
only if you both changed the same place:

![Two people changed the same card: Save mine or Load theirs](images/recipes/conflict.webp)

- **Save mine** – your version stays. Theirs is kept in your browser, so it can be put back.
- **Load theirs** – theirs stays and **your unsaved changes are lost**.
- **✕** – nothing is saved yet and you go on editing. Good for copying a card out before you decide.

### Common surprises

| What you see | Why, and what to do |
| --- | --- |
| **A card is gone** | It may only be hidden: [A card has disappeared](recipes-intermediate.md#a-card-has-disappeared) |
| **It looks different on the phone** | The phone has settings of its own. Switch to **Mobile**, pick the card and click **Remove the phone's settings** |
| **An update changed nothing** | The browser keeps the old files: [I updated, but nothing changed](faq.md#i-updated-but-nothing-changed) |
| **Save can't be clicked** | The dashboard is kept in a YAML file. Dashboard Studio can show it, not save it |
| **"Custom element doesn't exist"** | [The cards show this](faq.md#the-cards-show-custom-element-doesnt-exist) after an install or an update |

> Before a big rebuild make a backup of Home Assistant: **Settings → System → Backups**. It holds the dashboards, and unlike the
> versions in the browser it doesn't depend on one computer.

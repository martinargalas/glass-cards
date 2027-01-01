# Dashboard Studio

Dashboard Studio is the editor for glass dashboards: a full-screen window laid out like Home
Assistant's automation editor. [Try it live on the website](https://glass.argalas.org/#studio) –
it runs there on the demo home. **Videos:** [Glass Cards on YouTube](https://www.youtube.com/playlist?list=PLIpSbG71Ky3o) – the install,
Dashboard Studio and the cards, recorded live.

![Dashboard Studio](images/studio.webp)

```
┌───────────────┬──────────────────────────────┬────────────────────┐
│  Structure    │  Live preview                │  Settings          │
│               │                              │                    │
│  Header       │   (click a card to pick it,  │  of the picked     │
│  Left column  │    drag it to move it,       │  card or panel     │
│   ├ Weather   │    + to add one)             │                    │
│   └ Calendar  │                              │                    │
│  Main area    │                              │                    │
│   └ Panel     │                              │                    │
└───────────────┴──────────────────────────────┴────────────────────┘
```

## Opening it

| From | How |
| --- | --- |
| A glass dashboard's card editor | Edit the **Glass – dashboard** card. On screens 900 px and wider Dashboard Studio opens on its own; otherwise click **Open the large editor**. |
| Anywhere in Home Assistant | Add `?glass-studio` to the page's address. `?glass-studio=home` opens the dashboard at `/home`. |
| The browser console | `glassStudio()` |

Opened from the card editor, your changes go back to Home Assistant's dialog and its **Save**
saves them. Opened on its own (`?glass-studio`), Dashboard Studio picks the dashboard in its top bar
and saves straight to Home Assistant.

## The top bar

| | |
| --- | --- |
| The dashboard's name | Switches to another of your dashboards. With unsaved changes Dashboard Studio asks first. |
| **Mobile / Tablet / desktop** | Which layout the preview shows – the phone one or the one for wider screens |
| **Preview / Schematic** | The real cards, or a wireframe of the grid where you drag column widths and row heights |
| Light / dark | The studio's own colours: as Home Assistant, light or dark (kept in this browser). The dashboard keeps its own day / night. |
| Language | The studio's own language – the cards keep your profile's |
| Structure / Settings | Show or hide the side panels |
| `{ }` | A wide YAML editor next to the preview |
| ↶ ↷ | Undo and redo (⌘Z / Ctrl+Z, ⇧⌘Z) |
| Rename (the pencil beside the dashboard's name) | The name in the sidebar; administrators, dashboards not in YAML. The address stays, so links keep working. A demo the cards keep up to date becomes your own with your name; the demo called *newest* keeps its name, as the next version writes over it – you get a copy under your name instead. |
| **New dashboard** | The dashboards you can add, by their pictures, by day and at night: the [demos](demo.md) – **Rooms**, **House** and **Classic** – and **Glass home**, a glass dashboard built from your own areas; administrators. [Which one to pick](#a-new-dashboard) |
| **Save** | Saves. The clock-arrow button next to it undoes the last save. Opened from the card editor it reads **Done**: the card editor's **Save** saves. |

## A new dashboard

**New dashboard** in the top bar shows what you can start from. **Day** / **Night** shows the pictures at that time; a click
on **Add** puts the dashboard in your sidebar and opens it here. Your other dashboards stay as they are.

![New dashboard: three demos by their pictures, and one from your own rooms](images/studio/new-dashboard.webp)

| Pick | When you want | What you get |
| --- | --- | --- |
| **Rooms** | One room at a time, with many devices in each | The room picked in a dock at the bottom, devices in pictures |
| **House** | A picture on the wall first, the controls beside it | A photo of the house, or [the weather outside over it](live-weather.md), and the most used cards; the rest in pages and pop-ups |
| **Classic** | The whole home at a glance | A photo of every room on one page, the time and weather at the left |
| **Glass home** | Your own devices at once | A simple dashboard, a room card for each of your areas – [what it takes](install.md#a-dashboard-from-your-own-rooms) |
| From scratch | Only what you put there | An empty dashboard – [Your first glass dashboard](first-dashboard.md) |

- **The three demos run on a made-up home.** Nothing you do there reaches your devices, so add all of them and compare. What
  each has: [The demo dashboard](demo.md#three-layouts).
- **Keeping one of them?** Put your own devices in: [A demo made your own](recipes-advanced.md#a-demo-made-your-own).
- **Open it** instead of **Add** means you already have that one. Your changes in it are kept.
- **A phone needs no dashboard of its own.** Each of them has a layout for the phone too.
- **No New dashboard button?** Only administrators can add one.

## The preview

![Dashboard Studio editing the phone layout](images/studio-mobile.webp)

Above the preview:

- **Device** – real screen sizes: iPhone SE to iPhone 16 Pro Max, Galaxy S24, Pixel 8, Galaxy Tab,
  Nest Hub Max, iPad mini / iPad / iPad Pro, a laptop and Full HD – or a size of your own. Rotate
  turns a tablet to portrait.
- **Scale** – 25 % to 200 %; *Fit* fills the window. 100 % is the device's real size.
- **Glass** – on: the glass is drawn as on the device (slower to redraw). Off: a lighter
  stand-in while you arrange things.
- **Background** – the wallpaper behind the preview, as on the device.
- **Animations** – off: the preview holds still, no animations or transitions.
- **Lock cards** – on: the cards in the preview can't be operated (no hover, wheel or typing changes them); only the docks' buttons and the view switches react – handy while you arrange.
- **Day / night** – follow the dashboard's setting, or force day or night to tune the night look.
- **Weather as now** – with a [house that follows the weather](live-weather.md) in the background: the house in any weather, only here in the preview.

### When it doesn't fit the window

At a larger scale, or on a tall phone, part of the dashboard is out of view. Besides the scroll bars and the mouse wheel:

| | |
| --- | --- |
| **Drag the empty area** around the dashboard | The cursor turns into a hand there: drag to move the preview |
| **Hold Space and drag** | Anywhere, over the cards too – no card is picked or moved meanwhile |
| **The middle mouse button** | Drag anywhere |

On a touch screen, move it with a finger as any page.

## Picking, adding, moving

- **Pick** a card by clicking it in the preview or in the structure. Its settings open on the right.
- **Add** one with the **+** in the preview's gaps, or **+ Add card into this panel** in a panel's settings.
- **Move** it by dragging, in the preview or in the structure.

Picking several cards, names, copying to another dashboard and the keyboard shortcuts have a page of
their own: [Working with cards](studio-cards.md).

## The dashboard's settings

Pick **Dashboard** at the top of the structure:

- **Layout** – **Devices**: one layout for every screen, or automatic by width with the width under which the phone layout is used (700 px). **Screen layout**: which areas the screen has – the classic column on the left or right, a side column of full height, three columns, no side column, the main area only (as the rooms dashboard), or your own. **Sizes and spacing** – the columns' widths, the gaps, the margins. **[Folding panels](cards/dashboard.md#folding-panels)** – panels that fold away by their edge.
- **Appearance** – the look, the [theme colours](appearance.md#theme-colours), the wallpaper by day and at night, the materials of the whole dashboard.
- **Credits** – what the dashboard uses that isn't Glass Cards' own.

## Settings for the phone

Switch the preview to **Mobile** in the top bar. What you change then – a card's settings and look, its size in
the grid, an edge dragged in the preview, the order of cards – is used **only on the phone**. The tablet stays as
it was, and the phone keeps following the tablet in everything you haven't changed for it.

Above the settings, **Changes apply to** says so and can be switched:

- **Phone only** – how it starts each time you switch to Mobile. Under it is how many settings the phone has of its
  own, and *Remove the phone's settings*, which returns the card to the tablet's.
- **All screens** – the change is made for every screen. A setting the phone has of its own stays.

The same on all screens are the cards themselves (adding, removing, moving one to another panel), card sidebars,
and on the dashboard its devices, screen layout, motion, bottom bar and pop-ups. The schematic is drawn as
the phone has it too. The structure on the left lists the cards in the order of the larger screens: arrange a phone's order
in the preview, in the schematic, or with *Move up* / *Move down* in a card's menu.

In YAML these are the card's [`responsive.mobile`](layout.md#phones-tablets-and-computers) settings. The same switch
is in Home Assistant's own dialog of the dashboard card, under **Preview as**.

## Settings of a card

Glass cards have their settings in tabs:

- **Settings** – what it shows: entities, names, what a tap does, its size.
- **Appearance** – the material and colour of each part, the card's [background](appearance.md#card-backgrounds), fonts and icons, and the **night**
  look: switch to *At night* and whatever you change is used only at night.
- **Advanced** – the card's rarely changed options (only on cards that have some).
- **Credits** – only for a card that needs or wraps another card or integration (Bubble Card,
  apexcharts-card, WebRTC Camera).

Above the tabs, **Placement** sets **Shown on** (phone / tablet / computer) and when the card shows
(visibility conditions). Beside a [tabs card](cards/tabs.md) it also has **Shown in tab**: *All*, or the tab
the card belongs to. A card you add goes to the tab that is open; click a tab in the preview to open it.

Other cards (Home Assistant's, from the Marketplace) get Home Assistant's own editor here, or their YAML.

## A card's sidebar

Cards that open a [sidebar](sidebar.md) show *Edit the sidebar* in their settings and a *Sidebar*
branch under them in the tree. A chevron folds it away. Picking it opens the sidebar over the preview,
where it opens on the dashboard, and you edit it like the dashboard: hover, click, drag, “+” at a row's
edge. The inspector has the same tabs: **Settings** (Content, Window, Size, Layout, Behaviour),
**Appearance** (the window, cards and groups, buttons and chips) and **Advanced** (padding, alignment,
distance from the edges, corners). The whole page: [Sidebar](sidebar.md).

## Pop-ups

The structure has a **Pop-ups** section:

- **New pop-up** creates one; open it from a dock button, a room card or a menu with its `#link`. It is
  a [glass pop-up](cards/popup.md). Pop-ups made with
  [Bubble Card](https://github.com/Clooos/Bubble-Card) by [Clooos](https://github.com/Clooos) keep working – see
  [Glass pop-up or Bubble Card's?](cards/popup.md#glass-pop-up-or-bubble-cards)
- A glass pop-up with pages: each page is a branch of the tree (*Shown* on the one in the preview);
  a click on a page or one of its cards shows that page. A click on the pop-up's dock (its bottom
  menu) picks the pop-up with *Bottom menu* open.
- Click a pop-up to see it opened over the preview; **Close the pop-up preview** goes back.
- A click on a dock button in the preview (the side dock, the bottom bar) shows where it leads:
  the pop-up it opens (picked, its settings on the right), the dashboard itself (home), or the
  room of a grouped dock. A link to another dashboard is not followed – your edits would be lost.
- **Move a dock's button**: drag it in the preview – to another place in its dock, or to another dock (from
  the top one to the left one). A right click on it has *Copy*, *Cut*, *Paste after* and *Remove*; the same
  is in the **⋮** of the button in the dock's settings, with *Paste* under the list – also on another
  dashboard. The button keeps its icon, name, action and badge and looks as the others in its new
  dock (names or icons alone); a name or an icon it lacks there is taken from the pop-up it opens. One that switches the pages of its dock (a
  `group` and an `id`) works only in a dock of the same group, and a dock keeps at least one button. In a
  dock with more buttons than fit a drag scrolls it: use the menu there.
- A click on [tabs shown at a dock](cards/tabs.md#at-a-dock) switches the tab and opens the settings of their Tabs card.
- A pop-up that is [a page of the dashboard](cards/popup.md#a-page-of-the-dashboard) – its **Size** is *A page of the dashboard (no window)* – opens as that page: a click on its dock button picks it here and turns to it.
- **Pop-ups from another dashboard** keeps them in one place for several dashboards (a tablet
  and a phone dashboard sharing the same windows).
- Pop-ups no button opens are marked *unused*.
- Over a dock in the preview (left, right or at the bottom) the **+** sits after its last button:
  it adds a page – a new pop-up and its button in the dock – or a button for a pop-up there is
  that the dock has no button for yet. On a dock of rooms (one with a `group`) it adds a room. A dock
  has no "+" around it for cards.

Without pop-ups at all, [pages](layout.md#pages-without-pop-ups) switch what a panel shows.

## YAML

The `{ }` button opens a wide YAML editor of the picked item next to the preview. The preview
follows as you type; YAML that doesn't parse is not applied – the last valid version stays.
**Classic editor** (inside Home Assistant's dialog) goes back to Home Assistant's small editor.

## Saving safely

- Before saving, Dashboard Studio checks whether the dashboard was changed elsewhere since you opened
  it (another browser, another person). If it was, both sets of changes are put together and saved.
- If you both changed the same place, nothing is saved until you choose: **Save mine** keeps your
  version there (the other one is kept in your browser), **Load theirs** drops your unsaved changes.
- The version before each save is kept **in your browser** – **Undo the last save** puts it back.
- Dashboards kept in YAML files can be shown and explored, not saved.

# Working with cards

Adding, moving, naming and copying cards in [Dashboard Studio](studio.md) – one at a time or several
together, in one dashboard or from one to another.

![Three cards picked together in Dashboard Studio](images/studio/picked.webp)

| You want to | Do this |
| --- | --- |
| Copy a card in the dashboard | Pick it, ⌘C / Ctrl+C, pick the card it goes after, ⌘V / Ctrl+V |
| Copy several cards | ⌘ / Ctrl + click each of them, then copy |
| Copy a panel with everything in it | Pick the panel, then copy |
| Bring cards from another dashboard | **+** → **From another dashboard**, tick them, **Add selected cards** |
| Find a card again later | Give it a name with **Rename…** |

## Adding

Hover the preview – a **+** appears in every gap. Next to a card it offers *beside* (a new row) or
*above / below* (a new column). With a panel picked, there is also **+ Add card into this panel**.

The card picker searches glass cards, Home Assistant's cards and your community cards. **Other card
(YAML)** takes any card by its YAML.

## Moving and resizing

- **Drag** a card in the preview, the structure or the schematic. A line shows where it lands; a highlighted panel
  means *into* it. Near the window's edge the view scrolls.
- **From panel to panel** works the same way, and a whole panel can be dragged too.
- **Resize**: in a grid, drag a card's corner to span more columns or rows. In the **Schematic**, drag
  the lines between columns and rows. Double-click a line for the default.

## Picking several cards

| | |
| --- | --- |
| **⌘ / Ctrl + click** | Adds a card to the picked ones, or takes it out |
| **Shift + click** | Picks everything from the last picked card to this one, as the structure lists them |
| **Select** (above the structure) | A box at every card: each click ticks one – no keyboard needed. **Select** again, or Esc, ends it. |

The clicks work in the structure, the preview and the schematic. Cards and panels can be mixed: a picked panel takes all its
cards along, and a card picked inside it is not taken twice.

On the right you see which cards are picked, with **Copy**, **Cut**, **Duplicate** and **Remove** for
all of them. Drag any one of them and all move together, in their order. Each of these is one step for **Undo**.

## Naming cards and panels

A dashboard has many panels, and in a list they all read *Panel*. **Rename…** gives a card or a panel a name
only Dashboard Studio shows – *Room overview*, *Wall tablet, top row*. The dashboard itself doesn't change.

![The box for a name at the top of a panel's settings](images/studio/rename.webp)

- Double-click it in the structure, press F2, or use the pencil at the top of its settings.
- Enter saves the name, Esc leaves it as it was. An empty name takes it away.
- The name shows in the structure and in the list of cards when you copy from this dashboard. A copy keeps it.

It is not the card's own **Name**, which the dashboard shows. In YAML it is `studio_name`.

## Copying to another dashboard

There are two ways. Both add copies – the first dashboard stays as it is.

### From where the cards go

![Cards of another dashboard, some of them ticked](images/studio/import.webp)

1. Open the dashboard the cards should go to and click **+** where you want them.
2. Under **From another dashboard**, choose the dashboard they are in.
3. Tick cards and panels, then **Add selected cards**. A click on a card adds just that one.

### From where the cards are

1. Pick the cards and copy them. A message at the bottom says what was copied.
2. Open the other dashboard, in the same browser.
3. Pick the card they go after and paste – or pick a panel or an area and click **Paste**.

To move cards instead, **Cut** them, paste them, and save both dashboards.

### What to check after

- **Entities** stay those of the original. Cards from the [demo](demo.md) need your own devices.
- **Pop-ups**: when a card opens a pop-up this dashboard doesn't have, Dashboard Studio names it. Copy the pop-up
  too, or change what the tap does.
- **Rooms**: a card shown only for one room of a dock or [tabs](cards/tabs.md) would never show in a dashboard without
  that room, so it is shown always. Cards inside a copied panel keep their room – copy the dock or
  tabs too.

A copy is on its own from then on: changing it doesn't change the original.

## Copying only the look

**Copy card look** in the **⋮** menu takes the card's materials, colours, fonts and icons – no entities, no
texts – and **Paste look** puts them on another card. See [Copying a look](appearance.md#copying-a-look).

## What copying leaves behind

| Where | What stays |
| --- | --- |
| **Home Assistant** | Only the cards you save. The clipboard is not kept there, and a card's name goes with the card. |
| **Copied cards** | In your browser for a day, so you can paste them again. The **✕** next to **Paste** empties the clipboard at once. |
| **Cut cards** | In your browser until you paste them – it may be the only place they are in. |
| **Pictures** | Not copied: both cards use the same file. Delete it only when neither needs it. |
| **Versions for undoing a save** | The last five of each dashboard, in your browser. Those of a deleted dashboard go after a month. |

A clipboard past its day is removed the next time an editor opens.

## Keyboard shortcuts

On a Mac, use ⌘; on Windows and Linux, Ctrl. They work while you are not typing in a field.

**Cards** – the picked card, or all the picked ones

| | Mac | Windows, Linux |
| --- | --- | --- |
| Copy | ⌘C | Ctrl+C |
| Cut | ⌘X | Ctrl+X |
| Paste after the picked card | ⌘V | Ctrl+V |
| Duplicate | ⌘D | Ctrl+D |
| Remove | Delete | Del or Backspace |
| Rename (one card) | F2 | F2 |

**Picking**

| | Mac | Windows, Linux |
| --- | --- | --- |
| Add a card to the picked ones | ⌘ + click | Ctrl + click |
| Pick all between two cards | Shift + click | Shift + click |
| Clear several picked cards | Esc | Esc |

**The window**

| | Mac | Windows, Linux |
| --- | --- | --- |
| Undo | ⌘Z | Ctrl+Z |
| Redo | ⇧⌘Z | Ctrl+Shift+Z |
| Move the preview | Space + drag | Space + drag |
| Scroll the preview sideways | Shift + wheel | Shift + wheel |
| Cancel a drag in the preview, close a menu | Esc | Esc |

The **⋮** menu of a card has the same actions, and also **Move up**, **Move down**, **Paste into** (a panel) and, in a
panel with pages, **Start a new page here**.

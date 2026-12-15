# A picture of your device

A large [Tile](cards/tile.md) or [Appliance](cards/appliance.md) shows a picture of the device: the
device alone, cut out, standing on the tile's colour. This page is how to get such a picture,
clean it up and put it in Home Assistant.

![An air purifier on a large tile](images/cards/tile.webp)

- [What the card does with it](#what-the-card-does-with-it)
- [What a good picture looks like](#what-a-good-picture-looks-like)
- [1. Find a picture](#1-find-a-picture)
- [2. Cut it out and trim it](#2-cut-it-out-and-trim-it)
- [3. Or let an AI make it](#3-or-let-an-ai-make-it)
- [4. Put it in Home Assistant](#4-put-it-in-home-assistant)
- [Troubleshooting](#troubleshooting)

This is for the cut-out picture (`image_mode: cutout`, the default). A photo over the whole tile
(`image_mode: cover`, see [Photo](cards/tile.md#photo)) can be any photo – none of this is needed.

## What the card does with it

The card **does not cut out or trim** the picture. It takes the file as it is and fits it whole
(contain) into the room the tile leaves for it – about three quarters of the tile's width, and from
under the name down to the bar. So:

- **A background stays.** A white or grey background shows as a white or grey box on the tile.
  The picture needs a real transparent background.
- **Empty space round the device counts.** Transparent margins are part of the picture, so the
  device comes out smaller by as much. Trim them off.
- **The card adds its own shadow** – a soft one close round the device – and turns the picture
  grey while the device is off. A shadow in the picture itself shows twice and makes the device
  look as if it floats.
- **The device's outline is its alpha.** The `edge` effect (a light running round a computer) and
  the glass of the bar over it follow the picture's transparent edge. A clean edge looks better.

`image_scale` makes the device larger or smaller after that (`1.2` = a fifth larger), if it still
looks too small or too big on your tile.

## What a good picture looks like

| | |
| --- | --- |
| Format | **PNG or WebP with a transparent background** (JPG has no transparency) |
| Cut | trimmed tight to the device – no empty margin, or a few pixels at most |
| View | from the front, or a little from the side, as in a shop's product photo |
| Shadow | none – no floor shadow, no reflection |
| Size | 600–1000 px on the long side; under about 300 KB |
| Shape | any – a tall device fills the height, a wide one the width |

## 1. Find a picture

The quickest source is the maker's own product photo:

- the **maker's website** or press / media page (often a PNG already without a background),
- the product page in a **web shop** – pick the plain photo of the device alone on white,
- an image search for the exact model with *png* or *transparent* added.

A photo on white is fine – the next step removes the white. A picture already on a transparent
background still needs trimming if it has wide margins.

These pictures belong to their makers: use them on your own dashboard, don't share them on.

## 2. Cut it out and trim it

Two steps: remove the background, then trim the transparent margins. Any of these is free.

**Remove the background**

- A background remover in the browser – **remove.bg**, **Adobe Express** (*Remove background*),
  or **Photopea** (a free Photoshop-like editor): open the picture, remove the background,
  download as **PNG**. Free downloads are often smaller – 500 px or so is still enough.
- On a **Mac or iPhone**: open the photo, touch and hold (or right-click) the device and pick
  *Copy Subject*, or *Remove Background* in Preview's Tools menu. Paste or export as PNG.
- On **Windows 11**: Paint's *Remove background* button, then save as PNG.

**Trim the margins**

Many removers leave the canvas as big as the photo was. Trim it to the device:

1. Open the PNG in **Photopea** (photopea.com, nothing to install).
2. **Image › Trim…**, based on **Transparent pixels**, all four sides – OK.
3. If the picture is very large: **Image › Image Size…**, 1000 px on the long side.
4. **File › Export as › PNG** (or WebP).

Look at the edge closely: leftover bits of the background, a grey halo or a shadow under the
device – erase them (the eraser, or the remover's *Erase / Restore* brush) before you export.

## 3. Or let an AI make it

An image AI (ChatGPT, Gemini, Copilot…) can clean up a photo you have, or draw the device from
its name. Paste this, with your device in the first line:

```text
A product photo of [the exact device, e.g. "a Dyson Purifier Cool TP07, white and silver"],
alone, seen from the front, centred, filling the frame.
Transparent background (a real alpha channel, not a checkerboard pattern, not white).
No shadow, no floor, no reflection, no text, no logo watermark, no other objects.
Soft, even studio light; true colours and the real proportions of the device.
Square canvas, the device touching the edges as tightly as possible, a few pixels of margin at most.
Output: PNG, 1024 × 1024.
```

To clean up your own photo instead, attach it and start with *"Cut out the device in this photo and
make it a product shot:"*, then the lines above.

Check what comes back:

- Many AIs draw a grey-and-white **checkerboard** instead of real transparency. If the
  background doesn't vanish when you open the file, run it through a background remover (step 2).
- Even when the device fills the frame, trim it in Photopea (step 2) – an AI rarely trims tight.
- Make sure it still looks like *your* device: buttons, display and colour can drift.

## 4. Put it in Home Assistant

Files in Home Assistant's `www` folder (inside its configuration folder, next to
`configuration.yaml`) are served at `/local/`:

| The file | In the card |
| --- | --- |
| `config/www/devices/purifier.png` | `/local/devices/purifier.png` |

1. Copy the file there – with the **File editor** or **Studio Code Server** add-on (upload in
   its file list), the **Samba share**, or SSH. Make the `devices` folder if it isn't there.
2. If `www` didn't exist before, **restart Home Assistant** once so `/local/` starts working.
3. In **Dashboard Studio**, open the tile's (or appliance's) **Photo** section and type the
   path into **Picture**. Or in YAML:

```yaml
type: custom:glass-tile
entity: fan.living_room_purifier
size: large
image: /local/devices/purifier.png
```

An appliance the same way, with `view: tile`:

```yaml
type: custom:glass-appliance
view: tile
kind: vacuum
entity: vacuum.robot
size: large
image: /local/devices/vacuum.png
```

A picture from another website (`https://…`) works too, but keep it local: it then shows without
the internet, and the `edge` effect can only read the outline of a picture from Home Assistant
itself.

## Troubleshooting

- **A box round the device** – the background isn't transparent (a JPG, or a checkerboard drawn
  in). Remove the background (step 2) and save as PNG.
- **The device is small** – the picture has empty margins. Trim it (step 2), or set
  `image_scale: 1.2`.
- **Two shadows, or a dark patch under it** – a shadow in the picture. Erase it.
- **You changed the file and the tile still shows the old one** – the browser kept the old
  picture. Save it under a new name, or add `?v=2` to the path (`/local/devices/purifier.png?v=2`).
- **Nothing shows** – check the path: `/local/…`, not `/config/www/…`, and the name's capitals
  as they are on disk.

---

[Tile](cards/tile.md) · [Appliance](cards/appliance.md) · [All cards](README.md#the-cards)

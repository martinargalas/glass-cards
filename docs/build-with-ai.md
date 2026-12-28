# Build with AI

Describe your home and let an AI assistant put the dashboard together. You say what you want, it
finds your devices and writes the dashboard; you finish the details in [Dashboard Studio](studio.md).

## What you need

- **Glass Cards** in Home Assistant – see [Install](install.md).
- **An AI assistant that can use tools** – Claude Code, for example.
- **A connection to Home Assistant** – [HA-MCP](https://github.com/homeassistant-ai/ha-mcp), a community
  project. Its page has the steps for each assistant.

> The assistant gets the rights of the account you connect it with, so it can also switch devices and
> change automations. Make a [backup](https://www.home-assistant.io/common-tasks/general/#backups)
> first, and read what it asks to do before you allow it. The names and states of your devices are
> sent to the AI's provider.

## The first prompt

Give it the link to the guide written for assistants – it says how the cards fit together:

```text
Read https://raw.githubusercontent.com/martinargalas/glass-cards/main/llms.txt
and the reference it links to.

Then build a new Glass Cards dashboard called "Home AI" for my wall tablet.
Look at my areas and devices first. One room at a time, picked in a dock
at the bottom. Don't change my other dashboards and don't switch anything.
```

It makes a new dashboard; yours stay as they are.

## Then change it in plain words

One thing at a time works best:

- *Add the washing machine and the dishwasher to the kitchen.*
- *The thermostat should be the biggest card in the living room.*
- *Put the weather in a pop-up, opened from a dock on the left.*
- *On my phone show two cards side by side.*
- *Darker at night, with a different wallpaper.*

If something looks wrong, say what you see, or give it a screenshot.

## A whole dashboard in eleven prompts

These eleven messages built one dashboard, in this order. Change the rooms and devices to yours and send them
one at a time.

**1. A quick test**

```text
What's on in my house right now?
```

**2. The first version**

```text
Read https://raw.githubusercontent.com/martinargalas/glass-cards/main/llms.txt and the
reference it links to. Then make me a new Glass Cards dashboard called "Home AI" for the
iPad on my wall. Look at my rooms and devices first. One room at a time, I want to
switch rooms at the bottom. Do not touch my other dashboards and do not switch anything
on or off.
```

**3. The living room, described like furniture**

```text
Wow, that is a great start! But that's too many rooms for me. Keep the living room,
kitchen, bedroom and office at the bottom. Now the living room, I want to get that one
right first. Heating big on the left. Player at the top next to it. Under the player the
speaker and the air purifier. And a low row at the bottom: the weather, floor lamp, sofa
lamps and the front door camera. It all has to fit on one screen, you can drop the rest.
```

**4. Too vague: the AI has to guess**

```text
Can you make the living room a bit nicer?
```

**5. Going back**

```text
Hmm, I liked it better before. Put that back the way it was.
```

**6. The bedroom, with a layout named in the docs**

```text
Perfect, the living room is exactly what I wanted. Now the bedroom. I want the smaller
thermostat there, in the docs that layout is called stepper. Use the space for the
things I use there: the blinds, the bedside lamps and an alarm clock.
```

**7. A picture of your own device**

```text
The coffee machine in the picture isn't mine. I have a Breville Barista Express, the
steel one. Find a picture of it, cut it out without the background, and put it on the
card.
```

**8. Two more windows**

```text
Two more windows on the left, please. Devices: everything I have in one place, with
filters at the top, by type and by room. And Alerts: tell me when a window is open, when
the front door is unlocked, and when the dishwasher is done.
```

**9. The phone, with a screenshot**

```text
This is my iPhone. [screenshot] On the phone I want the front door camera at the very
top, and the weather at the bottom. Don't change anything on the iPad.
```

**10. After changes by hand**

```text
I moved a few things around myself in the editor, keep that. And swap the sofa lamps for
the robot vacuum.
```

**11. The night**

```text
I love that it goes dark by itself in the evening. At night I'd like a different
wallpaper though, the blue hills. Keep the day the way it is.
```

What makes them work: say where things go (left, next to, under, at the bottom), what you use in the room, and
what should stay the same.

## Finish it by hand

Moving a card or picking a colour is quicker in [Dashboard Studio](studio.md): open the dashboard and
add `?glass-studio` to its address. Tell the assistant when you have changed something, so that it reads
the dashboard again before its next change.

## Without a connection

An assistant in a chat can write the dashboard too. Give it the same link and a list of your entities.
Then make a new dashboard, open **Edit dashboard → ⋮ → Raw configuration editor** and paste what it wrote.

## Tips

- **It uses an option that doesn't exist** – ask it to read that card's page in the documentation again.
- **Tidy up first** – the dashboard follows your areas. Give each device its room and a name you'd say out loud, or ask:
  *Which of my devices don't have a room?*
- **A device is missing** – check that it has an area in Home Assistant, or give the assistant its entity id.
- **You want pictures of your devices** – tell the AI the exact models: *Find pictures of my oven and my coffee machine,
  cut them out and put them on the large cards.* Or do it yourself: [A picture of your device](device-pictures.md).
- **You want to try it first** – ask for `demo: true` on the dashboard: the cards show a made-up home.

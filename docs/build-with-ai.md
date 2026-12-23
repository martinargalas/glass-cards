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

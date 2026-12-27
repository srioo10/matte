# matte

Your AI redesigns your page three ways, on your own running page. You pick one, change what you like, and it ends up in your code.

![Three designs for the same page](demo/wall.png)

All three are the same plain page. Nothing in its HTML changed.

```
you      on matte, a plant shop with a voice of its own
agent    opens your page and hangs up three designs, one by one
you      tap one, swap the typeface, put the cards in a list, press Use this
agent    puts the CSS in your project, then checks the page against it
```

## Install

It works with any agent that speaks MCP. You need Node 20 or newer, nothing else.

```bash
git clone https://github.com/srioo10/matte
cd matte
```

Then, in that folder, run the line for your agent:

| Agent | Command |
|---|---|
| Claude Code | `claude plugin marketplace add srioo10/matte && claude plugin install matte@matte` |
| Codex | `codex mcp add matte -- node "$PWD/server.mjs"` |
| Gemini CLI | `gemini mcp add --scope user matte node "$PWD/server.mjs"` |
| Antigravity | `agy mcp add matte node "$PWD/server.mjs"` |
| opencode | `opencode mcp add --global matte -- node "$PWD/server.mjs"` |
| VS Code | `code --add-mcp "{\"name\":\"matte\",\"type\":\"stdio\",\"command\":\"node\",\"args\":[\"$PWD/server.mjs\"]}"` |

Cursor has no command for it. Put this in `~/.cursor/mcp.json`, with your own path. Most other agents take the same block in their own settings file:

```json
{ "mcpServers": { "matte": { "type": "stdio", "command": "node", "args": ["/path/to/matte/server.mjs"] } } }
```

I've run the ones for Claude Code, Antigravity and opencode. The others come from their docs.

In Claude Code that's all, you don't need the clone. Start a new session and say **"on matte"**. In every agent you can also talk like you always do: "make the pricing page less corporate", "why does this look off", "another layout for the cards".

## What's on the page

- **Designs.** Three from your AI, and quick sketches that matte makes itself in a second. Write what it should feel like and press **Draw it** for other ones, or press **More like this** under one you like.
- **Ideas.** matte reads about 40 modern sites as they look today, picks what's least like your page, and tries each one on it, wide and on a phone. What breaks something or looks AI-made is left out. It also says what your page is missing, like a headline that doesn't lead.
- **Edit.** Click anything and set it to the pixel: size, weight, line height, letters, padding, margin, corners, gap, colours. It shows the size and the contrast, for all of its kind or just that one. There's an 8px grid too.
- **Screens.** Laptop, tablet and phone next to each other, live.
- **Type.** 20 pairs of typefaces, shown with your own headline.
- **Colour.** 16 palettes, your own colours, or colours out of a photo. The photo never leaves the page.
- **Shape.** Bolder, roomier, rounder, warmer, darker, or by the number. Movement too.
- **Layout.** Click a part and see other ways to arrange it. The ones that would break never show up.
- **Unslop.** Finds what makes a page look AI-made, like gradient text, purple gradients, frosted glass and pills everywhere. Finds plain mistakes too, like pale text or a page too wide for a phone. Each one has a switch.
- **Comment.** Click anything and say what should change.
- **iPad.** Scan the code, then circle, cross out and write on your page with the Pencil.

Hold **Before** to see the page as it was. Ctrl Z takes a step back, Ctrl Shift Z does it again. **Use this** sends it all to your AI, or copies the finished CSS if you want to paste it yourself.

## Why the designs aren't slop

An AI left alone draws the same page every time. So matte does two things:

- **It deals the directions.** Each round your AI gets three out of 14, and none comes back until they run out. I got them by measuring real sites that people admire.
- **It measures every design before you see it.** A design goes back if it's only new colours on the same boxes, if it has AI habits, if text is hard to read, or if something gets cut off, overlaps or breaks on a phone.

It can't measure taste. That part is yours.

## Draw on it

Scan the code with an iPad on the same Wi-Fi and your running page is there. The Pencil draws, a finger scrolls. Your AI gets a picture with your ink on it and the exact element under every mark. Then the page reloads with your drawing faded on top, so you can see if it did what you meant.

Only a device with the code gets in, 8 wrong codes lock it, and it closes when the AI's program does. It's plain http, so use it on a Wi-Fi you trust.

## It won't break your page

- Your files stay as they are until your AI writes the code. matte shows the page through a small local server.
- It only opens pages on this computer, and other websites can't reach the panel.
- matte itself only fetches typefaces from Google Fonts, the modern sites it learns from (once a week, nothing about you or your page is sent), and a website if you name one.
- What you pick for a word like "cosy" is remembered, and the next time one of the designs goes that way. That's one file on your computer, `~/.local/share/matte/words.json`.

## How well it works

**Finding mistakes and changing layouts.** I planted 96 faults into nine pages matte had never seen. The goals were written down first, and it ran once:

| | goal | result |
|---|---|---|
| Finds the fault | 85% | **97%** |
| It's gone on the finished page | 95% | **100%** |
| Something else broke | at most 3% | **0%** |
| Layouts that hold from 390 to 1440 pixels | 98% | **100%, all 435** |

I planted them myself, so faults nobody thought of aren't in there.

**The designs.** They're new and have no such test yet. The version before let you pick from ready-made looks, and it only tied with telling an AI four times what you want, while I had aimed to beat that. That's one reason I replaced it. No real person has been in a test so far, and the iPad part has only seen a simulated Pencil.

The tests and everything that failed on the way are in [DESIGN.md](DESIGN.md).

```
node --test "tests/*test.mjs"     all tests, under a minute
node tests/faults.mjs page.html  plants faults into a page and sees if matte finds them
```

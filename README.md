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

- **Designs.** Three from your AI, and four that are ready in seconds, in the style of good modern sites. Write what it should feel like and press **Draw it** for other ones, or press **More like this** under one you like.
- **Do it for me.** One press, no questions. matte tries looks on your page, keeps the one that suits it best, rearranges the biggest part and fixes what looks AI-made. Not it? Press again.
- **Ideas.** matte reads about 40 modern sites as they look today and tries what it learned on your page, wide and on a phone. What breaks something is left out. It also says what your page is missing, like a headline that doesn't lead.
- **Change.** Click anything: bigger, bolder, more room, rounder, another colour. For all of its kind or just that one. The exact numbers are there too, folded away until you want them.
- **Comment.** Click anything and say what should change.
- **iPad.** Scan the code, then circle, cross out and write on your page with the Pencil.
- **More.** 20 pairs of typefaces, 16 palettes or colours out of a photo (it never leaves the page), shape, other layouts for a part, laptop, tablet and phone side by side, and **Unslop**: a switch for everything that makes a page look AI-made, plus plain mistakes like pale text.

Hold **Before** to see the page as it was. Ctrl Z takes a step back, Ctrl Shift Z does it again. **Use this** sends it all to your AI, or copies the finished CSS if you want to paste it yourself.

## Why the designs aren't slop

An AI left alone draws the same page every time. So matte does four things:

- **It deals the directions.** Each round your AI gets three out of 14, and none comes back until they run out. I got them by measuring real sites that people admire.
- **It shows your AI what good sites do this week.** Colours, corners and type of real pages, what most of them have in common, and what's rare. Rare is where a page can stand out.
- **It measures every design before you see it.** A design goes back if it's only new colours on the same boxes, if it has AI habits, if text is hard to read, or if something gets cut off, overlaps or breaks on a phone.
- **It shows your AI its own design.** A picture, wide and on a phone, with one question: would someone guess an AI made this? It gets one more go.

It can't measure taste. That part is yours.

## Draw on it

Scan the code with an iPad on the same Wi-Fi and your running page is there. The Pencil draws, a finger scrolls. Your AI gets a picture with your ink on it and the exact element under every mark. Then the page reloads with your drawing faded on top, so you can see if it did what you meant.

Only a device with the code gets in, 8 wrong codes lock it, and it closes when the AI's program does. It's plain http, so use it on a Wi-Fi you trust.

## It won't break your page

- Your files stay as they are until your AI writes the code. matte shows the page through a small local server.
- It only opens pages on this computer, and other websites can't reach the panel.
- matte itself only fetches typefaces from Google Fonts, the modern sites it learns from (once a week, nothing about you or your page is sent), and a website if you name one.
- Your AI gets pictures of the designs on your page, so whatever is on that page is in them.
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

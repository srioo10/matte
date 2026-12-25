# matte

You tell your AI "I want a matte finish on this page". It guesses, it isn't what you pictured, and you go around again.

matte puts six things you could mean on your own running page: three your AI made for it, three from matte's own list. You pick one, nudge it with a few sliders, and your AI gets the exact values. When the code is written, matte measures the page and says what doesn't match your pick.

```
you      make this feel like a cosy cabin
agent    opens your page with 6 looks on it
you      click the second one, colours of the third, corners a bit rounder
agent    puts that CSS in your project, then checks the page against it
```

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

In Claude Code that's all, you don't need the clone. Start a new session, say **"on matte"**, and your page opens with looks on it. In every agent you can also talk like you always do: "make the pricing page less corporate".

## What you can do on the page

- See the looks side by side, live, and switch between them.
- Press **Closer** and get six new ones around the one you picked. Tap the nearest, press it again, and you walk towards what you pictured. If you only like its colours, or its shape, type or space, say so and the rest stays as you had it. It takes a fifth of a second and asks no AI.
- **My colours**: set the page, cards, text or buttons to the exact colour you want. It stays that way in every round of Closer until you let go of it.
- **Start from a photo**: drop one on the page and get six looks out of it, then go Closer from there. The photo never leaves the page.
- **Movement and texture**: choose how buttons and cards answer to a hand (calm, springy or lively) and how much grain the page has. People who asked their system for less movement get none.
- Put the colours of one look on the shape of another.
- Make the page light or dark, whichever way the look came.
- Set strength, corners, space, heading size, weight, typeface, colour and hue.
- Change only one part of the page: click the part.
- Hold a button to see it as it was.
- Type what is still off, like "the button should be orange". Your AI puts your pick in and adds just that.
- Say "none of these" and write what you pictured. Your AI comes back with closer ones.

## Draw on it instead

Say "let me draw it" and the AI gives you an address and a 6-digit code. Open it on an iPad on the same Wi-Fi and your running page is there. The Pencil draws, a finger scrolls. Circle a button and write "red", cross out a price, draw an arrow, press Send.

The AI gets a picture of the page with your ink on it, and the exact element under every mark. When it's done the page reloads on the iPad with your drawing faded on top, so you can see if it did what you meant.

Only a device that typed the code gets in, 8 wrong codes lock it, and it closes when the AI's program does. It's plain http, so use it on a Wi-Fi you trust.

## Where the looks come from

Your AI brings them, written for the page you have open. You can also name something whose feel you like, and matte takes its colours, type and spacing, not its layout or its content:

- a website: "like stripe.com but warmer"
- a template or a project on your computer
- a design skill or a `DESIGN.md`

`find_templates` lists the ones you already have. If nobody brings a look, matte has 30 of its own and knows what 187 words like "premium", "airy" or "retro" usually mean.

## It learns your words

If "matte" means warm paper to you, warm paper comes first next time, as strong as you liked it and with your corners. That works for looks your AI made up too. It's one file on your computer, `~/.local/share/matte/words.json`.

## It won't break your page

- Your files stay as they are until your AI writes the code. matte shows the page through a small local server that adds the picker.
- It only opens pages on this computer, and other websites can't reach the picker.
- Its sliders never make text harder to read than 4.5:1, or than it was.
- The CSS it hands over is written to win against the rules your page already has, so what you saw is what you get.

## How well it works

I wrote the test and its goals down before I ran it, then ran it once. A second AI played the person: it had a picture in its head, asked for it in vague words, and we measured how close the page got.

| | goal | result |
|---|---|---|
| At least as close as four rounds of telling the AI | 21 of 30 requests | **12 of 30, missed** |
| Tokens, next to those four rounds | half or less | **48%** |
| Your look comes first the next time you use that word | 80% | **100%** |
| Notices a wrong value on the finished page | 95% | **97%** |
| Stays quiet when the page is right | 95% | **37%, missed** |

- **On average it's a tie.** matte ended 0.83 away from the picture, four rounds of prompting 0.84. Two rounds were just as good (0.78) and cost about the same as matte. So it's a nicer way to say what you mean, but I can't say it gets you closer.
- **The false alarms are fixed.** matte mixed up tabs and links that look alike. After the fix it stayed quiet on 79 of 80 pages it had never seen, and still caught all 80 wrong values.
- **Closer helps, but not because it's clever.** I've tested it four times, each time on new pages and requests. Six taps got 5%, 12%, 8% and in the last test 16% closer to the picture, in 27 of 30 cases. That last test still failed one of its four goals: the cards Closer picks did hardly better than random ones. What helps is the tapping, and being able to say what you like about a card.
- **No real person has done these tests yet**, and the iPad part has only seen a simulated Pencil.

The details are in [DESIGN.md](DESIGN.md).

```
node --test tests/test.mjs  the tests, about 10 seconds
node --test tests/pencil.test.mjs  drawing, with a simulated pencil
node tests/keeps.mjs 60     does it remember, and does the check catch wrong values
node tests/steer.mjs out.json 6  a made-up person taps their way to a picture
```

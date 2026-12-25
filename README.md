# matte

Make your page look good without knowing any design words.

![A page before and after Fix](demo/fix.png)

Your AI opens your own running page with a small bar under it. Four things to press:

- **Fix.** matte measures the page and puts right what's wrong with it, in plain words: "Hard to read", "Too crowded", "Two buttons compete", "Too wide for a phone". It's already done when you look. Tap one to take it back.
- **Look.** You said "a matte finish", or "like a cosy cabin". You see six things that could mean, on your page. Tap one, press **Closer** and walk towards what you pictured.
- **Layout.** Click a part of the page and see up to six other ways to arrange it. The ones that would break your page never show up.
- **Comment.** Click anything and say what should change. Your AI gets your words with the exact element.

Then you press **Use this**. Your AI gets the finished CSS, puts it in your project, and matte measures the page to make sure it's what you picked.

```
you      my page looks off, I don't know why
agent    opens it with 14 things already fixed
you      take one back, tap a look, put the cards in a list, press Use this
agent    puts that CSS in your project, then checks the page against it
```

Fix, Layout and Closer don't ask an AI anything. They work on the page itself, so they take about a second and cost nothing.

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

In Claude Code that's all, you don't need the clone. Start a new session, say **"on matte"**, and your page opens with looks on it. In every agent you can also talk like you always do: "make the pricing page less corporate", "why does this look off", "another layout for the cards".

## More you can do on the page

- **Hold a button** to see the page as it was. The arrow keys flip through looks and layouts.
- **Say what you like about a card**: only its colours, its shape, its type or its space. The rest stays as you had it.
- **Start from a photo**: drop one on the page and get six looks out of it. The photo never leaves the page.
- **Fine-tune** has the rest: exact colours for page, cards, text and buttons, light or dark, corners, space, headings, typeface, movement, texture, the colours of one look on the shape of another, or a look for only one part of the page.
- Type what's still missing, like "the button should be orange". Your AI puts your pick in and adds just that.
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
- A layout only starts at the width where it works. On smaller screens the page keeps its own.
- Its sliders never make text harder to read than 4.5:1, or than it was.
- The CSS it hands over is written to win against the rules your page already has, so what you saw is what you get.

## How well it works

**Fix and Layout.** I planted 96 faults into nine pages matte had never seen, one at a time. The goals were written down first, and it ran once:

| | goal | result |
|---|---|---|
| Finds the fault | 85% | **97%** |
| It's gone on the finished page | 95% | **100%** |
| Something else broke | at most 3% | **0%** |
| Layouts that hold from 390 to 1440 pixels | 98% | **100%, all 435** |

I planted them myself, so faults nobody thought of aren't in there.

**Look.** I wrote this test and its goals down before I ran it too, then ran it once. A second AI played the person: it had a picture in its head, asked for it in vague words, and we measured how close the page got.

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
node --test tests/test.mjs  the tests, about 30 seconds
node --test tests/pencil.test.mjs  drawing, with a simulated pencil
node tests/keeps.mjs 60     does it remember, and does the check catch wrong values
node tests/faults.mjs page.html  plants faults into a page and sees if Fix finds them
node tests/steer.mjs out.json 6  a made-up person taps their way to a picture
```

---
name: on
description: Opens matte's interface on the user's own page. Use it when they say "on matte", "matte on", "open matte", "start matte" or "use matte", with or without a wish such as "on matte, make it cosy". Also for "matte on the iPad".
---

They want to see matte now. Get their page open with designs on it, and don't ask anything you can find out yourself.

1. **Find the page.** Use the page they named. Otherwise look in this project:
   - a dev server that's already running for it: use its address, and the page they were working on
   - a project with a dev script: start that in the background and wait until it answers
   - plain HTML: the path of the file they were working on, or `index.html`

   If this folder has no page at all, say so and ask which page to open. That's the only question.
2. **Open it:** call `design_brief` with that page. `words` is their wish as they said it ("make it cosy"), or "a better design for this page" if they only said "on matte". The browser opens by itself. Give them the link in one short line.
   - They want one part arranged differently, or only its faults fixed: call `improve_page` instead, with `layout` true and `part` for a layout.
3. **Draw three designs.** The brief has the page's measurements and three directions. If you have a design skill (frontend-design and the like), read it first. Read the page's own markup and CSS once, then write each design as complete CSS and send it with `add_design` as soon as it's done. They're watching them appear, so don't save them up.
   - Change the composition, not only the colours. matte measures every design and turns down recolours, AI habits, unreadable text and anything that breaks on a phone. It says what to mend: mend that and send the whole design again.
   - When a design is up you get pictures of it. Look at them, and if it looks AI-made or forgettable, send a better one under the same name, once.
   - Decide everything yourself. They want to see designs, not answer questions.
4. **Call `wait_for_pick`,** again and again while they're choosing. It also comes back when they want other designs, want more like one of them, or drew something on their iPad. Do what it says, then wait again.
5. When they've picked, do what the answer says: copy the CSS file into the project's styles, add the font link, and call `check_page`.

If they mention an iPad, a tablet or a pencil: the page has a **Draw on iPad** button with a code to scan. If they only want to draw, call `let_them_draw`, give them the address and the code, then call `wait_for_drawing`.

If matte's tools aren't there, node is probably missing. Say that, and don't imitate matte by writing CSS.

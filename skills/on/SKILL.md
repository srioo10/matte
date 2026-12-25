---
name: on
description: Opens matte's interface on the user's own page. Use it when they say "on matte", "matte on", "open matte", "start matte" or "use matte", with or without a wish such as "on matte, make it cosy". Also for "matte on the iPad".
---

They want to see matte now. Get their page open with looks on it, and don't ask anything you can find out yourself.

1. **Find the page.** Use the page they named. Otherwise look in this project:
   - a dev server that's already running for it: use its address, and the page they were working on
   - a project with a dev script: start that in the background and wait until it answers
   - plain HTML: the path of the file they were working on, or `index.html`

   If this folder has no page at all, say so and ask which page to open. That's the only question.
2. **Read the page's code** for a moment: what it's for, its colours, its type.
3. **Open it:**
   - They said how it should feel ("make it cosy"): call `show_looks` with that page. `words` is their wish, as they said it. Bring 3 `looks` of your own that suit this page and differ clearly from each other.
   - They only said "on matte", or that it looks off: the same, with `words` "a better look for this page" and `start` "fix". Then they first see what matte has put right, and your looks are one tap away.
   - They want a part arranged differently: call `improve_page` with `layout` true, and `part` if you know which one they mean.
4. Give them the link in one short line. The browser opens by itself. Then call `wait_for_pick`, again and again while they're still choosing.
5. When they've picked, do what the answer says: copy the CSS file into the project's styles, and call `check_page`.

If they mention an iPad, a tablet or a pencil, call `let_them_draw` instead of `show_looks`. Give them the address and the code, then call `wait_for_drawing`.

If matte's tools aren't there, node is probably missing. Say that, and don't imitate matte by writing CSS.

# matte (working name)

You say "I want a matte finish on this page". The AI builds one guess, it's not what you pictured, and you go around again. Every round costs time and tokens, because the picture is in your head and the word isn't exact.

matte sits between you and the AI. It takes your words, puts six things they could mean **on your own running page**, lets you pick one and turn it up or down with your eyes, and hands the AI the exact design words and values. Afterwards it checks that the page really
came out like the one you picked. It's an MCP server, so any coding agent can call it.

## What's different

[Lingo](https://lingo.clawhard.com/) turns vague phrases into design words with sample pictures. [AI UI Picker](https://github.com/Lotin77/ai-ui-picker) has the AI build five versions of every component. Impeccable's live mode has the AI write variants into your code. What matte adds:

1. **Your page, not a sample.** The AI brings three looks written for the page you have open, matte adds three from its own list, which cost no tokens, and you see all six on it, running.
2. **It learns your words.** If "matte" means warm paper to you, that comes first next time, at the strength you liked.
3. **It checks the result.** After the AI has written the code, matte measures the page again and lists what doesn't match your pick.

## How it works

Everything is one small list of knobs: how flat, how colourful, how warm, how light, how much contrast, shadow, corners, borders, grain, glass, space, type. **A look is a setting of those knobs, and a word is a list of looks.** The page's own styles go in, the knobs turn them, new styles come out (`looks.mjs`).
Text is never allowed to become harder to read than 4.5:1, or than it was.

The page is shown through a small local proxy that adds the picker to it. Your files aren't touched. It only opens pages from this computer.

## Test, written 2026-12-24 before any result

30 vague requests on 3 different pages. For each, a model that knows nothing about matte's looks writes what one person pictures, as finished CSS. That stays hidden.

- **Without matte:** a coding model gets the request and the page's CSS and answers with CSS. The person says in one sentence what's still off, up to 4 rounds.
- **With matte:** the person picks the closest of the looks and a strength (weak, normal, strong), as someone would by eye. The same coding model gets matte's answer and writes the CSS once.

How close a result is gets measured on the page: colours, shadows, corners, borders, space and type against the hidden picture.

It passes if all hold:
1. With matte the result is at least as close as after all 4 rounds without it, in at least 70% of the cases.
2. It takes at most half the tokens.
3. When the same person says the same word again on another page, their look comes first in at least 80%.
4. `check` finds a wrong value that was slipped in on purpose in at least 95% of the cases, and stays quiet on a right page in at least 95%.

## What changed during practice (2026-12-24)

Practice on 8 of the 30 requests showed that matte's own list of looks was often no closer to the hidden picture than the page as it was. Plain prompting got closer. So the design changed, not the goal:
- The AI now brings the four looks itself, as CSS for that page or as knobs. The sliders work on top of either, and the colours of one look can go on the shape of another.
- There are sliders for weight and typeface now. The person in the test uses each slider once.
- The person in the test doesn't have perfect eyes anymore. What they see is off by about a tenth, so they sometimes pick the second best, like people do.
- The pictures and the person's sentences come from a different model family than the one that writes the code. In practice both came from the same model, which made it easy for plain prompting: it was guessing its own taste.
- A second round of practice, on 8 more requests, showed two things the sliders couldn't fix: all four looks being dark when the person pictured a light page, and small things only that person had in mind. So there is a switch for a light or dark page, and what the person types under the sliders goes to the AI as a few extra rules on top of the pick.
- The person's eyes are off by a random tenth, and on the same looks that luck alone spread one result from 0.65 to 0.91. So every case is played by 5 people with different eye errors and their average counts. Without matte nobody compares pages by eye, so that side has no such luck to average.

- On the 14 practice requests that shaped neither redesign, matte was at least as close in 9 (64%) for 52.5% of the tokens, so it missed both limits. The biggest waste was sending the finished CSS back to an agent that only has to copy a file. Now it gets the start of it and the file's place.
  By arithmetic on the old runs that saves about 240 tokens a request; no model has run with it yet.

The 30 practice requests are used up.

## The exam, written 2026-12-24 before any of it exists

30 new requests on 3 new pages (a restaurant booking, documentation, account settings), made with `EXAM=1 node tests/person.mjs prepare`. A model from one family (`mimo-v2.6-flash-free`) writes the pages, the requests, the pictures in the person's head and what the person says.
A model from another family (`deepseek-v4.1-flash-free`) is the coding model on both sides, with matte and without. Nobody changes a request, a page or a picture after seeing it, except a picture that isn't valid CSS, which gets written again before the run.

- Rules 1 and 2 above, with the same limits: at least as close as after all 4 rounds in 70% of the 30 cases (21), for at most half the tokens. `EXAM=1 node tests/person.mjs run`.
- Rules 3 and 4 with 60 words on the new pages, with other random choices than in practice: `EXAM=1 node tests/keeps.mjs 60`.
- A case where matte breaks counts as a loss. A case where the model gives no usable answer on either side is run again once, then it counts as a loss too.

It runs once. If the free quota ends in the middle, it waits and goes on with the same case. Whatever comes out goes in the README.

### Changed before the run, 2026-12-24

None of the exam's pages, requests or pictures exist yet, and the limits above stay as they are.

- **Other models.** The two free ones answer about once a day by now. `gpt-6-luna` writes the pages, the requests, the pictures and what the person says. `gemma-4-31b-it` writes the code on both sides. Both go through private Kaggle benchmark tasks. They are still two different families.
- **An empty answer** is asked again up to three times inside the case, on both sides. A case that still has none is run again once, then it counts as a loss.
- **Five people per case.** The person's eye is off by a random tenth, so with matte each case is played by 5 people with different errors, and their average distance and average tokens count. Without matte nobody compares pages by eye, so that side is one run.
- **The person also types what is still off** after using the controls, once, with the same question as on the other side. Those tokens count.
- **Six looks instead of four.** The AI makes three and matte adds three from its list. This was tried without a model, on the looks and pictures saved from practice (30 requests, 2 people each): the distance after picking and adjusting went from 0.617 to 0.564, 95% range of the change -0.10 to -0.01. Most of that comes from a few requests where all four looks were far off. The number of requests matte would win stayed about the same (16 or 17 of 30), and with looks from a third model there was no change (0.565 and 0.568). It stays because it's never worse and the AI has one look less to write.

Also tried on the same saved runs and left out, because none of them brought more wins: controls for contrast, warmth, lightness, shadow, lines and texture, a colour picker for page, boxes, text and buttons, asking the person what they see before making the looks, and three other texts for the last step. With perfect eyes the colour picker helps (0.494 to 0.436), with eyes that are off by a tenth it doesn't.

### Changed before the run, 2026-12-25

Still none of the exam's pages, requests or pictures exist, and the limits stay.

- **The last step shows no CSS any more.** The AI got the first rules of the finished file and thought about the rest for 2,000 to 3,800 tokens, to write an answer of about 100. On 8 saved practice prompts, leaving them out took the step from 5,132 to 3,468 tokens, and all 8 still put the file in.
- **Practice after that, 9 requests:** at least as close as four rounds in 7, for 45% of the tokens. The same three requests were run with the old wording too: 0.602 from the picture before, 0.627 after, for 53% and 46% of the tokens. The AI now corrects what the person says a little less well, and I took that for the tokens.

## The exam's result, 2026-12-25

It ran once. All 30 requests got an answer on both sides, so none had to be run again. The runs are in `results/exam.json`, `exam_person.txt` and `exam_keeps.txt`.

| Rule | Needed | Got |
|---|---|---|
| 1. At least as close as after four rounds | 21 of 30 | 12 of 30 (40%, 95% range 25% to 58%), missed |
| 2. Tokens | at most 50% | 48% (276,026 against 576,649), passed |
| 3. The same look comes first for the same word | 80% | 60 of 60, passed |
| 4. Finds a wrong value | 95% | 58 of 60, passed |
| 4. Quiet on a right page | 95% | 22 of 60, missed |

Average distance from the picture, and average tokens for one request:

| | distance | tokens |
|---|---|---|
| 1 round | 1.112 | 3,900 |
| 2 rounds | 0.784 | 8,719 |
| 3 rounds | 0.805 | 13,863 |
| 4 rounds | 0.843 | 19,222 |
| matte | 0.827 | 9,201 |

- matte minus four rounds is -0.016, 95% range -0.157 to 0.108, so there is no measurable difference in either direction.
- Two rounds of plain prompting cost about the same as matte and ended about as close. Practice didn't show that, because I only compared with round four there.
- The last step, where the AI puts in what the person typed, takes 4,118 of the 9,201 tokens and didn't help: 0.813 before it, 0.827 after. That is the first thing to change.
- The closest look matte could have offered was 0.721 away on average. The person mostly found it, so better looks matter more than better sliders.

### Fixed after the exam

Rule 4 failed because the check mixed up elements that look alike, such as tabs and links in a list, and because one kind of selector matched nothing. After the fix, on 4 new pages neither the exam nor practice had used (80 cases), it was quiet on 79 of 80 right pages (25 before the fix) and found 80 of 80 wrong values (76 before). On the exam's own pages it now gets 60 of 60 for both, but those pages were known by then, so that doesn't count as passing.

## Closer, 2026-12-25

The exam said better looks matter more than better sliders. So now you tap the look nearest to your picture and get six new ones around it.

How it works: matte imagines 1,600 pictures you could have in mind, put together from the looks on the table and from `pictures.json`, 272 pictures that Claude Sonnet wrote once for all kinds of requests (none of the test's). A tap makes the pictures that are nearer to another card unlikely. The next six cards are the ones that together come closest to what's left, and most of them change one thing about the look you have. `tests/steer.mjs` plays a made-up person whose eyes are 10% off.

Distance to the picture, on requests that were used to build it:

| | start | after 6 taps |
|---|---|---|
| whole looks, no library | 0.769 | 0.797 |
| whole looks, with the library | 0.769 | 0.681 |
| one thing at a time | 0.769 | 0.655 |
| the same, with imagined pictures nearer to the tapped look | 0.769 | 0.640 |
| 8 other requests that already started close | 0.609 | 0.626 |

- With eyes that are never off, the last two rows end at 0.582 and 0.552. So near the goal it's the person who can't tell small differences apart, and that's what Back is for.
- With every knob set exactly right the distance would still be about 0.50, because knobs can't make everything a picture has.
- The settings differ by about 0.02 from run to run, so the last two rows of settings are not clearly different from each other.

## Start from a photo, 2026-12-25

`photo.mjs` looks at the photo on 120 by 120 dots. It finds up to nine colours, starting far apart so that a small bright thing isn't lost, and measures how light and how busy the photo is. A calm photo gives round corners and soft shadows, a busy one sharp corners and lines. That makes six looks, about 0.3 s after dropping it, and Closer goes on from there. Text gets at least 7:1 against the page and the cards. That was checked on 300 made-up photos and looked at on four real ones.

The test for it found a bug that had been there all along: a background longer than 150 characters was cut off in the finished CSS, and everything after it was lost. Every look with a glow had that. Fixed.

## Movement and texture, 2026-12-25

`movement()` in `looks.mjs` writes plain CSS for the buttons and cards matte found on the page. It uses `translate` and `scale` on their own, so transforms the page already has keep working, and all of it sits inside `prefers-reduced-motion: no-preference`. What you try on the page is the same CSS you get at the end. Both choices stay when you press Closer or tap another look. From 1180 px wide the controls sit in two columns, so the panel covers less of the page.

## The test of Closer, written 2026-12-25 before any of it exists

The numbers above come from requests Closer was built on. This is the test on new ones.

- `node tests/closer.mjs prepare` makes 30 new requests, 3 new pages (a band, a clinic, a job board) and one hidden picture for each request. Gemini writes all of that, because the picture library in matte is Claude's. Claude Sonnet then writes the first looks from matte's own tool description, without seeing the picture.
- `node tests/closer.mjs run`: two made-up people for each request, with eyes that are 10% off. They pick the nearest of the first looks, with the colour and strength controls, and then tap six times.
- Control: the same people get six random pictures from the library each time.

It passes if all three hold:

1. After six taps the mean distance is at least 10% lower than at the start.
2. At least 20 of the 30 requests end closer than they started (mean of the two people).
3. The mean distance is at least 0.03 lower than with random cards.

It runs once, with the settings that are in `steer.mjs` now. A request that crashes is run again once, and counts as not closer if it crashes again. The result goes here, whatever it is.

### The result, 2026-12-25: failed

It ran once and nothing crashed. The runs are in `results/closer_result.json`.

| Rule | Needed | Got | |
|---|---|---|---|
| 1. closer after six taps | 10% | 5.1% (0.733 to 0.696) | failed |
| 2. requests that end closer | 20 of 30 | 21 of 30 | passed |
| 3. better than random cards | 0.03 | 0.024 (0.720 with random cards) | failed |

So Closer helps a little, and much less than practice said (17%). Nearly all of it comes from the first two taps (0.733, 0.720, 0.697), after that it stands still.

Part of the reason is that there was little to win: with every knob set exactly right the distance would have been 0.644 here, and 0.50 in practice. Closer got 0.037 of those 0.089. What the knobs can't follow is mostly spacing (0.141 of the 0.644) and the background colours (0.105). These 30 requests are practice from now on.

## After the failed test, 2026-12-25

Looking at where the distance was left, on the 30 requests that are practice now, turned up four faults and one wrong guess of mine:

- **Plain sections were invisible to matte.** Something without a background, a border or text of its own was skipped, so its padding never moved, and margins were never touched anywhere. Most of the spacing sat there, and not in boxes that have none, as I had guessed. Now "more room" reaches sections and margins. Side gutters, list indents, automatic margins and table columns stay as they are.
- **Closer redrew what a card didn't change.** The AI's own shadow, corners and lines were replaced by matte's at every tap. Now they stay until a card really differs in them.
- **Shadows were read too deep**, so a small one came back three times as big.
- **On one of matte's own looks, space, title size and weight started from the page again** instead of from the look.
- **The parts of the page were sorted while the last look was already on it.** Now that happens before any look touches it.

| on practice requests | before | after |
|---|---|---|
| start | 0.733 | 0.724 |
| after six taps | 0.696 | 0.639 |
| the same with random cards | 0.720 | 0.714 |
| with every knob set exactly right | 0.644 | 0.545 |

I also fitted how much each difference counts on 1,080 cards. On pages it hadn't seen that ranked cards no better than the weights I had set by hand (0.935 against 0.936), so those stay.

## The second test of Closer, written 2026-12-25 before it exists

Everything is as in the first one, the three limits too: at least 10% closer after six taps, at least 20 of 30 requests closer, at least 0.03 better than random cards. New are the 30 requests, the 3 pages (a recipe, a conference, a library account) and the pictures. `node tests/closer.mjs prepare closer2`, then `run closer2`, once, with the code of the commit that adds this text. The result goes here, whatever it is.

### The result, 2026-12-25: passed

It ran once and nothing crashed. The runs are in `results/closer2_result.json`.

| Rule | Needed | Got | |
|---|---|---|---|
| 1. closer after six taps | 10% | 12.0% (0.663 to 0.584) | passed |
| 2. requests that end closer | 20 of 30 | 23 of 30 | passed |
| 3. better than random cards | 0.03 | 0.043 (0.627 with random cards) | passed |

By tap: 0.663, 0.628, 0.622, 0.614, 0.598, 0.591, 0.584. It no longer stands still after two taps. With every knob set exactly right it would have been 0.428, so Closer got 0.079 of the 0.235 there was to win. The knobs aren't the limit any more, finding the right setting in six taps is. The people in this test are made up, with eyes that are 10% off. These 30 requests are practice from now on.

## Taking one thing from a card, 2026-12-25

A tap used to mean "I like all of this", which is rarely true. Now, after a tap, you can say what you like: all of it, or only the colours, shape, type or space. The rest stays as you had it, and Closer learns from exactly that choice.

The first three rounds now also deal bolder cards. A card is picked for the best thing you could take from it, even if the rest of it is wrong. After that the cards are judged whole again, because fine steps matter more by then.

Measured in the browser on the 90 requests of the earlier tests, two runs each, six taps, eyes that are 10% off:

| | first practice set | second test's set | exam set | all |
|---|---|---|---|---|
| whole cards only | 11.8% | 12.0% | 17.6% | 14.0% |
| say what you like | 14.7% | 12.5% | 20.8% | 16.2% |
| and bold cards first | 17.5% | 17.0% | 20.3% | 18.3% |

These are practice numbers: I chose the settings while looking at these requests. The result that counts is still the second test's 12.0%, until there is a third test with new requests.

## The third test of Closer, written 2026-12-25 before it exists

This one is about saying what you like. Everything is made as before: 30 new requests, 3 new pages (a community garden, an online course, a bookshop order), hidden pictures by Gemini, first looks by Claude Sonnet, two made-up people with eyes that are 10% off, six taps. A tap is now one card and what you like about it.

It passes if all four hold:

1. After six taps the mean distance is at least 14% lower than at the start.
2. At least 22 of the 30 requests end closer.
3. It is at least 0.015 better than random cards, where you can also say what you like. That's a harder control than before: on practice requests such random cards already end 13% to 17% closer than the start, and Closer's lead was 0.029.
4. It is at least 0.015 better than Closer as it was, with whole cards only.

`node tests/closer.mjs prepare closer3`, then `run closer3`, once, with the code of the commit that adds this text. A request that crashes is run again once, and counts as not closer if it crashes again. The result goes here, whatever it is.

### The result, 2026-12-25: failed

It ran once and nothing crashed. The runs are in `results/closer3_result.json`.

| Rule | Needed | Got | |
|---|---|---|---|
| 1. closer after six taps | 14% | 8.1% (0.602 to 0.554) | failed |
| 2. requests that end closer | 22 of 30 | 19 of 30 | failed |
| 3. better than random cards | 0.015 | 0.003 (0.557 with random cards) | failed |
| 4. better than whole cards only | 0.015 | 0.019 (0.573 with whole cards) | passed |

By tap: 0.602, 0.579, 0.567, 0.557, 0.546, 0.553, 0.554.

Saying what you like helps. Closer's own choice of cards doesn't, once you can say that: it is quicker for the first four taps and then random cards catch up. The 18.3% in practice was too good, because I had picked the settings on those requests.

There was also less to win than before. The first looks started nearer (0.602, against 0.663 in the second test), and with every knob set exactly right it would still have been 0.510. So the bigger part of the distance is now in what the knobs can't do at all. These 30 requests are practice from now on.

## Repainting only what changed, 2026-12-26

Setting colours by hand on a page made things worse, which can't be right when the colours are the right ones. Three bugs were behind it:

- Going on from a look the AI had written, matte repainted the whole page in its own scheme. Wearing the very same look again already cost 0.02. Now it moves only the colours that changed, and shades that belong to them move along. Wearing the same look costs exactly 0.
- A light card on a dark page was taken for a dark block and got the wrong text colour.
- The average colour of a gradient or a pattern was a guess. Now it's worked out properly: on 90 backgrounds the median error against the real pixels went from 7.6 to 0.3.

The third one also sits in what I measure with, so numbers from here on can't be compared with the ones above. On all 120 practice requests, two people each, six taps:

| | start | after six taps | |
|---|---|---|---|
| before | 0.672 | 0.569 | 15.3% closer |
| now | 0.673 | 0.556 | 17.4% closer |
| now, with random cards | 0.673 | 0.590 | 12.4% closer |

This is practice, on requests I worked with. It isn't a fourth test.

### Colours you set yourself

Four colour pickers in the panel. What you set is held as you picked it, not measured again: with a gradient on top the visible colour is a little lighter, and measuring it each round made the page drift. Closer puts your colours into every idea it still has, so all six cards have them. In the simulation above, setting page and cards by hand cost two of the six taps and ended at 0.579 against 0.556 with six taps, so it's there for when you know the colour, not as a faster way.

## The fourth test of Closer, written 2026-12-26 before it exists

Everything as in the third test, with 30 new requests and 3 new pages (a museum exhibition, a bicycle repair shop, a weekend trip). The code is the one with the repaint bugs fixed. The same four things have to hold: at least 14% closer after six taps, at least 22 of 30 end closer, at least 0.015 better than random cards, and at least 0.015 better than whole cards only.

`node tests/closer.mjs prepare closer4`, then `run closer4`, once, with the code of the commit that adds this text. A request that crashes is run again once, and counts as not closer if it crashes again. The result goes here, whatever it is.

**The result, run once on 2026-12-26: it failed, one of the four things didn't hold.**

| | goal | result |
|---|---|---|
| Closer after six taps | 14% | **15.9%** (0.567 to 0.477) |
| Requests that end closer | 22 of 30 | **27 of 30** |
| Better than random cards | 0.015 | **0.007, missed** |
| Better than whole cards only | 0.015 | **0.031** |

The walk itself works: people get closer in 9 of 10 cases, and saying what you like about a card is worth twice what I asked for. What doesn't show is that Closer chooses its cards well. Random ones get 14.6% closer, nearly the same. The best the knobs can do at all here is 0.416, so six taps get about 60% of the way there. The rest of the distance is in what the knobs can't change, like the arrangement of things. That's where the next work goes, not into choosing cards.

## Fix, Layout and Comment, 2026-12-26

matte asked people to know what they want. Someone who has never designed anything doesn't, and the panel had 14 controls and covered half the page. So the bar now starts with four words: **Fix, Look, Layout, Comment**, and the controls wait behind "Fine-tune".

What others do, read on 2026-12-26 in their own docs: [Impeccable](https://github.com/pbakaus/impeccable) (live mode) lets you click an element, and an AI writes three variants into your code. [Design and Refine](https://github.com/0xdesign/design-plugin) has an AI build five versions of a component on a page of its own. Live Canvas and [Agentation](https://github.com/benjitaylor/agentation) let you click an element and leave a comment for the AI. All of them need an AI for every version, a dev server or a change to your code before you see one, and you have to tell them what's wrong.

- **Fix** (`faults.mjs`) measures 15 things and puts them right on the spot, in plain words: contrast, text size, line length, line height, crowded boxes, small buttons, two buttons that compete, a headline that belongs to the wrong text or doesn't lead, long centred text, too many sizes, corners that don't match, stretched pictures, boxes that nearly touch, and pages wider than a phone. A fix that would break something is dropped, one that doesn't fit a phone stays off phones, and it measures again after fixing.
- **Layout** (`arrange.mjs`) works out other arrangements from what's in a part: a line, a set of alike things, two halves or a stack. Each is tried on a hidden copy at five widths. What sticks out, overlaps, gets cut off, squeezed or empty isn't shown. Below the width where it stops working the page keeps its own layout.
- **Comment** gives the AI your words with the exact element.

### The test, written before it ran

`node tests/faults.mjs` on 9 pages that this part has never seen (from the second, third and fourth Closer tests). It plants up to 15 faults into each, one at a time, where the page has a place for them. A second way of looking (where the letters are, not where the boxes are) judges if something broke, at 1440, 1130, 900, 760 and 390 pixels. matte itself never tries 1130, 900 and 760.

1. At least 85% of the planted faults are found.
2. At least 95% of those are gone on the finished page.
3. At most 3% of the finished pages have words that overlap, get cut off, or a page that scrolls sideways, where they didn't before.
4. At least 98% of all layouts offered, for every part of every page, are whole at all five widths.

Once, with the code of the commit that adds this text. The result goes here, whatever it is. It says nothing about taste: whether a page is nicer afterwards only people can say.

**The result, run once on 2026-12-26: all four hold.**

| | goal | result |
|---|---|---|
| Planted faults found | 85% | **93 of 96, 97%** |
| Gone on the finished page | 95% | **93 of 93** |
| Finished pages that broke | at most 3% | **0 of 93** |
| Layouts whole at all five widths | 98% | **435 of 435** |

What this doesn't show: I planted the faults myself and knew what matte looks for, so a fault nobody thought of isn't in here. The pages are small and were made by an AI. And nobody has judged yet if the pages look better.

The three misses were one bug: in a narrow column a good fix was dropped, because the rule for "too narrow to read" was the strict one made for layouts. Changed after the test. A second run on the same pages found all 96, broke none, and all 425 layouts held, but by then I knew the pages, so the table keeps the first run.

Also changed afterwards, from looking at it: a click on one card now means its whole row, small cards count as cards and not as a line of links, and the previews zoom in on the part and wear the fixes.

## A new panel, and designs instead of looks, 2026-12-27

The first real use, on a real app, went badly. The looks were "templates", look and layout felt like the same thing, nothing was suggested, and the panel itself was ugly. All of it was true: a look only changed colours, corners and type on the same boxes. So the main thing changed.

- **`design_brief` and `add_design`.** The AI writes whole designs for this page, composition first. It gets the page's measurements and three directions from `taste.mjs`. A session doesn't repeat a direction until fewer than three are left.
- **`judge.js`** looks at each design in a hidden copy of the page, wide and at 390 pixels. It turns a design down if less than 30% of the things moved, if less than half the text changed its typeface, if the biggest text is less than 1.7 times the usual, or if anything is hidden, cut off, overlapping, squeezed or hard to read. It says what to mend.
- **`unslop.js`** names seven AI habits and takes them off, next to the 15 faults Fix already knew.
- **`panel.js`** is the new panel. **Closer is gone**, with "none of these", strength, texture and the look for one part. Its four tests and the first exam stay above, their code is in git (last in commit 1e14b5c). What it did well, walking on from something you like, is now "More like this", where the AI draws.
- Pages with many `!important` rules get a design that says it too. Without that half of it didn't show.

The limits (30%, half, 1.7) are my judgement from drawing on two pages, not from a test. The planted faults ran again on three of the practice pages with the new panel: 31 of 31 found, gone, and nothing else broke. That's practice, the exam's numbers are the ones further up.

**Ideas, and a gap in the gate, later on 2026-12-27.** After picking a design everything was still done by hand. The first version of **Ideas** went through matte's own list, and the user said no: matte has to find them itself. Now `modern()` in `borrow.mjs` reads the live CSS of 39 sites for ground, accent, corners, lines, shadows and kind of type (42 were tried: one refused, one was too slow, one had no accent to take) and keeps it for a week. Only the list of addresses is mine. Each idea is the site least like the page and least like the ideas already up, with a free typeface of the same kind. It's tried in the hidden copy at 390 and 1280 pixels and dropped if a word splits, text or a field's hint gets faint, something is cut off or an AI habit appears. Two more come from the page's own numbers (headline against text, room in the boxes), and up to two are layouts. Without a network matte's own colour sets stand in. The distance that decides "least like" is my judgement, not tested on people.

The gate had also passed a design whose menu was squashed to a sliver on a phone, because it only looked for things cut off sideways. It looks at height now. That design was one of the three practice ones for Mirsad.

**Fewer buttons, better eyes, the evening of 2026-12-27.** The user found the pixel panel confusing, so **Change** talks in plain words and keeps the numbers folded away, and the rarer tools moved under **More**. **Do it for me** first picked whatever was furthest from the page, which was a near-black site every time. Now it keeps light pages light, stays away from purple, and counts faint text and leftover AI habits against a look.

The brief now has what good sites look like this week and what's rare among them, and the AI gets a picture of every design it wrote (`picture.js`, the painter the iPad part already had). I ran it once for real: Sonnet, a copy of a real database app, three designs in about three minutes for $0.81. That run found two gaps. A better version of a design was refused as "too close" to the one it replaces, and a headline still in the page's old typeface got through. Both are fixed and tested, but I haven't repeated the real run since, and nobody but me has judged the designs.

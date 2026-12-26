// Words -> looks -> knobs -> styles. Runs in the browser and in node, and touches nothing outside.

// ---------- colour: rgb in, OKLCH inside ----------
export const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(x => x.endsWith('%') ? parseFloat(x) / 100 : +x); return { r, g, b, a }; };
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => 255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
export const toLch = ({ r, g, b, a }) => {
  const [R, G, B] = [r, g, b].map(lin), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b2 = .0259040371 * l + .7827717662 * m - .808675766 * s; return { l: .2104542553 * l + .793617785 * m - .0040720468 * s, c: Math.hypot(A, b2), h: (Math.atan2(b2, A) * 180 / Math.PI + 360) % 360, a };
};
const raw = ({ l, c, h }) => {
  const A = c * Math.cos(h * Math.PI / 180), B = c * Math.sin(h * Math.PI / 180), L = (l + .3963377774 * A + .2158037573 * B) ** 3, M = (l - .1055613458 * A - .0638541728 * B) ** 3, S = (l - .0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S];
};
export const toRgb = x => { let c = x.c; while (c > .002 && raw({ ...x, c }).some(v => v < -.001 || v > 1.001)) c *= .92; const [r, g, b] = raw({ ...x, c }).map(v => Math.round(gam(v))); return { r, g, b, a: x.a ?? 1 }; };
export const css = ({ r, g, b, a = 1 }) => a >= .999 ? '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+a.toFixed(3)})`;
const lum = ({ r, g, b }) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const over = (top, under) => top.a >= 1 ? top : { r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 };

// ---------- the knobs. These values change nothing. ----------
export const NOTHING = { flat: 0, chroma: 1, light: 0, warm: 0, contrast: 1, dark: 0, shadow: 'keep', depth: 0, round: null, border: null, grain: 0, wash: null, glass: 0, space: 1, size: 1, weight: 0, tracking: 0, bold: null, font: null, text: null, accent: null, page: null, card: null, ink: null, main: null, band: null, block: null, soft: null, link: null, line: null };
/** The knobs that are about colour. The picker can take these from one look and the rest from another. */
export const COLOURS = ['page', 'card', 'ink', 'main', 'band', 'block', 'soft', 'link', 'line', 'wash', 'accent', 'chroma', 'warm', 'dark', 'light', 'contrast'];
export const KNOBS = {
  page: 'colour of the page, #hex', card: 'colour of cards and boxes, #hex', ink: 'colour of the text, #hex', main: 'colour of buttons and links, #hex', band: 'colour of header and footer bars, #hex', block: 'colour of code boxes and other dark boxes, #hex', soft: 'colour of quiet text, #hex', link: 'colour of links if not that of buttons, #hex', line: 'colour of lines, #hex',
  flat: 'gradients, gloss and shadows taken out, 0 to 1', chroma: 'how colourful, 1 is as it was, 0 is grey', light: 'surfaces lighter or darker, -0.2 to 0.2', warm: 'whites and greys towards cream (1) or cool blue (-1)', contrast: 'text against its background, 1 is as it was',
  dark: '1 turns a light page dark, -1 a dark page light, not needed with page and ink', shadow: 'soft, hard, glow, none or keep', depth: 'how strong that shadow is, 0 to 1', round: 'corner radius in px', border: 'border width in px', grain: 'fine paper texture, 0 to 1', wash: 'light behind the page: fade (top to bottom), glow (soft light in the corners), lines (fine lines), dots or none', glass: 'see-through blurred surfaces, 0 to 1',
  space: 'padding and gaps, 1 is as it was', size: 'headings, 1 is as it was', weight: 'headings and buttons bolder or lighter, -300 to 300', tracking: 'heading letter spacing in em', bold: 'exact weight of the headings, 100 to 900', font: 'typeface of the headings: serif, sans, mono, round, grotesk, or the name of a Google Font', text: 'typeface of everything else, the same choices', accent: 'accent hue in degrees or null' };
export const MONO = /mono|consol|courier|menlo/i;
export const FONTS = { sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', serif: 'Charter, "Iowan Old Style", "Palatino Linotype", Georgia, serif', mono: 'ui-monospace, "JetBrains Mono", Menlo, monospace', round: 'ui-rounded, "SF Pro Rounded", Nunito, Quicksand, sans-serif', grotesk: '"Helvetica Neue", Helvetica, Arial, sans-serif' };

/** A typeface by its name, with something to fall back on. */
export const family = f => `"${f.replace(/"/g, '')}", ${/mono/i.test(f) ? 'ui-monospace, monospace' : /serif|gloock|newsreader|literata|bodoni|caslon|slab|playfair|lora|garamond/i.test(f) ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
const faceOf = f => FONTS[f] || (/^[A-Z][\w ]+$/.test(f || '') ? family(f) : null);

// ---------- looks: [name, the design words, what you see, knobs] ----------
const L = (name, terms, see, k) => ({ name, terms, see, k });
export const LOOKS = {
  flatmatte: L('Flat matte', 'flat fills, no gradients, no elevation, reduced chroma', 'Nothing shines. Plain, slightly muted colour with no shadows.', { flat: 1, chroma: .72, shadow: 'none', contrast: .96 }),
  paper: L('Paper matte', 'warm off-white surfaces, fine grain, hairline borders, no elevation', 'Like good uncoated paper: warm, a little texture, thin lines.', { flat: 1, chroma: .62, warm: .8, light: -.015, shadow: 'none', border: 1, grain: .55, contrast: .97 }),
  softtouch: L('Soft-touch matte', 'large diffuse low-opacity shadows, rounded corners, low-contrast surfaces', 'Like a rubbery phone case: soft edges and very gentle shadows.', { flat: .9, chroma: .8, light: -.02, shadow: 'soft', depth: .45, round: 16, contrast: .95 }),
  charcoal: L('Dark matte', 'charcoal surfaces, muted accents, tonal elevation, no glow', 'Dark and quiet, like black anodised metal.', { flat: 1, dark: 1, chroma: .65, shadow: 'none', grain: .25 }),
  glossy: L('Glossy', 'top highlight, vertical gradient, crisp shadow, higher chroma', 'Shiny, with light on the top edge.', { flat: -1, chroma: 1.25, shadow: 'soft', depth: .8, round: 12 }),
  glass: L('Frosted glass', 'translucent surfaces, backdrop blur, light inner border', 'You can see the page blurred through the cards.', { glass: .8, shadow: 'soft', depth: .5, round: 18, border: 1 }),
  luxe: L('Quiet luxury', 'serif headings, generous white space, near-monochrome, hairlines', 'Lots of air, elegant type and almost no colour.', { flat: 1, chroma: .35, warm: .35, shadow: 'none', round: 0, border: 1, space: 1.45, size: 1.15, weight: -200, font: 'serif' }),
  darkluxe: L('Dark luxury', 'near-black surfaces, warm neutral text, serif headings, wide spacing', 'Black and calm, like a watch brand.', { flat: 1, dark: 1, chroma: .4, warm: .5, shadow: 'none', round: 2, border: 1, space: 1.35, size: 1.12, weight: -200, font: 'serif' }),
  crisp: L('Crisp and precise', 'tight tracking, 1px borders, small radius, neutral surfaces, subtle shadow', 'Sharp and exact, like a good developer tool.', { flat: .8, chroma: .85, shadow: 'soft', depth: .18, round: 6, border: 1, tracking: -.02, contrast: 1.08 }),
  polished: L('Polished product', 'layered soft shadows, consistent 12px radius, one accent, comfortable spacing', 'Tidy, finished and friendly.', { shadow: 'soft', depth: .55, round: 12, space: 1.15, tracking: -.015, contrast: 1.05 }),
  bold: L('Bold type', 'heavy oversized headings, tight tracking, high contrast', 'Big, heavy headlines that you see first.', { size: 1.4, weight: 300, tracking: -.035, contrast: 1.15 }),
  vivid: L('Vivid colour', 'higher chroma accents, stronger contrast', 'The same page with the colour turned up.', { chroma: 1.55, contrast: 1.08 }),
  brutal: L('Neo-brutalist', 'thick dark borders, hard offset shadows, square corners, flat bright colour', 'Thick black lines and hard shadows, loud on purpose.', { flat: 1, chroma: 1.4, shadow: 'hard', depth: 1, round: 0, border: 3, weight: 300, contrast: 1.2 }),
  lifted: L('Lifted', 'stronger elevation on cards and buttons, wider spacing', 'Cards and buttons stand off the page.', { shadow: 'soft', depth: 1, round: 14, space: 1.1, chroma: 1.12 }),
  airy: L('Airy', 'generous white space, no dividers, light type', 'More room around everything.', { flat: .6, space: 1.6, shadow: 'none', border: 0, weight: -100 }),
  swiss: L('Swiss', 'grotesk type, strict spacing, black on white, one accent, no decoration', 'Black, white, strict and very clear.', { flat: 1, chroma: .9, shadow: 'none', round: 0, border: 0, size: 1.25, weight: 200, tracking: -.03, contrast: 1.2, font: 'grotesk' }),
  quiet: L('Quiet', 'low chroma, softer contrast, fewer borders and shadows', 'The same page with everything turned down.', { flat: .8, chroma: .55, shadow: 'none', border: 0, contrast: .92, weight: -100 }),
  mono: L('Monochrome', 'greyscale with contrast doing the work', 'No colour at all.', { flat: 1, chroma: 0, contrast: 1.1, shadow: 'none' }),
  compact: L('Compact', 'reduced padding, smaller headings, hairline dividers', 'More on the screen, less empty space.', { space: .68, size: .86, border: 1, shadow: 'none', round: 6 }),
  friendly: L('Friendly and round', 'large radius, rounded type, soft shadows, warm neutrals', 'Round, soft and cheerful.', { round: 22, font: 'round', shadow: 'soft', depth: .45, warm: .35, chroma: 1.12, space: 1.12 }),
  clay: L('Soft clay', 'large radius, inner and outer soft shadow, pastel fills', 'Puffy, like modelling clay.', { flat: .4, round: 26, shadow: 'clay', depth: .8, chroma: .85, light: .02, space: 1.12 }),
  warmth: L('Warm and cosy', 'cream surfaces, warm greys, soft radius', 'Cream instead of white, softer greys.', { warm: 1, chroma: .92, round: 12, shadow: 'soft', depth: .25 }),
  cool: L('Cool and clean', 'cool neutrals, thin borders, light surfaces', 'A slight blue in the greys, clean and calm.', { warm: -.8, light: .01, shadow: 'none', border: 1, round: 8 }),
  midnight: L('Midnight', 'dark blue-grey surfaces, clear accents, soft contrast', 'Dark with a hint of blue.', { dark: 1, warm: -1, flat: .7, shadow: 'none', border: 1, chroma: 1.05 }),
  trueblack: L('True black', 'black surfaces, high-contrast text, hairline borders', 'Black background, bright text.', { dark: 1, light: -.12, flat: 1, shadow: 'none', border: 1, contrast: 1.15 }),
  neon: L('Neon glow', 'dark surfaces, saturated accents, coloured glow', 'Dark with glowing colour.', { dark: 1, chroma: 1.6, shadow: 'glow', depth: .9, warm: -.5 }),
  terminal: L('Terminal', 'monospace type, square corners, thin borders, dark surfaces', 'Like a well set up terminal.', { dark: 1, font: 'mono', round: 0, border: 1, shadow: 'none', flat: 1, chroma: .9 }),
  editorial: L('Editorial', 'large serif headings, narrow accents, generous leading', 'Reads like a magazine.', { flat: 1, font: 'serif', size: 1.45, tracking: -.02, shadow: 'none', round: 0, space: 1.3, warm: .25, chroma: .8 }),
  retro: L('Retro print', 'warm paper, muted inks, hard offset shadow, visible grain', 'An old printed poster.', { warm: 1, chroma: .85, flat: 1, shadow: 'hard', depth: .6, border: 2, round: 4, grain: .8 }),
  pastel: L('Pastel', 'light low-chroma fills, soft contrast, rounded', 'Milky, light colours.', { chroma: .6, light: .03, round: 16, contrast: .95, shadow: 'soft', depth: .2 }),
};
// ---------- words: what people say, and what it can mean ----------
const W = (words, looks) => words.split('|').map(w => [w, looks.split(' ')]);
export const WORDS = Object.fromEntries([
  ...W('matte|mat|matt|non glossy|not shiny|less shiny|muted finish', 'paper flatmatte softtouch charcoal'), ...W('glossy|shiny|gloss|reflective|sleek shine', 'glossy glass lifted vivid'), ...W('glass|glassy|frosted|transparent|see through|translucent|apple like', 'glass softtouch midnight polished'),
  ...W('premium|expensive|luxury|luxurious|high end|classy|elegant|sophisticated|rich', 'luxe darkluxe crisp editorial'), ...W('cheap|unprofessional|amateur|ugly|generic|looks ai|boring template', 'crisp polished luxe editorial'), ...W('professional|corporate|serious|trustworthy|business', 'crisp polished cool swiss'),
  ...W('pop|stand out|punchy|bold|eye catching|striking|wow|loud|strong', 'bold vivid lifted brutal'), ...W('boring|dull|bland|plain|flat|lifeless|dead', 'vivid bold lifted editorial'), ...W('clean|cleaner|tidy|neat|fresh', 'airy crisp cool swiss'), ...W('minimal|minimalist|simple|simpler|less is more', 'airy swiss quiet mono'),
  ...W('busy|cluttered|noisy|messy|crowded|too much|overwhelming', 'quiet airy swiss mono'), ...W('modern|contemporary|up to date|current|outdated|old|dated', 'crisp polished swiss glass'), ...W('sleek|slick|smooth|refined|sharp', 'crisp midnight softtouch swiss'), ...W('soft|softer|gentle|delicate', 'softtouch pastel friendly quiet'),
  ...W('friendly|playful|fun|cute|cheerful|approachable|kids', 'friendly clay pastel vivid'), ...W('warm|cosy|cozy|homely|inviting|human', 'warmth paper friendly retro'), ...W('cold|cool|clinical|icy', 'cool swiss midnight mono'), ...W('dark|dark mode|night|black', 'charcoal midnight trueblack darkluxe'),
  ...W('bright|brighter|light|lighter|airy|open|spacious|breathe|breathing room|white space|cramped|tight', 'airy pastel cool luxe'), ...W('compact|dense|smaller|less space|more on screen|fit more', 'compact crisp quiet swiss'), ...W('futuristic|techy|tech|cyber|cyberpunk|sci fi|hacker|gaming', 'neon terminal midnight glass'),
  ...W('retro|vintage|nostalgic|90s|80s|old school', 'retro brutal terminal paper'), ...W('calm|calmer|relaxing|peaceful|zen|quiet|subtle|less loud|toned down|muted', 'quiet pastel warmth paper'), ...W('3d|depth|floating|lifted|tactile|physical', 'lifted clay softtouch brutal'),
  ...W('magazine|editorial|story|artsy|artistic|creative', 'editorial brutal retro luxe'), ...W('colorful|colourful|vibrant|vivid|energetic|lively|youthful', 'vivid friendly brutal neon'), ...W('raw|edgy|brutalist|rebellious|different|unique', 'brutal terminal swiss retro'), ...W('metal|metallic|industrial|concrete', 'charcoal crisp mono terminal'), ...W('paper|natural|organic|earthy|handmade|craft', 'paper warmth retro editorial'),
]);
const tidy = t => ' ' + t.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const NOT = /\b(?:not|no|less|isnt|isn t|never|without|avoid|too|dont|stop)\s+(?:\w+\s+){0,2}$/;
const PLAIN = new Set('a an and are as at be bit but can could do for from give go has have i im in into is it its just kind like little look looks looking make makes me more my of on or page pages please really section see should site so some something style styled than that the their them theme there this to up us very vibe vibes want was way we website with would you feel feels feeling finish app button buttons header whole bring get'.split(' '));
/** The words in a request that say something about the look, for requests that no word in the list fits. */
export const telling = text => [...new Set(tidy(text).trim().split(' ').filter(w => w.length > 2 && !PLAIN.has(w)))].slice(0, 4);
/** What the words can mean: up to `n` looks, the best first. `learned` is what this person picked before. Words nobody knows are left to the agent. */
export function meaning(text, learned = {}, n = 4) {
  const t = tidy(text), mine = Object.keys(learned.words || {}).filter(w => !Object.hasOwn(WORDS, w) && t.includes(` ${w} `)), known = { ...LOOKS, ...(learned.looks || {}) }, found = Object.keys(WORDS).filter(w => t.includes(` ${w} `)).filter((w, _, all) => !all.some(o => o !== w && ` ${o} `.includes(` ${w} `) )), score = {}, FIX = /^(boring|dull|bland|plain|flat|lifeless|dead|cheap|unprofessional|amateur|ugly|generic|looks ai|busy|cluttered|noisy|messy|crowded|too much|overwhelming|outdated|old|dated|cramped|tight|non glossy|not shiny|less shiny|less)/;
  const wanted = found.filter(w => FIX.test(w) || !NOT.test(t.slice(0, t.indexOf(` ${w} `) + 1))), off = found.filter(w => !wanted.includes(w));
  for (const w of wanted) WORDS[w].forEach((id, i) => score[id] = (score[id] || 0) + 4 - i);
  for (const w of off) WORDS[w].slice(0, 3).forEach(id => score[id] = (score[id] || 0) - 5);
  if (off.length && !wanted.length) for (const id of ['quiet', 'crisp', 'airy', 'paper']) score[id] = (score[id] || 0) + 2;
  for (const w of [...wanted, ...mine]) for (const [id, times] of Object.entries(learned.words?.[w]?.looks || {})) if (known[id]) score[id] = (score[id] || 0) + 6 * Math.min(times, 3);
  return { words: [...wanted, ...mine], not: off, looks: Object.entries(score).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]) };
}
/** Looks to fill up with when the words name fewer than there is room for: far apart from each other, and none that the person said no to. */
export const others = ({ not = [] }, had = []) => ['warmth', 'crisp', 'friendly', 'luxe', 'charcoal', 'pastel'].filter(id => !had.includes(id) && !not.some(w => WORDS[w]?.slice(0, 3).includes(id)));

// ---------- light behind the page ----------
/** The page's background picture for a wash: `bg`, `main` and `ink` in OKLCH, as they are now. */
export function wash(kind, { bg, main, ink }) {
  if (!kind || kind === 'none') return 'none'; const dark = bg.l < .5, tint = main || ink, c = (x, a) => css(toRgb({ ...x, a })), from = bg.c > .012 ? bg : tint, hue = { l: dark ? .5 : .82, c: Math.min(.1, Math.max(.045, tint.c * .8)), h: from.h }, side = { ...hue, h: tint.h }, lift = { ...bg, l: Math.min(1, bg.l + (dark ? .05 : .025)) }, sink = { l: Math.max(0, bg.l - (dark ? .04 : .045)), c: Math.min(.06, bg.c + .012), h: bg.c > .008 ? bg.h : tint.h };
  if (kind === 'glow') return `radial-gradient(circle at 12% 0%, ${c(hue, dark ? .22 : .28)}, transparent 44%), radial-gradient(circle at 92% 12%, ${c(side, dark ? .14 : .17)}, transparent 40%)`;
  if (kind === 'fade') return `linear-gradient(180deg, ${c(lift, 1)}, ${c(sink, 1)})`;
  if (kind === 'lines') return `repeating-linear-gradient(0deg, ${c(ink, .035)} 0 1px, transparent 1px 4px)`; return `radial-gradient(${c(ink, .1)} 1px, transparent 1.4px) 0 0 / 14px 14px`;
}

// ---------- knobs -> styles ----------
const mix = (a, b, k) => a + (b - a) * k, px = v => `${Math.abs(v) < 4 ? Math.round(v * 2) / 2 : Math.round(v)}px`;
/** A look at some strength: 0 is the page as it was, 1 is the look, 1.5 is too much on purpose. `tuned` is what the person set by hand. */
export function knobs(look, strength = 1, tuned = {}) {
  const k = { ...NOTHING, ...look }, out = { ...k }; for (const n of ['flat', 'light', 'warm', 'depth', 'grain', 'glass', 'weight', 'tracking']) out[n] = k[n] * strength; for (const n of ['chroma', 'contrast', 'space', 'size']) out[n] = Math.max(0, mix(1, k[n], strength));
  out.flat = Math.min(1, out.flat); out.glass = Math.min(.95, out.glass); out.grain = Math.min(1, out.grain); out.dark = k.dark; out.mix = Math.min(1, strength); return { ...out, ...Object.fromEntries(Object.entries(tuned).filter(e => e[1] != null)) };
}
export const SHADOW = {
  soft: (d, dark) => `0 ${px(1 + 2 * d)} ${px(3 + 5 * d)} rgba(20, 20, 30, ${+(.05 + .06 * d + dark * .2).toFixed(3)}), 0 ${px((6 + 18 * d) * Math.min(1, d / .3))} ${px((16 + 40 * d) * Math.min(1, d / .3))} rgba(20, 20, 30, ${+(.04 + .12 * d + dark * .2).toFixed(3)})`, hard: d => `${px(2 + 5 * d)} ${px(2 + 5 * d)} 0 rgb(20, 20, 20)`,
  clay: d => `inset 0 ${px(-4 * d - 2)} ${px(8 + 6 * d)} rgba(20, 20, 40, .08), inset 0 ${px(3 * d + 1)} ${px(6 * d + 2)} rgba(255, 255, 255, .7), 0 ${px(6 + 10 * d)} ${px(18 + 18 * d)} rgba(20, 20, 40, .12)`, glow: (d, _, c) => `0 0 ${px(8 + 26 * d)} ${css({ ...c, a: .25 + .3 * d })}` };
/** Which depth a shadow on the page has: the way back from SHADOW. `reach`: its largest offset or blur in px. */
export const depthOf = (reach, hard) => reach <= 0 ? 0 : Math.min(.9, Math.max(.06, hard ? (reach - 2) / 5 : reach < 28 ? (Math.sqrt(256 + 48 * reach) - 16) / 80 : (reach - 16) / 40));
const lab = x => [x.l, x.c * Math.cos(x.h * Math.PI / 180), x.c * Math.sin(x.h * Math.PI / 180)], unlab = ([l, a, b]) => ({ l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 }), blend = (a, b, t) => unlab(lab(a).map((v, i) => mix(v, lab(b)[i], t)));
/** The colours a look brings, for this page: null if it only turns the ones that are there. `was`: the page's own ground, ink and main colour. */
export function palette(k, was) {
  const other = k.dark === 1 && was.mode === 'light' ? { bg: '#171717', ink: '#ededed' } : k.dark === -1 && was.mode === 'dark' ? { bg: '#fbfbfa', ink: '#1d1d1f' } : null, of = v => { const c = v && parse2(v); return c && [c.r, c.g, c.b].every(Number.isFinite) ? toLch(c) : null; };
  if (!other && !of(k.page) && !of(k.ink)) return null; const bg = of(k.page) || (other ? { ...of(other.bg), ...(k.warm ? { c: .012 * Math.min(1, Math.abs(k.warm)), h: k.warm > 0 ? 75 : 255 } : {}) } : was.bg), ink = of(k.ink) || (other ? of(other.ink) : Math.abs(bg.l - was.bg.l) > .45 ? { l: bg.l > .55 ? .2 : .94, c: Math.min(bg.c, .02), h: bg.h } : was.ink);
  if (other && !of(k.page)) bg.l = Math.min(1, Math.max(.03, bg.l + k.light)); return { bg, ink, card: of(k.card) };
}
/** The look's own colours on the other side: a dark page made light, or a light one dark. The hue stays, so cream turns into a warm dark and not into plain grey. */
export function flip({ bg, ink }, to) { const c = (l, x, most) => css(toRgb({ l, c: Math.min(x.c, most), h: x.h })); return to === 'dark' ? { page: c(.2, bg, .025), card: c(.25, bg, .025), ink: c(.93, bg, .015) } : { page: c(.975, bg, .015), card: '#ffffff', ink: c(.26, ink.l < .5 ? ink : bg, .03) }; }
/** One colour turned by the knobs. `kind`: surface, text or line. */
export function colour(c, k, kind, page, card) {
  if (!c || c.a === 0) return c; const x = toLch(c), neutral = x.c < .035, p = palette(k, page), main = k.main && parse2(k.main) && toLch(parse2(k.main));
  if (p && neutral) {                                                                                 // where it stood between ground and ink, it stands between the new ones
    const t = (x.l - page.bg.l) / ((page.ink.l - page.bg.l) || 1); let y = kind === 'surface' && card && p.card ? p.card : kind === 'surface' ? blend(p.bg, p.ink, Math.min(1, t < 0 && p.bg.l < .5 ? -t : t)) : blend(p.bg, p.ink, Math.min(1, Math.max(0, t)));
    if (kind === 'surface' && card && !p.card && Math.abs(t) < .03 && p.bg.l < .5) y = { ...y, l: y.l + .045 }; if (kind === 'text' && k.contrast !== 1) y = blend(p.bg, y, Math.min(1.1, k.contrast)); return toRgb({ ...y, l: Math.min(1, Math.max(0, y.l)), a: x.a });
  }
  if (p && kind === 'surface' && !card && Math.hypot(...lab(x).map((v, i) => v - lab(page.bg)[i])) < .02) return toRgb({ ...p.bg, a: x.a });      // the page's own colour, however strong it is
  if (!neutral && (main || p)) {
    const y = main || { ...x, c: x.c * k.chroma, h: k.accent ?? x.h }, bg = p ? p.bg : page.bg; if (kind === 'surface' && x.c < .085 && Math.abs(x.l - page.bg.l) < .25) return toRgb({ ...blend(bg, y, .13), a: x.a });      // a pale tint stays a pale tint
    const off = page.main ? x.l - page.main.l : 0; return toRgb({ ...y, l: Math.min(1, Math.max(0, y.l + (Math.abs(off) < .12 ? off * .5 : 0))), a: x.a });
  }
  page = page.mode;
    if (neutral && k.warm && kind !== 'line') { const w = Math.min(1, Math.abs(k.warm)); x.h = k.warm > 0 ? 80 : 255; x.c = Math.max(x.c, (kind === 'surface' ? .017 : .012) * w); if (kind === 'surface' && x.l > .97) x.l = mix(x.l, .972, w); } else x.c *= k.chroma;
  if (!neutral && k.accent != null) x.h = k.accent; if (kind === 'surface' && neutral) x.l = Math.min(1, Math.max(.04, x.l + k.light)); if (kind === 'text' && k.contrast !== 1) x.l = Math.min(1, Math.max(0, .5 + (x.l - .5) * k.contrast)); return toRgb(x);
}
/** Which part of the page a group is, from how it looks now. Surfaces: page, card, band, block, tint or other. Texts: ink, soft, link or own (a colour with a meaning, like red for delete). */
export function partOf(s, role, page) {
  const far = x => page.main && x.c > .06 && Math.abs((x.h - page.main.h + 540) % 360 - 180) > 55, bg = parse(s.backgroundColor), t = parse(s.color), x = bg && bg.a > .5 ? toLch(bg) : s.fill ? toLch(s.fill) : null, out = {};
  if (role === 'page') out.part = 'page'; else if (x) out.part = role === 'button' ? (x.c > .06 ? far(x) ? 'own' : 'main' : Math.abs(x.l - page.bg.l) > .4 ? 'main' : 'card') : role === 'input' ? 'card' : s.band && Math.hypot(...lab(x).map((v, i) => v - lab(page.bg)[i])) > .012 ? 'band' : x.c > .075 && !s.card && (s.height || 99) < 60 ? far(x) ? 'own' : 'main' : page.bg.l - x.l > .4 ? 'block' : !s.card && (s.height || 99) < 60 && Math.hypot(...lab(x).map((v, i) => v - lab(page.bg)[i])) > .012 ? 'chip' : x.c > .035 && x.c > page.bg.c + .02 ? 'tint' : s.card || Math.hypot(...lab(x).map((v, i) => v - lab(page.bg)[i])) > .012 ? 'card' : 'page';
  if (t) { const y = toLch(t), here = s.was ? toLch(s.was) : page.bg, k = Math.abs(y.l - here.l) / (Math.abs(page.ink.l - page.bg.l) || 1); out.tone = y.c > .06 ? far(y) ? 'own' : 'link' : k < .84 ? 'soft' : 'ink'; } return out;
}
/** Every part's colour for a look that brings its own colours, the missing ones worked out from the others. */
export function paints(k, page) {
  const p = palette(k, page); if (!p) return null; const of = v => { const c = v && parse2(v); return c ? toLch(c) : null; }, dark = p.bg.l < .5, main = of(k.main) || page.main || p.ink;
  const card = p.card || (dark ? { ...p.bg, l: p.bg.l + .045 } : { ...p.bg, l: Math.min(1, p.bg.l + .02) }); return { page: p.bg, ink: p.ink, card, main, band: of(k.band), block: of(k.block) || (dark ? { ...p.bg, l: Math.max(.03, p.bg.l - .05) } : { l: Math.min(.27, p.ink.l), c: Math.min(.045, p.ink.c + .01), h: p.ink.h }), soft: of(k.soft) || blend(p.bg, p.ink, .7), link: of(k.link) || main, line: of(k.line) || blend(p.bg, p.ink, .15) };
}

/** Moves a text colour away from its background until it's readable. */
export function readable(text, back, least) {
  const go = d => { let x = toLch(text); for (let i = 0; i < 50 && ratio(toRgb(x), back) < least; i++) x = { ...x, l: Math.min(1, Math.max(0, x.l + d)), c: x.c * .97 }; return toRgb(x); }, up = toLch(back).l < .6, a = go(up ? .02 : -.02); if (ratio(a, back) >= least) return a; const b = go(up ? -.02 : .02); return ratio(b, back) > ratio(a, back) ? b : a;
}
/** The room in and around something. Boxes and sections take all of it, small things less. Side gutters and list indents stay: more air shouldn't make the text narrower. Things in a row, like table cells, stay in line with their neighbours. */
function room(s, role, k) {
  const out = {}; if (k.space === 1) return out; const some = mix(1, k.space, .45), all = /surface|layout|page/.test(role) && !s.row ? k.space : some, by = (v, f) => px(parseFloat(v) * f);
  if (s.padding && /[1-9]/.test(s.padding)) { const [t, r = t, b = t, l = r] = s.padding.split(' '), box = parseFloat(t) + parseFloat(b) > 0, side = !box || s.row || role === 'text' ? 1 : role === 'surface' ? k.space : some; out.padding = [by(t, all), by(r, side), by(b, all), by(l, side)].join(' '); }
  if (s.gap) out.gap = s.gap.split(' ').map(v => /px/.test(v) ? by(v, k.space) : v).join(' ');
  if (role !== 'page') for (const p of ['marginTop', 'marginBottom']) if (parseFloat(s[p]) >= 4) out[p] = by(s[p], /heading|text/.test(role) ? mix(1, k.space, .7) : all);
  return out;
}
/** Colours on a look that has its own: only what was changed moves, and everything of that part moves by as much, so a design keeps its small differences. `at`: what each part is now. */
function moved(c, part, k, at) {
  const of = v => v && parse2(v) ? toLch(parse2(v)) : null, shift = (from, to) => { const a = lab(from), b = lab(to), x = lab(toLch(c)).map((v, i) => v + b[i] - a[i]); return toRgb({ l: Math.min(1, Math.max(0, x[0])), c: Math.hypot(x[1], x[2]), h: (Math.atan2(x[2], x[1]) * 180 / Math.PI + 360) % 360, a: c.a }); };
  for (const p of { soft: ['soft', 'ink'], link: ['link', 'main'], chip: [], own: [], tint: ['card'] }[part] || [part]) if (of(k[p]) && at[p]) return shift(at[p], of(k[p]));
  const page = of(k.page), card = of(k.card), far = page && card && at.card && Math.min(Math.abs(page.l - at.page.l), Math.abs(card.l - at.card.l)) > .25 && (page.l > at.page.l) === (card.l > at.card.l); return far && !/ink|soft|link|own|main/.test(part) ? shift(at.page, page) : c;      // when page and cards both turn dark, the rest goes along
}
/** What a group of elements should look like. `s`: its computed style now, `role`: page, surface, button, input, heading or text, `under`: the new colour behind it, `page`: what the page is now, as mode (light or dark), bg, ink and main in OKLCH. Only what changes comes back. */
export function turn(s, role, k, under, page) {
  if (s.only) return { out: room(s, role, k), behind: under };
  const at = page.at, bare_ = at && { ...k, page: null, card: null, ink: null, main: null }, paint = (c, part, kind = 'surface') => at ? colour(moved(c, part || 'own', k, at), bare_, kind, page) : colour(c, k, kind, page);
  const out = {}, bg = parse(s.backgroundColor), stops = (s.backgroundImage || '').includes('gradient') ? [...s.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map(m => parse(m[0])).filter(c => c.a > .3) : [], box = role === 'surface' || role === 'button' || role === 'input';
  const flat = list => list.reduce((t, c) => ({ r: t.r + c.r / list.length, g: t.g + c.g / list.length, b: t.b + c.b / list.length, a: t.a + c.a / list.length }), { r: 0, g: 0, b: 0, a: 0 }), flatOf = () => flat(stops);
  let back = bg && bg.a > 0 ? bg : null; if (stops.length && k.flat > .5) { back = flatOf(); out.backgroundImage = 'none'; } else if (stops.length) out.backgroundImage = s.backgroundImage.replace(/rgba?\([^)]+\)/g, m => css(paint(parse(m), s.part)));
  const P = !at && (s.part || s.tone) ? paints(k, page) : null, own = (x, on) => ({ ...x, l: Math.min(.85, Math.max(.35, x.l)) });
  if (back) { let n = at ? paint(back, s.part) : colour(back, k, 'surface', page, role === 'surface' && s.card || role === 'input'); const x = toLch(back);
    if (P && s.part) { const y = { page: P.page, card: P.card, main: P.main, block: P.block, band: P.band, tint: blend(P.card, { ...own(x), c: Math.max(x.c, .1) }, .14), chip: blend(P.page, P.main, P.page.l < .5 ? .2 : .11), own: own(x) }[s.part]; if (y) n = toRgb({ ...y, a: back.a }); } const seeThrough = role === 'surface' && k.glass > .2 && toLch(back).c < .06; if (seeThrough) n = { ...n, a: Math.min(n.a, 1 - .55 * k.glass) }; out.backgroundColor = css(n); if (seeThrough) out.backdropFilter = `blur(${px(6 + 18 * k.glass)})`; if (k.flat < -.3 && box) { const x = toLch(n); out.backgroundImage = `linear-gradient(${css(toRgb({ ...x, l: Math.min(1, x.l + .07) }))}, ${css(n)} 55%, ${css(toRgb({ ...x, l: Math.max(0, x.l - .05) }))})`; } }
  if (back && s.card && role === 'surface' && k.shadow === 'none' && s.boxShadow !== 'none' && !k.border && !parseFloat(s.borderTopWidth)) {   // a card that only its shadow set apart gets a step in tone instead, or it would vanish
    const x = toLch(over(parse2(out.backgroundColor || css(back)), under)), u = toLch(under); if (Math.abs(x.l - u.l) < .025) out.backgroundColor = css(toRgb({ ...x, l: u.l > .5 ? u.l - .032 : u.l + .045 }));
  }
  if (role === 'button' && out.backgroundColor && parse(s.color) && !(at && back && Math.hypot(...lab(toLch(parse2(out.backgroundColor))).map((v, i) => v - lab(toLch(back))[i])) < .02)) {                                    // light text on a button stays light: the button gives way a little instead
    const words = paint(parse(s.color), at && 'own', 'text'), light = lum(parse(s.color)) > .6 || k.main && toLch(parse2(out.backgroundColor)).l < .7, white = { r: 255, g: 255, b: 255, a: 1 }; let b = toLch(over(parse2(out.backgroundColor), under));
    if (light && b.c > .05 && ratio(white, toRgb(b)) > 2.9) { while (ratio(white, toRgb(b)) < 4.55) b = { ...b, l: b.l - .01 }; out.backgroundColor = css(toRgb(b)); s = { ...s, keep: lum(words) > .7 ? words : white }; }
  }
  const shine = !back && stops.length && over(flatOf(), under), glow = shine && over(flat(stops.map(c => paint(c, s.part))), under);          // a gradient that stays is what the text stands on, not the page behind it
  const behind = out.backgroundColor ? over(parse2(out.backgroundColor), under) : back ? over(back, under) : glow || under;
  if (P && s.tone && role !== 'button') {                                                                // the text's own part, seen from what's behind it now
    const b = toLch(behind), over_ = Math.abs(b.l - P.page.l) > .4, ink = !over_ ? P.ink : b.l < .55 ? { ...P.page, l: Math.max(.94, P.page.l), c: Math.min(.03, P.page.c) } : { ...P.page, l: .2, c: Math.min(.03, P.page.c) }, x = toLch(parse(s.color));
    s = { ...s, keep: toRgb({ ...{ ink, soft: over_ ? blend(b, ink, .74) : P.soft, link: P.link, own: own(x) }[s.tone], a: 1 }) };
  }
  if (at && s.tone && !s.keep) { const t = parse(s.color), b = toLch(behind), was = toLch(s.was || behind); s = { ...s, keep: role !== 'button' && Math.abs(b.l - was.l) > .4 && s.tone !== 'own' && !k.ink ? toRgb({ l: b.l < .55 ? .94 : .2, c: Math.min(.03, b.c), h: b.h, a: t.a }) : paint(t, role === 'button' ? 'own' : s.tone, 'text') }; }
  const t = parse(s.color); if (t && t.a) { const big = parseFloat(s.fontSize) >= 24, least = Math.min(big ? 3 : 4.5, shine ? .95 * ratio(over(t, shine), shine) : at && s.on ? ratio(over(t, s.on), s.on) : 21); out.color = css(readable(over(s.keep || colour(t, k, 'text', page), behind), behind, least)); }
  if (box) {
    if (k.shadow !== 'keep') { const has = s.boxShadow && s.boxShadow !== 'none'; if (k.shadow === 'none') { if (has) out.boxShadow = 'none'; } else if (role !== 'input' && (has || role === 'button' || s.card)) out.boxShadow = SHADOW[k.shadow](role === 'button' ? k.depth * .6 : k.depth, (palette(k, page) || page).bg.l < .4 ? 1 : 0, back && toLch(back).c > .05 ? back : { r: 90, g: 120, b: 255 }); }
    const r = parseFloat(s.borderTopLeftRadius) || 0, h = s.height || 100, pill = r >= h / 2 - 1 && r > 0; if (k.round != null && !(pill && k.round >= 8) && (role !== 'surface' || s.card || r > 0)) out.borderRadius = px(mix(r, role === 'surface' ? k.round : Math.min(k.round, 14) * .75, k.mix));
    const w = parseFloat(s.borderTopWidth) || 0; if (k.border != null && !(s.lines > 0 && s.lines < 4) && (w > 0 || role === 'surface' && s.card && k.border > 0 || k.border > 1)) { const nw = role === 'input' ? Math.max(1, k.border) : k.border; if (nw !== w) out.borderWidth = px(nw); if (nw) out.borderStyle = 'solid'; if (nw >= 2) out.borderColor = css(toRgb((palette(k, page) || page).ink)); else if (nw) { const x = toLch(behind); out.borderColor = css(toRgb({ l: x.l > .5 ? x.l - .1 : x.l + .13, c: Math.min(x.c, .02), h: x.h, a: 1 })); } }
  }
  if (s.lines && !out.borderColor) { const was = parse(s.line), c = P && was && toLch(was).c < .06 ? { ...toRgb(P.line), a: was.a } : was && paint(was, 'line', 'line'); if (c) out.borderColor = css(c); }
  Object.assign(out, room(s, role, k));
  if (role === 'heading') { if (k.size !== 1) out.fontSize = px(parseFloat(s.fontSize) * k.size); if (k.tracking) out.letterSpacing = `${+k.tracking.toFixed(3)}em`; if (k.size > 1.2) out.lineHeight = '1.1'; }
  if ((role === 'heading' || role === 'button') && Math.abs(k.weight) >= 50) out.fontWeight = String(Math.round(Math.min(900, Math.max(300, +s.fontWeight + k.weight)) / 100) * 100);
  if (role === 'heading' && k.bold) out.fontWeight = String(k.bold);
  const face = role === 'heading' ? k.font : k.text || (k.font === 'serif' ? null : k.font); if (faceOf(face) && (page.mono || face === 'mono' || !MONO.test(s.fontFamily))) out.fontFamily = faceOf(face);          // code stays in a code font
  const same = { backgroundColor: css(bg || { r: 0, g: 0, b: 0, a: 0 }), color: t && css(t), padding: s.padding, gap: s.gap, marginTop: s.marginTop, marginBottom: s.marginBottom, borderRadius: s.borderTopLeftRadius, borderColor: s.line ? css(parse(s.line)) : parse(s.borderTopColor) && css(parse(s.borderTopColor)), borderStyle: s.borderTopStyle, backgroundImage: s.backgroundImage };
  const near = (a, b) => { const x = a && b && parse2(a), y = x && parse2(b); return x && y && x.a === y.a && Math.max(Math.abs(x.r - y.r), Math.abs(x.g - y.g), Math.abs(x.b - y.b)) < 3; };
  for (const p of Object.keys(out)) if (out[p] === same[p] || /olor/.test(p) && near(out[p], same[p])) delete out[p]; return { out, behind };
}
export const parse2 = c => c[0] === '#' ? c.length < 6 ? parse2('#' + [...c.slice(1, 4)].map(x => x + x).join('')) : { r: parseInt(c.slice(1, 3), 16), g: parseInt(c.slice(3, 5), 16), b: parseInt(c.slice(5, 7), 16), a: 1 } : parse(c);

/** A selector the person's own code would use, not a generated one. */
export function selector(e) {
  if (e === document.body) return 'body'; if (e.id && !/\d{3,}|:/.test(e.id)) return '#' + CSS.escape(e.id);
  const cls = [...e.classList].filter(c => !/^(css|sc|jsx)-|[A-Za-z0-9]{5,}_{2}|\d{4,}/.test(c)).slice(0, 3).map(c => '.' + CSS.escape(c)).join(''); if (cls) return e.localName + cls;
  const p = e.parentElement && e.parentElement !== document.body ? selector(e.parentElement) + ' > ' : ''; return p.split(' > ').length > 4 ? e.localName : p + e.localName;
}

// ---------- movement ----------
export const MOVES = { calm: 'Calm', springy: 'Springy', lively: 'Lively' };
/** How buttons and cards answer to a hand, as CSS. `translate` and `scale` are used on their own, so a page's own transforms stay. Someone who asked their system for less movement gets none. */
export function movement(kind, buttons, cards) {
  if (!Object.hasOwn(MOVES, kind)) return ''; const all = (list, end = '') => list.map(s => s + end).join(', '), calm = kind === 'calm', ease = calm ? '.35s cubic-bezier(.2, .7, .3, 1)' : '.5s cubic-bezier(.3, 1.8, .5, 1)', out = [], both = [...buttons, ...cards]; if (!both.length) return '';
  out.push(`${all(both)} { transition: translate ${ease}, scale ${ease}, box-shadow .35s, background-color .25s, color .25s, border-color .25s }`); if (cards.length) out.push(`${all(cards, ':hover')} { translate: 0 ${calm ? '-3px' : '-7px'} }`);
  if (buttons.length) out.push(`${all(buttons, ':hover')} { ${calm ? 'translate: 0 -1px' : 'scale: 1.04'} }`, `${all(buttons, ':active')} { ${calm ? 'translate: 0 1px' : 'scale: .94'}; transition-duration: .08s }`);
  if (kind === 'lively' && cards.length) out.push('@keyframes look-rise { from { opacity: 0; translate: 0 26px } }', `${all(cards)} { animation: look-rise .7s cubic-bezier(.2, .8, .3, 1) backwards }`, ...[2, 3, 4, 5, 6].map(n => `${all(cards, `:nth-child(${n})`)} { animation-delay: ${((n - 1) * .08).toFixed(2)}s }`));
  return `@media (prefers-reduced-motion: no-preference) {\n${out.map(l => '  ' + l).join('\n')}\n}`;
}
/** The colour a gradient adds up to when you step back from it: small dots on nothing are mostly nothing. `size` is the tile, `w` and `h` the box. Looks at 24 by 24 points of one tile. */
export function average(image, size, w, h) {
  const split = v => { const l = ['']; let deep = 0; for (const c of v) { if (c === ',' && !deep) l.push(''); else { deep += c === '(' ? 1 : c === ')' ? -1 : 0; l[l.length - 1] += c; } } return l.map(x => x.trim()); }, sizes = split(size || 'auto'), N = 24; let sum = null;
  split(image).forEach((layer, n) => {
    const m = /^(repeating-)?(linear|radial|conic)-gradient\((.*)\)$/s.exec(layer); if (!m) return; const [tw, th = 'auto'] = sizes[n % sizes.length].split(' '), len = (v, all) => /%$/.test(v) ? parseFloat(v) / 100 * all : /px$/.test(v) ? parseFloat(v) : all, W = Math.max(1, len(tw, w)), H = Math.max(1, len(th, h)), args = split(m[3]), head = /^(rgba?|#|transparent)/.test(args[0]) ? '' : args.shift(), at = /at ([\d.]+)(%|px)(?: ([\d.]+)(%|px))?/.exec(head);
    const a = m[2] !== 'linear' ? 0 : /deg/.test(head) ? parseFloat(head) * Math.PI / 180 : ({ 'to right': 90, 'to left': 270, 'to top': 0 }[head] ?? 180) * Math.PI / 180, cx = at ? at[2] === '%' ? at[1] / 100 * W : +at[1] : W / 2, cy = at?.[3] ? at[4] === '%' ? at[3] / 100 * H : +at[3] : H / 2, far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), sized = /^(?:circle )?([\d.]+)px(?: ([\d.]+)px)?/.exec(head), line = m[2] === 'linear' ? Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a)) : m[2] === 'conic' ? 1 : sized ? +sized[1] : far;
    const stops = args.flatMap(s => { const c = /rgba?\([^)]+\)|transparent/.exec(s)?.[0], p = s.replace(c, '').trim().split(/\s+/).filter(Boolean), k = c === 'transparent' ? { r: 0, g: 0, b: 0, a: 0 } : c && parse(c); return k ? (p.length ? p : [null]).map(v => ({ k, p: v == null ? null : /px$/.test(v) ? parseFloat(v) / line : /deg$/.test(v) ? parseFloat(v) / 360 : parseFloat(v) / 100 })) : []; }); if (!stops.length) return;
    stops[0].p ??= 0; stops.at(-1).p ??= 1; stops.forEach((s, i) => { if (s.p == null) { let j = i; while (stops[j].p == null) j++; s.p = stops[i - 1].p + (stops[j].p - stops[i - 1].p) / (j - i + 1); } if (i) s.p = Math.max(s.p, stops[i - 1].p); });
    const first = stops[0].p, last = stops.at(-1).p, got = { r: 0, g: 0, b: 0, a: 0 }, wide = m[1] && m[2] === 'linear' && size === 'auto' ? Math.max(1e-6, last - first) : 0;
    for (let i = 0; i < N * N; i++) {
      const x = (i % N + .5) / N * W, y = ((i / N | 0) + .5) / N * H; let t = wide ? first + (i + .5) / (N * N) * wide : m[2] === 'linear' ? ((x - W / 2) * Math.sin(a) - (y - H / 2) * Math.cos(a)) / line + .5 : m[2] === 'conic' ? (Math.atan2(x - cx, cy - y) / 2 / Math.PI + 1) % 1 : Math.hypot(x - cx, /^ellipse|^$|^at/.test(head) ? (y - cy) * W / H : y - cy) / line;
      if (m[1] && last > first) t = first + (((t - first) % (last - first)) + last - first) % (last - first); let j = stops.findIndex(s => s.p >= t); const u = j < 0 ? stops.at(-1) : stops[Math.max(0, j - 1)], v = j < 0 ? u : stops[j], f = v.p > u.p ? Math.min(1, Math.max(0, (t - u.p) / (v.p - u.p))) : 1, al = u.k.a + (v.k.a - u.k.a) * f; got.a += al; for (const c of 'rgb') got[c] += u.k[c] * u.k.a * (1 - f) + v.k[c] * v.k.a * f;
    }
    const mine = got.a ? { r: got.r / got.a, g: got.g / got.a, b: got.b / got.a, a: got.a / N / N } : { r: 0, g: 0, b: 0, a: 0 }; if (!sum) sum = mine; else { const al = sum.a + mine.a * (1 - sum.a); sum = al ? { ...Object.fromEntries([...'rgb'].map(c => [c, (sum[c] * sum.a + mine[c] * mine.a * (1 - sum.a)) / al])), a: al } : sum; }   // the first one lies on top
  }); return sum;
}

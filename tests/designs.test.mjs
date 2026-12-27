// The way an AI's designs reach the wall, and what is kept off it.
import { B, DEMO, R, assert, brief, click, fs, nap, say, site, test, use } from './panel.mjs';
const NIGHT = `body{background:#10161a;color:#e6ecee;font-family:"Familjen Grotesk",sans-serif;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,4fr);align-items:start}header{grid-column:1/-1;background:#10161a;border-bottom:1px solid #33424a;justify-content:flex-end}header a{color:#e6ecee}header a:first-child{margin-right:auto}.hero{background:#10161a;padding:32px 40px;position:static}h1{font-size:clamp(44px,8vw,116px);line-height:.92;letter-spacing:-.045em;color:#e6ecee;font-weight:600;max-width:none}.hero p{color:#b9c6cb}.grid{display:block;padding:32px 40px 32px 0}.card{display:grid;grid-template-columns:1fr auto;background:#10161a;border:0;border-top:1px solid #5c6f78;border-radius:0;box-shadow:none;padding:18px 0;color:#e6ecee}.card h3{color:#e6ecee;font-size:26px}.card p{grid-column:1;color:#b9c6cb}.card .price{grid-column:2;grid-row:1;color:#e8b04a;font-size:26px}form{grid-column:1/-1;background:#10161a;padding:32px 40px;border-top:1px solid #33424a}button,.btn{background:#e8b04a;color:#1b1405;border:0;border-radius:0}input{background:#10161a;color:#e6ecee;border:1px solid #8a9ca4;border-radius:0}@media(max-width:760px){body{display:block}.hero,.grid,form{padding:24px 16px}header{flex-wrap:wrap;padding:12px 16px}}`;
const add = (id, o) => say('add_design', { id, idea: 'A quiet night shift.', from: 'rules', fonts: ['Familjen Grotesk:wght@400;600'], ...o });
test('a real design goes up, a recolour and a broken one do not', { skip: !B }, async () => {
  const f = site(), { p, id, t } = await brief(f, 'a night shift'); assert.match(t, /THE PAGE, as measured/); assert.match(t, /h1/); assert.equal(t.match(/^\d\. "/gm).length, 3);
  const dull = await add(id, { name: 'Only paint', css: 'body{background:#eef;color:#113}' }); assert.match(dull, /isn't up yet/); assert.match(dull, /moved|same/i);
  const broken = await add(id, { name: 'Too wide', css: NIGHT + 'h1{white-space:nowrap;font-size:400px}' }); assert.match(broken, /sideways|cut|wide/i);
  const slop = await add(id, { name: 'Glow', css: NIGHT + 'h1{background:linear-gradient(90deg,#7c3aed,#ec4899);-webkit-background-clip:text;background-clip:text;color:transparent}' }); assert.match(slop, /gradient/i); assert.doesNotMatch(slop, /same layout/);
  assert.equal(await p.run(`return ${R}.querySelectorAll('.hang .look').length`), 0); await p.close();
});
test('a design you pick is in the finished code, fonts and all, and the check agrees', { skip: !B }, async () => {
  const f = site(), { p, id } = await brief(f, 'a night shift at sea'), up = await add(id, { name: 'Night shift', css: NIGHT }); assert.match(up, /is up/, up); assert.match(up, /Would they guess that an AI made it/);
  await p.until(`${R}.querySelectorAll('.hang .look').length === 1`, 5000); await click(p, '.hang .look'); await nap(700); assert.equal(await p.run('return getComputedStyle(document.body).backgroundColor'), 'rgb(16, 22, 26)');
  const { t, css, check } = await use(p, f, 'keep the plants first'); assert.match(t, /Night shift/); assert.match(t, /keep the plants first/); assert.match(css, /#10161a|rgb\(16, 22, 26\)/); assert.match(t, /fonts\.googleapis/); assert.match(check, /^All \d+ values match/, check); await p.close();
});
test('asking for more in your own words reaches the AI, and so does "more like this"', { skip: !B }, async () => {
  const { p, id } = await brief(site(), 'a garden at night'); await add(id, { name: 'Night shift', css: NIGHT }); await p.until(`${R}.querySelectorAll('.hang .look').length === 1`, 5000);
  let told = say('wait_for_pick'); await p.run(`${R}.querySelector('#wish').value = 'like an old seed catalogue'; ${R}.querySelector('.wish').requestSubmit()`); assert.match(await told, /like an old seed catalogue/);
  told = say('wait_for_pick'); await p.run(`[...${R}.querySelectorAll('.hang button')].find(b => /More like this/.test(b.textContent)).click()`); assert.match(await told, /Night shift/); await p.close();
});
test('what you picked for a word is told to the AI the next time you say it', { skip: !B }, async () => {
  const f = site(), { p, id } = await brief(f, 'zorbly'); await add(id, { name: 'Night shift', css: NIGHT }); await p.until(`${R}.querySelectorAll('.hang .look').length === 1`, 5000); await click(p, '.hang .look'); await nap(500); await use(p, f); await p.close();
  const again = await brief(site(), 'more zorbly'); assert.match(again.t, /For "zorbly" they picked "Night shift" before: A quiet night shift\. Typeface: Familjen Grotesk\. Colours: #10161a/); await again.p.close();
});
test('a typeface that does not exist is turned down by name', { skip: !B }, async () => {
  const { p, id } = await brief(site(), 'odd type'); assert.match(await add(id, { name: 'Odd', css: NIGHT, fonts: ['Nosuch Grotesk Xyz:wght@400'] }), /"Nosuch Grotesk Xyz" didn't load. Check its name/); await p.close();
});
test('a menu squashed to a sliver on a phone is turned down', { skip: !B }, async () => {
  const { p, id } = await brief(site(), 'squashed'); const t = await add(id, { name: 'Sliver', css: NIGHT + '@media(max-width:600px){header{height:9px;min-height:0;padding:0;overflow-x:auto;overflow-y:hidden}}' }); assert.match(t, /Cut off at 390px wide: .*header/, t); await p.close();
});
test('the AI sees the design it wrote: one picture wide, one on a phone', { skip: !B }, async () => {
  const { id, p } = await brief(site(), 'seen'), { answer } = await import('../server.mjs'), r = (await answer({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'add_design', arguments: { id, name: 'Seen', idea: 'x', css: NIGHT, fonts: ['Familjen Grotesk:wght@400;600'] } } })).result.content; assert.deepEqual(r.map(x => x.type), ['text', 'image', 'image']); const shots = r.slice(1).map(x => Buffer.from(x.data, 'base64')); assert.ok(shots.every(b => b[0] === 0xff && b[1] === 0xd8 && b.length > 5000), shots.map(b => b.length).join()); if (process.env.KEEP_SHOTS) shots.forEach((b, i) => fs.writeFileSync(`${process.env.KEEP_SHOTS}/seen${i}.jpg`, b)); await p.close();
});
test('an improved version takes the place of the one it replaces, and a headline left in the old typeface is noticed', { skip: !B }, async () => {
  const { p, id } = await brief(site(), 'twice'); assert.match(await add(id, { name: 'Night shift', css: NIGHT }), /is up/); assert.match(await add(id, { name: 'Night shift', css: NIGHT + '.hero{padding:40px}' }), /is up/); await p.until(`${R}.querySelectorAll('.hang .look').length === 1`, 5000);
  const was = await p.run('return getComputedStyle(document.querySelector("h1")).fontFamily'); assert.match(await add(id, { name: 'Forgot one', css: NIGHT + `h1{font-family:${was}!important}` }), /The headline .*h1 still has the page's old typeface/); await p.close();
});

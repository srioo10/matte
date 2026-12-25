/** How different two elements look, thing by thing: 0 is the same, 1 is as different as it gets. */
export function apart(a, b) {                                                                         // 0 = same, 1 = as different as it gets, for each thing a person would notice
  const lab = c => { const h = c.h * Math.PI / 180; return [c.l, c.c * Math.cos(h), c.c * Math.sin(h)]; }, col = (x, y) => Math.min(1, Math.hypot(...lab(x).map((v, i) => v - lab(y)[i])) / .35), rel = (x, y, most) => Math.min(1, Math.abs(x - y) / most);
  return { back: col(a.back, b.back), ink: a.ink && b.ink ? col(a.ink, b.ink) : 0, shadow: rel(a.shadow, b.shadow, 24), round: rel(a.round, b.round, 16), line: rel(a.line, b.line, 3), room: rel(a.room, b.room, 24), size: a.ink ? rel(Math.log(a.size), Math.log(b.size), .4) : 0, weight: a.ink ? rel(a.weight, b.weight, 300) : 0, font: a.ink && a.font !== b.font ? 1 : 0, shine: a.shine !== b.shine ? 1 : 0 };
}

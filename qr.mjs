// A QR code for a short address: byte mode, level L, versions 1 to 5. Gives back rows of true and false.
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
/** Data bytes and check bytes. */
const SIZES = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]];
function checks(data, n) {
  let gen = [1]; for (let i = 0; i < n; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) gen.forEach((c, j) => { rest[i + j] ^= mul(c, f); }); } return rest.slice(data.length);
}
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(([n]) => bytes.length + 2 <= n) + 1; if (!v) throw new Error('too long for a QR code'); const [room, check] = SIZES[v - 1], size = 17 + 4 * v;
  const bits = [0, 1, 0, 0, ...[...bytes.length.toString(2).padStart(8, '0')].map(Number), ...bytes.flatMap(b => [...b.toString(2).padStart(8, '0')].map(Number)), 0, 0, 0, 0], data = []; while (bits.length % 8) bits.push(0); for (let i = 0; i < bits.length && data.length < room; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
  const all = [...data, ...checks(data, check)];
  const at = Array.from({ length: size }, () => Array(size).fill(null)), set = (r, c, on) => { if (r >= 0 && c >= 0 && r < size && c < size) at[r][c] = !!on; };
  for (const [y, x] of [[0, 0], [0, size - 7], [size - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(y + r, x + c, d !== 2 && d < 4); }
  if (v > 1) for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(size - 7 + r, size - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < size - 8; i++) { if (at[6][i] === null) set(6, i, i % 2 === 0); if (at[i][6] === null) set(i, 6, i % 2 === 0); }
  const form = mask => { let d = 0b01000 | mask, r = d << 10; for (let i = 14; i > 9; i--) if (r >> i & 1) r ^= 0b10100110111 << (i - 10); const f = (d << 10 | r) ^ 0b101010000010010; for (let i = 0; i < 15; i++) { const on = f >> i & 1; i < 6 ? set(i, 8, on) : i < 8 ? set(i + 1, 8, on) : set(size - 15 + i, 8, on); i < 8 ? set(8, size - 1 - i, on) : i < 9 ? set(8, 7, on) : set(8, 14 - i, on); } set(size - 8, 8, true); };
  form(0); const free = at.map(r => r.map(c => c === null)), stream = all.flatMap(b => [...b.toString(2).padStart(8, '0')].map(Number)); let n = 0, up = true;
  for (let c = size - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < size; i++) { const r = up ? size - 1 - i : i; for (const x of [c, c - 1]) if (free[r][x]) at[r][x] = !!((stream[n++] || 0) ^ ((r + x) % 2 === 0)); } up = !up; }
  return at;
}

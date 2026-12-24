// How the test talks to the coding model. An answer that can't be used goes back to it with the reason, as its own tools would do, at most twice. The same with and without matte, and every try counts.
export const code = t => { const m = [...t.matchAll(/```(?:css|html|json)?\s*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n'); return (m || t.replace(/^```\w*|```$/g, '')).trim(); };
/** The CSS in an answer, or why there is none. */
export const sheet = t => { const c = code(t), bare = c.replace(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'/g, ''), n = b => bare.split(b).length - 1; if (!n('{')) throw new Error('there is no CSS rule in it'); if (n('{') !== n('}')) throw new Error(`the CSS has ${n('{')} opening and ${n('}')} closing braces`); return c; };
export async function coder(ask, prompt, spent, use) {
  for (let t = 0, p = prompt; ; t++) { const a = await ask(p, spent); try { return await use(a); } catch (e) { if (t === 2) throw e; p = `${prompt}\n\nYou answered:\n${a}\n\nThat could not be used: ${e.message}\nAnswer again, complete and corrected.`; } }
}

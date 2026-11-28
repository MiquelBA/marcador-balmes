import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('mascota-src.glb');
const DROP = new Set(['warm_up', 'angry_03', 'dive', 'wave_goodbye_01', 'complain_01']);
const MAX = { dance_01: 8, dance_02: 8, dance_03: 8, dance_04: 7, dance_06: 7, cheer: 7, clap: 6, look_around: 8, crossover_dribble: 6, defeat_02: 8 };
const RENAME = { 'Standing in place, the teddy bear covers both eyes with its paw': 'cover_eyes' };
for (const anim of doc.getRoot().listAnimations()) {
  const n = anim.getName();
  if (DROP.has(n)) { anim.dispose(); continue; }
  if (RENAME[n]) anim.setName(RENAME[n]);
  const lim = MAX[n];
  if (!lim) continue;
  const done = new Map();
  for (const s of anim.listSamplers()) {
    const inp = s.getInput(), out = s.getOutput();
    const t = inp.getArray(); let k = t.length;
    for (let i = 0; i < t.length; i++) if (t[i] > lim) { k = i; break; }
    if (k >= t.length) continue;
    const es = out.getElementSize();
    const key = inp;
    if (!done.has(key)) { done.set(key, true); }
    s.setInput(doc.createAccessor().setType('SCALAR').setArray(t.slice(0, k)).setBuffer(inp.getBuffer()));
    s.setOutput(doc.createAccessor().setType(out.getType()).setArray(out.getArray().slice(0, k * es)).setBuffer(out.getBuffer()));
  }
}
await doc.transform(resample({ tolerance: 2e-4 }), dedup(), prune());
await io.write('mascota-trim.glb', doc);
console.log(doc.getRoot().listAnimations().map(a => a.getName()).join(', '));

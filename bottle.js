// The Belt bottle at true proportions (1 unit = 10 mm).
// Body: the client's STEP file (body.js). Label: the client's shrink-sleeve print file (assets/label.webp).
// The STEP file has no cap, so the cap is modelled from the client's pack picture.
import * as THREE from 'three';
import { BODY } from './body.js';

const H = 9.4, TOP = 8;              // whole bottle, and where the sleeve ends under the cap
const LABEL = 8.53, FRONT = .3556;   // label height once shrunk on, and where the logo's centre sits across it
const YELLOW = '#ffd01c';
const V = (x, y) => new THREE.Vector2(x, y);

const radius = (row, a) => { // the oval is the same in all four quarters
  a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > Math.PI / 2) a = Math.PI - a;
  const q = a / (Math.PI / 2) * 48, i = Math.min(47, Math.floor(q)); return (row[i + 1] + (row[i + 2] - row[i + 1]) * (q - i)) / 10;
};

function body(cols) {
  const rows = [[BODY[0][0], ...Array(49).fill(0)], ...BODY, [80, ...Array(49).fill(16.4)]];
  // walk round the widest part so the label is spaced by real distance, not by angle
  const wide = BODY.find(r => r[0] === 13), M = 720, arc = [0];
  const at = a => { const r = radius(wide, a); return [Math.sin(a) * r, Math.cos(a) * r]; };
  for (let i = 1; i <= M; i++) { const p = at((i - 1) / M * 2 * Math.PI), q = at(i / M * 2 * Math.PI); arc.push(arc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const angle = d => { const turn = Math.floor(d / arc[M]); d -= turn * arc[M]; let i = 1; while (i < M && arc[i] < d) i++; return (turn + (i - 1 + (d - arc[i - 1]) / (arc[i] - arc[i - 1])) / M) * 2 * Math.PI; };
  const pos = [], uv = [], idx = [], n = rows.length;
  for (let c = 0; c <= cols; c++) {
    const a = angle((c / cols - FRONT) * arc[M]), line = rows.map(r => [Math.max(0, radius(r, a)), r[0] / 10]);
    let d = 0; const len = Array(n);
    for (let i = n - 1; i >= 0; i--) { if (i < n - 1) d += Math.hypot(line[i][0] - line[i + 1][0], line[i][1] - line[i + 1][1]); len[i] = d; }
    line.forEach(([r, y], i) => { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(c / cols, Math.max(.004, 1 - len[i] / LABEL)); });
  }
  for (let c = 0; c < cols; c++) for (let i = 0; i < n - 1; i++) { const p = c * n + i, q = p + n; idx.push(p, q, q + 1, p, q + 1, p + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, A = new THREE.Vector3(), B = new THREE.Vector3(); // hide the seam in the shading
  for (let i = 0; i < n; i++) { A.fromBufferAttribute(N, i).add(B.fromBufferAttribute(N, cols * n + i)).normalize(); N.setXYZ(i, A.x, A.y, A.z); N.setXYZ(cols * n + i, A.x, A.y, A.z); }
  return g;
}

/* ---------- the cap: a moulded flip-top ---------- */
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// [radius, height, shade]: shade is how much light a crease loses (1 = open, 0 = deep)
const SIDE = [
  [1.55, 7.97, .1], [1.6, 7.99, .3], [1.625, 8.01, .7], [1.636, 8.04, 1], [1.636, 8.1, 1], [1.634, 8.19, 1], [1.628, 8.215, 1], [1.612, 8.235, .97],
  [1.585, 8.27, .9], [1.566, 8.32, .84], [1.56, 8.38, .8], [1.56, 8.45, .74], [1.564, 8.5, .66], [1.575, 8.535, .6], [1.6, 8.558, .66], [1.622, 8.568, .84], [1.636, 8.58, 1], [1.642, 8.6, 1],
  [1.642, 8.64, 1], [1.642, 8.68, 1], [1.642, 8.72, 1], [1.642, 8.76, 1], [1.641, 8.785, 1], [1.636, 8.797, .8], [1.625, 8.803, .45], [1.6, 8.806, .2], [1.55, 8.808, .12],
  [1.55, 8.826, .1], [1.6, 8.828, .2], [1.625, 8.831, .45], [1.637, 8.837, .8], [1.643, 8.849, 1], [1.644, 8.87, 1], [1.643, 8.9, 1], [1.642, 8.94, 1], [1.64, 8.99, 1], [1.638, 9.05, 1], [1.635, 9.12, 1], [1.631, 9.2, 1], [1.627, 9.28, 1],
  [1.622, 9.315, 1], [1.608, 9.348, 1], [1.585, 9.374, 1], [1.555, 9.39, 1], [1.52, 9.395, 1],
];
const LID = [[1.52, 9.395, 1], [1.47, 9.395, 1], [1.45, 9.392, .97], [1.437, 9.38, .88], [1.425, 9.368, .82], [1.405, 9.364, .88], [1.36, 9.364, 1], [1, 9.368, 1], [.5, 9.371, 1], [.12, 9.372, 1], [.1, 9.368, .9], [.085, 9.362, .85], [0, 9.362, .92]];

function shape(r, y, shade, a) { // thumb tab at the front, living hinge at the back
  const f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), k = Math.PI - f, tab = 1 - smooth(.27, .37, f);
  if (tab > 0) {
    if (y > 8.822 && y < 9.12) r += .085 * tab * (1 - smooth(8.88, 9.1, y)) * (r > 1.6 ? 1 : .6);
    else if (y > 8.59 && y < 8.815) { const d = smooth(8.62, 8.74, y); r -= .05 * tab * d; shade *= 1 - .5 * tab * d; }
  }
  if (y > 8.79 && y < 8.84) { const h = 1 - smooth(.2, .225, k); r += (1.618 - r) * h; shade += (.86 - shade) * h; }
  return [r, y, shade];
}
function shell(rows, cols, top) {
  const pos = [], uv = [], col = [], idx = [], n = rows.length, deep = new THREE.Color('#8a3d00'), c1 = new THREE.Color(), white = new THREE.Color('#fff');
  for (let c = 0; c <= cols; c++) {
    const a = c / cols * Math.PI * 2;
    for (const row of rows) {
      const [r, y, s] = shape(...row, a), x = Math.sin(a) * r, z = Math.cos(a) * r;
      pos.push(x, y, z); if (top) uv.push(x * 1.3, z * 1.3); else uv.push(c / cols * 13, y * 1.3);
      c1.copy(deep).lerp(white, s); col.push(c1.r, c1.g, c1.b); // light bounces warm inside yellow plastic, so creases go amber, not grey
    }
  }
  for (let c = 0; c < cols; c++) for (let i = 0; i < n - 1; i++) { const p = c * n + i, q = p + n; idx.push(p, q, q + 1, p, q + 1, p + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, A = new THREE.Vector3(), B = new THREE.Vector3();
  for (let i = 0; i < n; i++) { A.fromBufferAttribute(N, i).add(B.fromBufferAttribute(N, cols * n + i)).normalize(); N.setXYZ(i, A.x, A.y, A.z); N.setXYZ(cols * n + i, A.x, A.y, A.z); }
  return g;
}
function grain(anisotropy) { // the fine satin texture a steel mould leaves on plastic
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'), d = c.createImageData(S, S), v = Float32Array.from({ length: S * S }, Math.random);
  for (let i = 0; i < S * S; i++) { // average neighbours, wrapping, so it tiles
    const x = i % S, y = i / S | 0; let t = 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) t += v[(y + b + S) % S * S + (x + a + S) % S];
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 128 + (t / 9 - .5) * 420; d.data[i * 4 + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy; return t;
}
function cap(cols, anisotropy) {
  const g = new THREE.Group(), tex = grain(anisotropy);
  const plastic = new THREE.MeshPhysicalMaterial({ color: YELLOW, vertexColors: true, roughness: .36, bumpMap: tex, bumpScale: .12, clearcoat: .3, clearcoatRoughness: .3,
    sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#ffb400') });
  plastic.onBeforeCompile = sh => { // creases lose their shine as well as their colour (blue carries the shade value)
    sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular *= vColor.b * vColor.b; reflectedLight.indirectSpecular *= vColor.b; clearcoatSpecularDirect *= vColor.b * vColor.b; clearcoatSpecularIndirect *= vColor.b; sheenSpecularDirect *= vColor.b; sheenSpecularIndirect *= vColor.b; reflectedLight.directDiffuse *= mix(.25, 1., vColor.b);');
  };
  g.add(new THREE.Mesh(shell(SIDE, cols), plastic), new THREE.Mesh(shell(LID, cols, true), plastic));
  return g;
}

export async function makeBottle({ small, anisotropy }) {
  const map = await new THREE.TextureLoader().loadAsync(`assets/label${small ? '-small' : ''}.webp`);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  const film = new THREE.MeshPhysicalMaterial({ map, roughness: .34, clearcoat: .85, clearcoatRoughness: .12 });
  const root = new THREE.Group(), spin = new THREE.Group(), inner = new THREE.Group();
  root.add(spin); spin.add(inner); inner.position.y = -(H + .03) / 2;
  inner.add(new THREE.Mesh(body(small ? 144 : 224), film));

  inner.add(cap(small ? 160 : 288, anisotropy));
  return { root, spin, height: H };
}
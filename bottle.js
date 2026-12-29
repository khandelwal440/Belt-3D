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

export async function makeBottle({ small, anisotropy }) {
  const map = await new THREE.TextureLoader().loadAsync(`assets/label${small ? '-small' : ''}.webp`);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  const film = new THREE.MeshPhysicalMaterial({ map, roughness: .34, clearcoat: .85, clearcoatRoughness: .12 });
  const plastic = new THREE.MeshPhysicalMaterial({ color: YELLOW, roughness: .42, clearcoat: .25, clearcoatRoughness: .4 });

  const root = new THREE.Group(), spin = new THREE.Group(), inner = new THREE.Group();
  root.add(spin); spin.add(inner); inner.position.y = -(H + .03) / 2;
  inner.add(new THREE.Mesh(body(small ? 144 : 224), film));

  const round = (x, y, r, n = 8) => Array.from({ length: n + 1 }, (_, i) => V(x + Math.cos(i / n * Math.PI / 2) * r, y + Math.sin(i / n * Math.PI / 2) * r));
  inner.add(new THREE.Mesh(new THREE.LatheGeometry([
    V(1.4, TOP - .02), V(1.63, TOP - .01), V(1.65, TOP + .03), V(1.64, 8.2), V(1.61, 8.25), V(1.565, 8.32), V(1.555, 8.46), V(1.575, 8.52), V(1.63, 8.57), V(1.645, 8.6),
    V(1.645, 8.79), V(1.63, 8.805), V(1.6, 8.81), V(1.6, 8.83), V(1.635, 8.835), V(1.645, 8.86), V(1.625, 9.27), ...round(1.505, 9.28, .12), V(0, H),
  ], 128), plastic));
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(1.73, 1.66, .07, 28, 1, false, -.31, .62), plastic); lip.position.y = 8.86; inner.add(lip);
  return { root, spin, height: H };
}
/** THE AREA OVERLAP CHECK AS TYPESCRIPT RAN IT until 2026-12-11 (src/area-overlap.ts at 9d8f9b85, its types stripped by
 *  esbuild), kept as the reference kernel/src/overlap.rs is held to: tests/area-overlap-kernel.test.mjs. Not used by the
 *  application. Its comments, in the TypeScript at that commit, say why each check is as it is. */
function indexRing(ring) {
  let south = Infinity, north = -Infinity;
  for (const p of ring) {
    if (p[1] < south) south = p[1];
    if (p[1] > north) north = p[1];
  }
  const n = Math.max(1, Math.ceil(ring.length / 8)), band = (north - south || 1) / n;
  const bands = Array.from({ length: n }, () => []);
  const at = (y) => Math.min(n - 1, Math.max(0, Math.floor((y - south) / band)));
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i][1], b = ring[i + 1][1];
    for (let k = at(Math.min(a, b)); k <= at(Math.max(a, b)); k++) bands[k].push(i);
  }
  return { ring, south, band, bands };
}
const TOUCH = 1e-12;
function where(ix, p) {
  const k = Math.floor((p[1] - ix.south) / ix.band);
  const edges = ix.bands[Math.min(ix.bands.length - 1, Math.max(0, k))];
  if (!edges || p[1] < ix.south - TOUCH) return "out";
  let inside = false;
  for (const i of edges) {
    const a = ix.ring[i], b = ix.ring[i + 1];
    const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(cross) <= TOUCH * Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])) && p[0] >= Math.min(a[0], b[0]) - TOUCH && p[0] <= Math.max(a[0], b[0]) + TOUCH && p[1] >= Math.min(a[1], b[1]) - TOUCH && p[1] <= Math.max(a[1], b[1]) + TOUCH) return "on";
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? "in" : "out";
}
function partWhere(ix, p) {
  const o = where(ix[0], p);
  if (o !== "in") return o;
  for (const h of ix.slice(1)) {
    const w = where(h, p);
    if (w === "on") return "on";
    if (w === "in") return "out";
  }
  return "in";
}
const probes = (rings) => rings.flatMap((r) => r.slice(0, -1).flatMap((p, i) => [p, [(p[0] + r[i + 1][0]) / 2, (p[1] + r[i + 1][1]) / 2]]));
const boxOf = (ring) => {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const [x, y] of ring) {
    if (x < w) w = x;
    if (x > e) e = x;
    if (y < s) s = y;
    if (y > n) n = y;
  }
  return [w, s, e, n];
};
function gridPart(rings, box) {
  const pts = probes(rings), n = Math.max(1, Math.ceil(Math.sqrt(pts.length / 4)));
  const g = {
    box,
    cols: n,
    rows: n,
    w: (box[2] - box[0] || 1) / n,
    h: (box[3] - box[1] || 1) / n,
    points: Array.from({ length: n * n }, () => []),
    edges: Array.from({ length: n * n }, () => []),
    pointCount: pts.length
  };
  for (const p of pts) g.points[cell(g, p[0], p[1])].push(p);
  for (const r of rings) for (let k = 0; k < r.length - 1; k++) {
    const e = [r[k], r[k + 1]];
    const [c0, r0] = colRow(g, Math.min(e[0][0], e[1][0]), Math.min(e[0][1], e[1][1])), [c1, r1] = colRow(g, Math.max(e[0][0], e[1][0]), Math.max(e[0][1], e[1][1]));
    for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) g.edges[y * g.cols + x].push(e);
  }
  return g;
}
function colRow(g, x, y) {
  return [Math.min(g.cols - 1, Math.max(0, Math.floor((x - g.box[0]) / g.w))), Math.min(g.rows - 1, Math.max(0, Math.floor((y - g.box[1]) / g.h)))];
}
const cell = (g, x, y) => {
  const [c, r] = colRow(g, x, y);
  return r * g.cols + c;
};
const within = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
function inBox(g, b, of, keep) {
  const [c0, r0] = colRow(g, b[0], b[1]), [c1, r1] = colRow(g, b[2], b[3]), out = [], seen = /* @__PURE__ */ new Set();
  for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) for (const t of g[of][y * g.cols + x]) if (!seen.has(t) && keep(t)) {
    seen.add(t);
    out.push(t);
  }
  return out;
}
const pointsIn = (g, b) => inBox(g, b, "points", (p) => within(p, b));
const edgesIn = (g, b) => inBox(g, b, "edges", (e) => Math.max(e[0][0], e[1][0]) >= b[0] && Math.min(e[0][0], e[1][0]) <= b[2] && Math.max(e[0][1], e[1][1]) >= b[1] && Math.min(e[0][1], e[1][1]) <= b[3]).sort((x, y) => Math.min(x[0][0], x[1][0]) - Math.min(y[0][0], y[1][0]));
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const proper = (a, b, c, d) => {
  const d1 = side(c, d, a), d2 = side(c, d, b), d3 = side(a, b, c), d4 = side(a, b, d);
  return (d1 > 0 && d2 < 0 || d1 < 0 && d2 > 0) && (d3 > 0 && d4 < 0 || d3 < 0 && d4 > 0);
};
const westOf = (e) => Math.min(e[0][0], e[1][0]), eastOf = (e) => Math.max(e[0][0], e[1][0]);
const ringEdges = (ring) => ring.slice(0, -1).map((p, k) => [p, ring[k + 1]]).sort((x, y) => westOf(x) - westOf(y));
function selfCrosses(ring) {
  let active = [];
  for (const e of ringEdges(ring)) {
    const x = westOf(e);
    let k = 0;
    for (const o of active) if (eastOf(o) >= x) active[k++] = o;
    active.length = k;
    for (const o of active) {
      if (proper(e[0], e[1], o[0], o[1])) return "crosses";
      if (runAlong(e, o)) return "along";
    }
    active.push(e);
  }
  return crossesAtVertex(ring) ? "crosses" : null;
}
function runAlong(e, o) {
  const [a, b] = e, [c, d] = o;
  if (side(a, b, c) !== 0 || side(a, b, d) !== 0) return false;
  const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
  const lo = Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis])), hi = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]));
  return hi > lo;
}
const distinct = (ring) => {
  const out = ring.filter((p, i) => i === 0 || p[0] !== ring[i - 1][0] || p[1] !== ring[i - 1][1]);
  return out.length > 1 && (out[0][0] !== out.at(-1)[0] || out[0][1] !== out.at(-1)[1]) ? [...out, out[0]] : out;
};
const vertexIndexes = /* @__PURE__ */ new WeakMap();
function vertexIndex(raw) {
  let x = vertexIndexes.get(raw);
  if (x) return x;
  const ring = distinct(raw), n = ring.length - 1, grid = gridPart([ring], boxOf(ring));
  const order = Array.from({ length: Math.max(0, n) }, (_, i) => i).sort((i, j) => ring[i][0] - ring[j][0]);
  x = { ring, n, grid, order, xs: Float64Array.from(order, (i) => ring[i][0]) };
  vertexIndexes.set(raw, x);
  return x;
}
const firstAtLeast = (xs, x) => {
  let lo = 0, hi = xs.length;
  while (lo < hi) {
    const m = lo + hi >> 1;
    if (xs[m] < x) lo = m + 1;
    else hi = m;
  }
  return lo;
};
function crossesAtVertex(A, B) {
  const ia = vertexIndex(A), ib = B ? vertexIndex(B) : ia, ra = ia.ring, rb = ib.ring, na = ia.n, nb = ib.n;
  if (na < 3 || nb < 3) return false;
  const at = (r, n) => (i) => r[(i % n + n) % n];
  const atA = at(ra, na), atB = at(rb, nb);
  const within2 = (ix, box) => {
    if (!box) return ix.order;
    const out = [];
    for (let k = firstAtLeast(ix.xs, box[0]); k < ix.order.length && ix.xs[k] <= box[2]; k++) {
      const i = ix.order[k], y = ix.ring[i][1];
      if (y >= box[1] && y <= box[3]) out.push(i);
    }
    return out;
  };
  const onEdges = (indices, atV, edges) => {
    for (const i of indices) {
      const v = atV(i), before = atV(i - 1), after = atV(i + 1);
      for (const [a, b] of edgesIn(edges, [v[0], v[1], v[0], v[1]])) {
        if (a[0] === v[0] && a[1] === v[1] || b[0] === v[0] && b[1] === v[1]) continue;
        if (side(a, b, v) !== 0) continue;
        if (v[0] < Math.min(a[0], b[0]) || v[0] > Math.max(a[0], b[0]) || v[1] < Math.min(a[1], b[1]) || v[1] > Math.max(a[1], b[1])) continue;
        const s1 = side(a, b, before), s2 = side(a, b, after);
        if (s1 > 0 && s2 < 0 || s1 < 0 && s2 > 0) return true;
      }
    }
    return false;
  };
  const boxB = B ? ib.grid.box : null, boxA = B ? ia.grid.box : null;
  const nearA = within2(ia, boxB);
  if (onEdges(nearA, atA, ib.grid) || B && onEdges(within2(ib, boxA), atB, ia.grid)) return true;
  const key = (p) => `${p[0]},${p[1]}`, where2 = /* @__PURE__ */ new Map();
  for (let j = 0; j < nb; j++) (where2.get(key(atB(j))) ?? where2.set(key(atB(j)), []).get(key(atB(j)))).push(j);
  const angle = (v, p) => Math.atan2(p[1] - v[1], p[0] - v[0]);
  for (const i of nearA) {
    const v = atA(i), js = where2.get(key(v));
    if (!js) continue;
    for (const j of js) {
      if (!B && j <= i) continue;
      const a1 = angle(v, atA(i - 1)), a2 = angle(v, atA(i + 1)), b1 = angle(v, atB(j - 1)), b2 = angle(v, atB(j + 1));
      const lo = Math.min(a1, a2), hi = Math.max(a1, a2), inside = (t) => t > lo && t < hi;
      if ([b1, b2].some((t) => t === a1 || t === a2)) continue;
      if (inside(b1) !== inside(b2)) return true;
    }
  }
  return false;
}
function properlyCross(E, F) {
  const west = westOf, east = eastOf;
  let i = 0, j = 0, activeE = [], activeF = [];
  while (i < E.length || j < F.length) {
    const fromE = j >= F.length || i < E.length && west(E[i]) <= west(F[j]);
    const e = fromE ? E[i++] : F[j++], x = west(e);
    const others = (fromE ? activeF : activeE).filter((o) => east(o) >= x);
    if (fromE) activeF = others;
    else activeE = others;
    for (const o of others) if (proper(e[0], e[1], o[0], o[1])) return true;
    (fromE ? activeE : activeF).push(e);
  }
  return false;
}
const ringOn = (ix, p) => ix.findIndex((r) => where(r, p) === "on");
function anyShareGround(polys) {
  const box = polys.map((rings) => boxOf(rings[0]));
  const indexes = /* @__PURE__ */ new Map(), grids = /* @__PURE__ */ new Map();
  const ix = (i) => {
    let x = indexes.get(i);
    if (!x) {
      x = polys[i].map(indexRing);
      indexes.set(i, x);
    }
    return x;
  };
  const gridOf = (i) => {
    let x = grids.get(i);
    if (!x) {
      x = gridPart(polys[i], box[i]);
      grids.set(i, x);
    }
    return x;
  };
  const wholeOn = (x, pts, at, g) => {
    if (pts.length !== g.pointCount || !at.every((w) => w === "on")) return false;
    const rings = new Set(pts.map((p) => ringOn(ix(x), p)));
    return !(rings.size === 1 && [...rings][0] > 0);
  };
  const order = polys.map((_, i) => i).sort((a, b) => box[a][0] - box[b][0]);
  for (let i = 0; i < order.length; i++) {
    const a = order[i], A = box[a];
    for (let j = i + 1; j < order.length; j++) {
      const b = order[j], B = box[b];
      if (B[0] > A[2]) break;
      if (B[1] > A[3] || A[1] > B[3]) continue;
      const both = [Math.max(A[0], B[0]), Math.max(A[1], B[1]), Math.min(A[2], B[2]), Math.min(A[3], B[3])];
      const sa = gridOf(a), sb = gridOf(b), pa = pointsIn(sa, both), pb = pointsIn(sb, both);
      const inB = pa.map((p) => partWhere(ix(b), p)), inA = pb.map((p) => partWhere(ix(a), p));
      if (inB.includes("in") || inA.includes("in")) return true;
      if (wholeOn(a, pb, inA, sb) || wholeOn(b, pa, inB, sa)) return true;
      if (properlyCross(edgesIn(sa, both), edgesIn(sb, both))) return true;
    }
  }
  return false;
}
function measurementFault(boundary) {
  if (!boundary || boundary.type !== "Polygon" && boundary.type !== "MultiPolygon") return null;
  const parts = boundary.type === "Polygon" ? [boundary.coordinates] : boundary.coordinates;
  for (const rings of parts) for (const ring of rings) {
    const fault = selfCrosses(ring);
    if (fault === "crosses") return "A ring of this outline crosses itself, as it was published, so its area would be neither side's.";
    if (fault === "along") return "A ring of this outline runs back along itself, as it was published, so its area would count that ground twice.";
  }
  for (const rings of parts) {
    if (rings.length < 2) continue;
    const box = boxOf(rings[0]), [w, s, e, n] = box, shell = indexRing(rings[0]), shellGrid = gridPart([rings[0]], box);
    for (const hole of rings.slice(1)) {
      const hb = boxOf(hole), [hw, hs, he, hn] = hb;
      if (hw < w || hs < s || he > e || hn > n || probes([hole]).some((p) => where(shell, p) === "out") || properlyCross(edgesIn(shellGrid, hb), ringEdges(hole)) || crossesAtVertex(rings[0], hole))
        return "A hole in this outline lies outside its part, as it was published, so its area would take away ground the part never covered.";
    }
    if (rings.length > 2 && anyShareGround(rings.slice(1).map((h) => [h])))
      return "Two holes in one part of this outline share ground, as it was published, so its area would take that ground away twice.";
  }
  if (parts.length > 1 && anyShareGround(parts))
    return "Two parts of this outline share ground, as it was published, so its area would count that ground twice.";
  return null;
}
export {
  measurementFault
};

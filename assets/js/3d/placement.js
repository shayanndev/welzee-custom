/**
 * assets/js/3d/placement.js
 *
 * Free placement: text and logos ("layers") can sit ANYWHERE on the 3D garment.
 * Each layer has its own artwork canvas, texture and decal mesh, anchored at a
 * point + surface direction on the model. Customers move a layer by dragging it
 * on the model (or tapping a new spot) and set size / rotation with sliders.
 *
 * Speed: every fabric mesh gets a uniform grid of its triangles (built once per
 * model), so ray picks and decal rebuilds only touch the triangles near the
 * layer instead of the whole mesh (the hoodie has ~200k triangles).
 *
 * No placement limits on purpose: the shop confirms every design by email
 * before production. Spot names ("Left sleeve", "Upper back") are only a hint
 * for the production team; the order also carries four rendered views.
 */

import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

/* ============================ SETTINGS (owner can change) ============================ */
export const PLACEMENT_CONFIG = {
    maxLayers: 12,                 // text + logos per product
    maxLogos: 6,                   // logos per order (must match MAX_LOGOS in api/submit_order_3d.php)
    defaultWidthCm: { text: 14, logo: 9 },
    minWidthCm: 1.5,
    // Largest width a layer can get, per product (cm). Products not listed use _default.
    // Slider range per product (cm). Products not listed use _default.
    maxWidthCm: { cap: 14, visor: 10, bag: 36, _default: 40 },
    // Typed custom width can go up to this (cm), for large or all-over prints.
    // Must stay <= the size limit in api/submit_order_3d.php (200 cm).
    customMaxWidthCm: { cap: 25, visor: 20, bag: 60, _default: 100 },
    smallDefault: { cap: 0.55, visor: 0.5 },   // default size factor on small products
    // Spot names: a point counts as "sleeve" when |x| / half width >= this value
    // (measured on the current models; the hoodie is modelled with its arms spread).
    // Tune with ?debug=1 (shows the value under the pointer).
    sleeveFrom: { tshirt: 0.58, polo: 0.6, hoodie: 0.45, varsity: 0.55 },
    // Spots grouped into price areas: every decorated area after the first costs extra.
    selectedColor: '#22c55e'
};

const HARDWARE_RE = /zipper|metal|hardware|eyelet|button|puller|string|cord|aglet|slider|teeth/i;
const GARMENTS = ['tshirt', 'polo', 'hoodie', 'varsity'];
const TEX_MAX = 1024;      // longest side of a layer's artwork canvas (px)
const BUMP_MAX = 512;
const TAP_PX = 7, TAP_MS = 450;

/* ================================ triangle grid ================================ */

/** Plain Float32Array copy of a (possibly interleaved / normalised) attribute. */
function plainArray(attr) {
    if (!attr) return null;
    if (!attr.isInterleavedBufferAttribute && !attr.normalized && attr.array instanceof Float32Array && attr.itemSize === 3) {
        return attr.array;
    }
    const out = new Float32Array(attr.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < attr.count; i++) { v.fromBufferAttribute(attr, i); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    return out;
}

/**
 * Uniform grid over one mesh's triangles, in the mesh's local space.
 * queryBox(): triangles whose bounds touch a box. raycast(): nearest hit (both faces).
 */
class TriangleGrid {
    constructor(mesh) {
        const geo = mesh.geometry;
        this.pos = plainArray(geo.attributes.position);
        this.nrm = plainArray(geo.attributes.normal);
        this.idx = geo.index ? geo.index.array : null;
        this.triCount = this.idx ? this.idx.length / 3 : geo.attributes.position.count / 3;

        if (!geo.boundingBox) geo.computeBoundingBox();
        const b = geo.boundingBox;
        const size = new THREE.Vector3().subVectors(b.max, b.min);
        const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
        const cell = maxDim / 40;
        this.min = b.min.clone().addScalar(-cell * 0.01);
        this.n = [0, 1, 2].map((a) => Math.max(1, Math.min(64, Math.ceil((size.getComponent(a) + cell * 0.02) / cell))));
        this.cell = [0, 1, 2].map((a) => (size.getComponent(a) + cell * 0.02) / this.n[a]);

        const [nx, ny, nz] = this.n, cells = nx * ny * nz;
        const counts = new Uint32Array(cells + 1);
        const ranges = new Int32Array(this.triCount * 6);
        for (let t = 0; t < this.triCount; t++) {
            this._triRange(t, ranges, t * 6);
            const r = t * 6;
            for (let z = ranges[r + 4]; z <= ranges[r + 5]; z++)
                for (let y = ranges[r + 2]; y <= ranges[r + 3]; y++)
                    for (let x = ranges[r]; x <= ranges[r + 1]; x++) counts[(z * ny + y) * nx + x + 1]++;
        }
        for (let c = 0; c < cells; c++) counts[c + 1] += counts[c];
        const fill = counts.slice(0, cells);
        this.start = counts;
        this.items = new Uint32Array(counts[cells]);
        for (let t = 0; t < this.triCount; t++) {
            const r = t * 6;
            for (let z = ranges[r + 4]; z <= ranges[r + 5]; z++)
                for (let y = ranges[r + 2]; y <= ranges[r + 3]; y++)
                    for (let x = ranges[r]; x <= ranges[r + 1]; x++) this.items[fill[(z * ny + y) * nx + x]++] = t;
        }
        this.stamp = new Uint32Array(this.triCount);
        this.query = 0;
    }

    vi(t, k) { return this.idx ? this.idx[t * 3 + k] : t * 3 + k; }

    _cellOf(v, a) { return Math.max(0, Math.min(this.n[a] - 1, Math.floor((v - this.min.getComponent(a)) / this.cell[a]))); }

    _triRange(t, out, o) {
        const p = this.pos;
        for (let a = 0; a < 3; a++) {
            const v0 = p[this.vi(t, 0) * 3 + a], v1 = p[this.vi(t, 1) * 3 + a], v2 = p[this.vi(t, 2) * 3 + a];
            out[o + a * 2] = this._cellOf(Math.min(v0, v1, v2), a);
            out[o + a * 2 + 1] = this._cellOf(Math.max(v0, v1, v2), a);
        }
    }

    /** Calls fn(t) once for every triangle in cells touching [min, max] (local space). */
    queryBox(min, max, fn) {
        if (++this.query === 0xffffffff) { this.stamp.fill(0); this.query = 1; }
        const q = this.query, [nx, ny] = this.n;
        const x0 = this._cellOf(min.x, 0), x1 = this._cellOf(max.x, 0);
        const y0 = this._cellOf(min.y, 1), y1 = this._cellOf(max.y, 1);
        const z0 = this._cellOf(min.z, 2), z1 = this._cellOf(max.z, 2);
        for (let z = z0; z <= z1; z++)
            for (let y = y0; y <= y1; y++)
                for (let x = x0; x <= x1; x++) {
                    const c = (z * ny + y) * nx + x;
                    for (let i = this.start[c], e = this.start[c + 1]; i < e; i++) {
                        const t = this.items[i];
                        if (this.stamp[t] === q) continue;
                        this.stamp[t] = q;
                        fn(t);
                    }
                }
    }

    /**
     * Ray (local space) vs triangles: Amanatides-Woo walk through the cells. Only
     * outward-facing triangles count (by vertex normals), so a ray through a gap or an
     * opening never lands on the inside of the garment.
     */
    raycast(origin, dir) {
        const max = [0, 1, 2].map((a) => this.min.getComponent(a) + this.n[a] * this.cell[a]);
        let tEnter = 0, tExit = Infinity;
        for (let a = 0; a < 3; a++) {
            const o = origin.getComponent(a), d = dir.getComponent(a), lo = this.min.getComponent(a);
            if (Math.abs(d) < 1e-12) { if (o < lo || o > max[a]) return null; continue; }
            let t0 = (lo - o) / d, t1 = (max[a] - o) / d;
            if (t0 > t1) [t0, t1] = [t1, t0];
            tEnter = Math.max(tEnter, t0); tExit = Math.min(tExit, t1);
        }
        if (tEnter > tExit) return null;

        const cell = [], step = [], tMax = [], tDelta = [];
        for (let a = 0; a < 3; a++) {
            const o = origin.getComponent(a) + dir.getComponent(a) * (tEnter + 1e-9), d = dir.getComponent(a);
            cell[a] = this._cellOf(o, a);
            step[a] = d > 0 ? 1 : d < 0 ? -1 : 0;
            const edge = this.min.getComponent(a) + (cell[a] + (d > 0 ? 1 : 0)) * this.cell[a];
            tMax[a] = d !== 0 ? (edge - origin.getComponent(a)) / d : Infinity;
            tDelta[a] = d !== 0 ? this.cell[a] / Math.abs(d) : Infinity;
        }

        if (++this.query === 0xffffffff) { this.stamp.fill(0); this.query = 1; }
        const q = this.query, [nx, ny] = this.n;
        let best = null;
        for (let guard = 0; guard < 512; guard++) {
            const c = (cell[2] * ny + cell[1]) * nx + cell[0];
            for (let i = this.start[c], e = this.start[c + 1]; i < e; i++) {
                const t = this.items[i];
                if (this.stamp[t] === q) continue;
                this.stamp[t] = q;
                const h = this._hitTri(t, origin, dir);
                if (h && (!best || h.t < best.t) && this.facing(t, dir.x, dir.y, dir.z) < 0) best = h;
            }
            const a = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : (tMax[1] < tMax[2] ? 1 : 2);
            if (best && best.t <= tMax[a]) break;          // nothing nearer can follow
            if (tMax[a] > tExit) break;
            cell[a] += step[a];
            if (cell[a] < 0 || cell[a] >= this.n[a]) break;
            tMax[a] += tDelta[a];
        }
        return best;
    }

    /** Möller-Trumbore, both faces. */
    _hitTri(t, o, d) {
        const p = this.pos, a = this.vi(t, 0) * 3, b = this.vi(t, 1) * 3, c = this.vi(t, 2) * 3;
        const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2];
        const e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
        const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-14) return null;
        const inv = 1 / det;
        const sx = o.x - p[a], sy = o.y - p[a + 1], sz = o.z - p[a + 2];
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) return null;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (d.x * qx + d.y * qy + d.z * qz) * inv;
        if (v < 0 || u + v > 1) return null;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (tt <= 1e-7) return null;
        return { t: tt, tri: t, u, v };
    }

    /** Interpolated vertex normal (local), else face normal. */
    normalAt(h, out) {
        const a = this.vi(h.tri, 0) * 3, b = this.vi(h.tri, 1) * 3, c = this.vi(h.tri, 2) * 3;
        if (this.nrm) {
            const n = this.nrm, w = 1 - h.u - h.v;
            out.set(n[a] * w + n[b] * h.u + n[c] * h.v, n[a + 1] * w + n[b + 1] * h.u + n[c + 1] * h.v, n[a + 2] * w + n[b + 2] * h.u + n[c + 2] * h.v);
            if (out.lengthSq() > 1e-12) return out.normalize();
        }
        return this.faceNormal(h.tri, out);
    }

    /** Area-weighted (unnormalised) face normal. */
    faceNormal(t, out) {
        const p = this.pos, a = this.vi(t, 0) * 3, b = this.vi(t, 1) * 3, c = this.vi(t, 2) * 3;
        const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2];
        const e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
        return out.set(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x);
    }

    /** Vertex-normal sum of a triangle (for the facing test). */
    facing(t, nx, ny, nz) {
        const a = this.vi(t, 0) * 3, b = this.vi(t, 1) * 3, c = this.vi(t, 2) * 3;
        if (this.nrm) {
            const n = this.nrm;
            return (n[a] + n[b] + n[c]) * nx + (n[a + 1] + n[b + 1] + n[c + 1]) * ny + (n[a + 2] + n[b + 2] + n[c + 2]) * nz;
        }
        const f = this.faceNormal(t, _v1);
        return f.x * nx + f.y * ny + f.z * nz;
    }
}

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

/** Layer text: at most 4 lines and 120 characters, no control characters. */
function cleanText(t) {
    return String(t).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
        .split('\n').slice(0, 4).join('\n').slice(0, 120);
}

function stripImage(r) { const { image, ...rest } = r; return rest; }

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

/** Price area for a spot name the customer picked. */
function areaOfLabel(label) {
    const s = label.toLowerCase();
    if (s.includes('sleeve')) return s.includes('right') ? 'sleeve-right' : 'sleeve-left';
    if (s === 'hood') return 'hood';
    if (s.includes('collar') && !s.includes('below')) return 'collar';
    if (s.includes('nape') || s.includes('back') || s === 'strap') return 'back';
    if (s.includes('side')) return s.includes('right') ? 'side-right' : 'side-left';
    if (s.includes('peak') || s.includes('brim')) return 'brim';
    if (s === 'top') return 'top';
    if (s === 'handle') return 'handle';
    return 'front';
}

/* ================================ the manager ================================ */

let nextId = 1;

export class PlacementManager {
    constructor(viewer) {
        this.viewer = viewer;
        this.root = null;              // current model group
        this.productId = null;
        this.parts = [];               // [{ mesh, grid|null, box (world) }]
        this.box = new THREE.Box3();   // model bounds (world, no decals)
        this.store = {};               // productId -> layers[]
        this.layers = [];
        this.selectedId = null;
        this.method = 'embroidery';
        this.listeners = new Set();
        this.drag = null;
        this.hist = {};                // productId -> { base, past[], future[] } (undo / redo)
        this._commitTimer = 0;
        this.debug = /[?&]debug=1(?:&|$)/.test(window.location.search);
        this._ripple = Array.from({ length: 6 }, (_, k) => 5 * Math.sin((2 * Math.PI * k) / 6));
    }

    /* ---------------------------- events ---------------------------- */

    /** fn(type, layer): 'add' | 'remove' | 'change' | 'move' | 'select' | 'clear' | 'product' */
    on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    emit(type, layer) { for (const fn of this.listeners) { try { fn(type, layer); } catch (e) { console.error(e); } } }

    /* ---------------------------- model ---------------------------- */

    /** Called by the viewer after a product model is in the scene and normalised. */
    setModel(root, productId) {
        for (const l of this.layers) this._removeMesh(l);
        this.root = root;
        this.productId = productId;
        this.layers = this.store[productId] || (this.store[productId] = []);
        if (this.selectedId && !this.layers.some((l) => l.id === this.selectedId)) this.selectedId = null;

        root.updateMatrixWorld(true);
        this.parts = [];
        this.box.makeEmpty();
        root.traverse((ch) => {
            if (!ch.isMesh || !ch.geometry || !ch.geometry.attributes.position || ch.name === 'artworkDecal') return;
            if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
            const box = ch.geometry.boundingBox.clone().applyMatrix4(ch.matrixWorld);
            this.box.union(box);
            const n = ch.name || '', m = (Array.isArray(ch.material) ? ch.material[0] : ch.material)?.name || '';
            if (HARDWARE_RE.test(n) || HARDWARE_RE.test(m)) return;
            this.parts.push({ mesh: ch, grid: null, box });
        });
        for (const l of this.layers) this._renderArt(l), this._build(l);
        if (!this.hist[productId]) this.hist[productId] = { base: this._snapshot(), past: [], future: [] };
        this.emit('product');
        this.viewer?.requestRender?.();
    }

    _grid(part) {
        if (!part.grid) {
            const t0 = performance.now();
            part.grid = part.mesh.userData.welzeeGrid || (part.mesh.userData.welzeeGrid = new TriangleGrid(part.mesh));
            if (this.debug) console.info(`[Welzee placement] grid for "${part.mesh.name}" in ${(performance.now() - t0).toFixed(0)} ms`);
        }
        return part.grid;
    }

    /* ---------------------------- layers ---------------------------- */

    getLayers() { return this.layers.slice(); }
    getLayer(id) { return this.layers.find((l) => l.id === id) || null; }
    getSelected() { return this.getLayer(this.selectedId); }
    /** Logos on the current product (the order sends the current product only). */
    logoCount() { return this.layers.filter((l) => l.kind === 'logo').length; }

    maxWidthCm() { return PLACEMENT_CONFIG.maxWidthCm[this.productId] || PLACEMENT_CONFIG.maxWidthCm._default; }
    customMaxWidthCm() { return PLACEMENT_CONFIG.customMaxWidthCm[this.productId] || PLACEMENT_CONFIG.customMaxWidthCm._default; }

    /**
     * Adds a layer. spec: { kind:'text', text, font, color } | { kind:'logo', image, data, name }.
     * at: optional { x, y } client px to place it there; otherwise the centre of the view.
     * Returns the layer, or a string with the reason it could not be added.
     */
    addLayer(spec, at) {
        if (!this.root) return 'The 3D view is still loading. Please try again in a moment.';
        if (this.layers.length >= PLACEMENT_CONFIG.maxLayers) return `You can add up to ${PLACEMENT_CONFIG.maxLayers} text and logo layers per product.`;
        if (spec.kind === 'logo' && this.logoCount() >= PLACEMENT_CONFIG.maxLogos) return `You can upload up to ${PLACEMENT_CONFIG.maxLogos} logos per order.`;

        const small = PLACEMENT_CONFIG.smallDefault[this.productId] || 1;
        const layer = this._newLayer({
            kind: spec.kind, text: spec.text, font: spec.font, color: spec.color,
            image: spec.image, data: spec.data, name: spec.name,
            widthM: Math.min(this.maxWidthCm(), PLACEMENT_CONFIG.defaultWidthCm[spec.kind] * small) / 100
        });
        const hit = at ? this.hitGarment(at.x, at.y) : this._viewCentreHit();
        layer.anchor = hit ? this._anchorFrom(hit, layer.widthM) : this._defaultAnchor();
        this.layers.push(layer);
        this.selectedId = layer.id;
        for (const l of this.layers) if (l !== layer) this._renderArt(l);   // drop old selection frame
        this._renderArt(layer);
        this._build(layer);
        if (!this._quiet) this._commit();
        this.emit('add', layer);
        this.emit('select', layer);
        return layer;
    }

    /** Layer object from a plain record (new layers, undo, saved designs). */
    _newLayer(r) {
        const l = {
            id: r.id || 'L' + (nextId++),
            kind: r.kind === 'logo' ? 'logo' : 'text',
            text: cleanText(r.text || ''),
            font: r.font || 'Inter',
            color: /^#[0-9a-f]{6}$/i.test(r.color || '') ? r.color : '#111827',
            image: r.image || null,
            data: r.data || '',
            name: r.name || '',
            spot: r.spot || '',                 // customer's own spot name ('' = detected)
            rotation: Number.isFinite(r.rotation) ? r.rotation : 0,
            widthM: Number.isFinite(r.widthM) ? r.widthM : 0.1,
            anchor: r.p && r.n ? { p: new THREE.Vector3(...r.p), n: new THREE.Vector3(...r.n).normalize() } : null,
            canvas: document.createElement('canvas'),
            aspect: 1,
            texture: null, bumpCanvas: null, bumpTexture: null, material: null, mesh: null
        };
        const m = /^L(\d+)$/.exec(l.id);
        if (m) nextId = Math.max(nextId, +m[1] + 1);
        this._makeMaterial(l);
        return l;
    }

    /** patch: { text, font, color, widthCm, rotation } */
    updateLayer(id, patch) {
        const l = this.getLayer(id);
        if (!l) return;
        let art = false, geo = false;
        if (typeof patch.text === 'string' && cleanText(patch.text) && cleanText(patch.text) !== l.text) { l.text = cleanText(patch.text); art = true; }
        let meta = false;
        if (typeof patch.spot === 'string' && patch.spot !== l.spot) { l.spot = patch.spot.slice(0, 40); meta = true; }
        if (typeof patch.font === 'string' && patch.font !== l.font) { l.font = patch.font; art = true; }
        if (typeof patch.color === 'string' && /^#[0-9a-f]{6}$/i.test(patch.color)) { l.color = patch.color; art = true; }
        if (Number.isFinite(patch.widthCm)) {
            const cm = Math.max(PLACEMENT_CONFIG.minWidthCm, Math.min(this.customMaxWidthCm(), patch.widthCm));
            if (Math.abs(cm / 100 - l.widthM) > 1e-5) { l.widthM = cm / 100; geo = true; }
        }
        if (Number.isFinite(patch.rotation)) {
            const r = ((patch.rotation + 180) % 360 + 360) % 360 - 180;
            if (r !== l.rotation) { l.rotation = r; geo = true; }
        }
        const aspect = l.aspect;
        if (art) this._renderArt(l);
        if (art && Math.abs(aspect - l.aspect) > 1e-4) geo = true;
        if (geo) this._build(l);
        if (art || geo || meta) {
            this.viewer?.requestRender?.();
            this._commitSoon();
            this.emit('change', l);
        }
    }

    removeLayer(id) {
        const i = this.layers.findIndex((l) => l.id === id);
        if (i < 0) return;
        const [l] = this.layers.splice(i, 1);
        this._dispose(l);
        if (this.selectedId === id) this.selectedId = null;
        this.viewer?.requestRender?.();
        this._commit();
        this.emit('remove', l);
    }

    clear() {
        for (const l of this.layers) this._dispose(l);
        this.layers.length = 0;
        this.selectedId = null;
        this.viewer?.requestRender?.();
        this._commit();
        this.emit('clear');
    }

    /** "Start over": removes every layer of every product and forgets the undo history. */
    clearAll() {
        for (const l of this.layers) this._dispose(l);
        for (const k in this.store) this.store[k].length = 0;
        this.hist = {};
        if (this.productId) this.hist[this.productId] = { base: [], past: [], future: [] };
        this.selectedId = null;
        this.viewer?.requestRender?.();
        this.emit('clear');
        this.emit('history');
    }

    /** Copy of a layer, a little lower on the garment. */
    duplicate(id) {
        const src = this.getLayer(id);
        if (!src) return null;
        this._quiet = true;
        let res;
        try { res = this.addLayer({ kind: src.kind, text: src.text, font: src.font, color: src.color, image: src.image, data: src.data, name: src.name }); }
        finally { this._quiet = false; }
        if (typeof res === 'string') return res;
        res.widthM = src.widthM;
        res.rotation = src.rotation;
        const p = src.anchor.p.clone(), n = src.anchor.n.clone();
        const down = _v1.set(0, -1, 0).addScaledVector(n, n.y).normalize();   // "down" along the surface
        p.addScaledVector(down, src.widthM / src.aspect + 0.01);
        res.anchor = this._snapAnchor(p, n, res.widthM) || { p: src.anchor.p.clone(), n };
        this._build(res);
        this._commit();
        this.emit('change', res);
        return res;
    }

    select(id) {
        const next = id && this.getLayer(id) ? id : null;
        if (next === this.selectedId) return;
        const prev = this.getSelected();
        this.selectedId = next;
        if (prev) this._renderArt(prev);
        const cur = this.getSelected();
        if (cur) this._renderArt(cur);
        this.viewer?.requestRender?.();
        this.emit('select', cur);
    }

    /** Runs fn with no selection frame drawn (for order snapshots). */
    withoutSelection(fn) {
        const id = this.selectedId;
        if (!id) return fn();
        this.selectedId = null;
        const l = this.getLayer(id);
        if (l) this._renderArt(l);
        try { return fn(); } finally {
            this.selectedId = id;
            if (l) this._renderArt(l);
            this.viewer?.requestRender?.();
        }
    }

    setDesignMethod(method) {
        this.method = method === 'print' ? 'print' : 'embroidery';
        for (const k in this.store) for (const l of this.store[k]) { this._applyMethod(l); this._renderArt(l); }
        this.viewer?.requestRender?.();
    }

    /* ---------------------------- artwork ---------------------------- */

    _makeMaterial(l) {
        l.material = new THREE.MeshStandardMaterial({
            transparent: true, depthTest: true, depthWrite: false,
            polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.FrontSide
        });
        l.bumpCanvas = document.createElement('canvas');
        this._applyMethod(l);
    }

    _applyMethod(l) {
        const m = l.material;
        if (!m) return;
        if (this.method === 'embroidery') { m.roughness = 0.45; m.metalness = 0.08; m.bumpScale = 0.6; }
        else { m.roughness = 0.85; m.metalness = 0.02; m.bumpMap = null; m.bumpScale = 0; }
        m.needsUpdate = true;
    }

    /** Draws the layer's artwork (and the selection frame) into its canvas + textures. */
    _renderArt(l) {
        const c = l.canvas;
        let w, h, draw;
        if (l.kind === 'text') {
            const font = (px) => `600 ${px}px "${l.font}", Arial, sans-serif`;
            const ctx0 = c.getContext('2d');
            ctx0.font = font(100);
            const lines = (l.text || ' ').split('\n');
            const tw = Math.max(1, ...lines.map((t) => ctx0.measureText(t || ' ').width));
            const px = Math.max(24, Math.min(160, (TEX_MAX * 0.88) / (tw / 100), (TEX_MAX * 0.88) / (lines.length * 1.2)));
            const pad = Math.round(px * 0.18), lh = px * 1.2;
            w = Math.ceil((tw * px) / 100 + pad * 2);
            h = Math.ceil(lh * (lines.length - 1) + px * 1.3 + pad * 2);
            draw = (ctx) => {
                ctx.font = font(px);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = l.color;
                const y0 = h / 2 - (lh * (lines.length - 1)) / 2 + px * 0.04;
                lines.forEach((t, i) => ctx.fillText(t, w / 2, y0 + i * lh));
            };
            if (document.fonts && !document.fonts.check(font(px)) && !l._fontWait) {
                l._fontWait = true;
                document.fonts.load(font(px)).then(() => { l._fontWait = false; this._renderArt(l); this.viewer?.requestRender?.(); }, () => {});
            }
        } else {
            const img = l.image;
            const iw = img?.naturalWidth || img?.width || 1, ih = img?.naturalHeight || img?.height || 1;
            const s = Math.min(1, (TEX_MAX * 0.9) / Math.max(iw, ih));
            const pad = Math.round(Math.max(iw, ih) * s * 0.05);
            w = Math.ceil(iw * s + pad * 2);
            h = Math.ceil(ih * s + pad * 2);
            draw = (ctx) => { if (img) ctx.drawImage(img, pad, pad, iw * s, ih * s); };
        }

        const resized = c.width !== w || c.height !== h;
        if (resized) { c.width = w; c.height = h; }
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        draw(ctx);
        l.aspect = w / h;

        if (this.method === 'embroidery') this._bump(l, resized);
        if (l.id === this.selectedId) this._frame(ctx, w, h);

        // A canvas that changed size needs a new texture (WebGL2 storage is fixed-size)
        if (resized || !l.texture) {
            if (l.texture) l.texture.dispose();
            l.texture = new THREE.CanvasTexture(c);
            l.texture.colorSpace = THREE.SRGBColorSpace;
            l.texture.minFilter = THREE.LinearMipmapLinearFilter;
            l.texture.anisotropy = Math.min(4, this.viewer?.renderer?.capabilities?.getMaxAnisotropy?.() || 1);
            l.material.map = l.texture;
            l.material.needsUpdate = true;
        } else {
            l.texture.needsUpdate = true;
        }
    }

    /** Selection frame: dashed green border with corner marks. */
    _frame(ctx, w, h) {
        const lw = Math.max(3, Math.round(Math.max(w, h) / 120));
        ctx.save();
        ctx.strokeStyle = PLACEMENT_CONFIG.selectedColor;
        ctx.lineWidth = lw;
        ctx.setLineDash([lw * 3, lw * 2]);
        ctx.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
        ctx.setLineDash([]);
        ctx.fillStyle = PLACEMENT_CONFIG.selectedColor;
        const k = lw * 4;
        for (const [x, y] of [[0, 0], [w - k, 0], [0, h - k], [w - k, h - k]]) ctx.fillRect(x, y, k, k);
        ctx.restore();
    }

    /** Embroidery height map from the artwork alpha (raised plateau + thread ripple). */
    _bump(l, resized) {
        const s = Math.min(1, BUMP_MAX / Math.max(l.canvas.width, l.canvas.height));
        const w = Math.max(8, Math.round(l.canvas.width * s)), h = Math.max(8, Math.round(l.canvas.height * s));
        const bc = l.bumpCanvas;
        const newSize = bc.width !== w || bc.height !== h;
        if (newSize) { bc.width = w; bc.height = h; }
        const ctx = bc.getContext('2d', { willReadFrequently: true });
        ctx.clearRect(0, 0, w, h);
        ctx.filter = 'blur(1.5px)';
        ctx.drawImage(l.canvas, 0, 0, w, h);
        ctx.filter = 'none';
        try {
            const img = ctx.getImageData(0, 0, w, h), d = img.data, r = this._ripple;
            for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
                const v = 128 + (d[i + 3] / 255) * (26 + r[(x + y) % r.length]);
                d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
            }
            ctx.putImageData(img, 0, 0);
        } catch (e) { /* tainted canvas: flat bump */ }
        if (newSize || resized || !l.bumpTexture) {
            if (l.bumpTexture) l.bumpTexture.dispose();
            l.bumpTexture = new THREE.CanvasTexture(bc);
            l.bumpTexture.minFilter = THREE.LinearMipmapLinearFilter;
        } else {
            l.bumpTexture.needsUpdate = true;
        }
        l.material.bumpMap = l.bumpTexture;
        l.material.needsUpdate = true;
    }

    /* ---------------------------- geometry ---------------------------- */

    /** Projector basis: z = surface direction, y = "up" along the surface, rotated by the layer angle. */
    _orientation(l) {
        const n = l.anchor.n;
        const up = Math.abs(n.y) > 0.95 ? _v1.set(0, 0, -Math.sign(n.y)) : _v1.set(0, 1, 0);
        const y = _v2.copy(up).addScaledVector(n, -up.dot(n)).normalize();
        const x = _v3.crossVectors(y, n).normalize();
        const a = THREE.MathUtils.degToRad(-l.rotation);       // positive = clockwise, as on screen
        const c = Math.cos(a), s = Math.sin(a);
        const xr = new THREE.Vector3().copy(x).multiplyScalar(c).addScaledVector(y, s);
        const yr = new THREE.Vector3().copy(y).multiplyScalar(c).addScaledVector(x, -s);
        _m1.makeBasis(xr, yr, n);
        return new THREE.Euler().setFromRotationMatrix(_m1);
    }

    _size(l) {
        const w = l.widthM, h = w / l.aspect;
        return new THREE.Vector3(w, h, THREE.MathUtils.clamp(Math.max(w, h) * 0.45, 0.03, 0.16));
    }

    /** (Re)builds the layer's decal mesh from nearby, outward-facing triangles only. */
    _build(l) {
        this._removeMesh(l);
        if (!this.root || !l.anchor) return;
        const p = l.anchor.p, n = l.anchor.n;
        const orientation = this._orientation(l), size = this._size(l);
        const proj = _m2.makeRotationFromEuler(orientation).setPosition(p);
        const hx = size.x * 0.54, hy = size.y * 0.54, hz = size.z * 0.54;
        const worldBox = new THREE.Box3();
        for (const cx of [-hx, hx]) for (const cy of [-hy, hy]) for (const cz of [-hz, hz]) worldBox.expandByPoint(_v1.set(cx, cy, cz).applyMatrix4(proj));

        const geos = [];
        for (const part of this.parts) {
            if (!part.box.intersectsBox(worldBox)) continue;
            const grid = this._grid(part);
            const inv = _m1.copy(part.mesh.matrixWorld).invert();
            const local = worldBox.clone().applyMatrix4(inv);
            const nl = _v2.copy(n).transformDirection(inv);
            const chosen = [];
            grid.queryBox(local.min, local.max, (t) => {
                if (grid.facing(t, nl.x, nl.y, nl.z) > 0) chosen.push(grid.vi(t, 0), grid.vi(t, 1), grid.vi(t, 2));
            });
            if (!chosen.length) continue;
            const sub = new THREE.BufferGeometry();
            sub.setAttribute('position', part.mesh.geometry.attributes.position);
            sub.setAttribute('normal', part.mesh.geometry.attributes.normal);
            sub.setIndex(new THREE.BufferAttribute(new Uint32Array(chosen), 1));
            const proxy = new THREE.Mesh(sub);
            proxy.matrixWorld.copy(part.mesh.matrixWorld);
            try {
                const g = new DecalGeometry(proxy, p, orientation, size);
                if (g.attributes.position.count > 0) geos.push(g); else g.dispose();
            } catch (e) { /* skip mesh */ }
        }
        if (!geos.length) return;
        const merged = geos.length > 1 ? BufferGeometryUtils.mergeGeometries(geos) : geos[0];
        if (geos.length > 1) geos.forEach((g) => g.dispose());
        merged.applyMatrix4(_m1.copy(this.root.matrixWorld).invert());
        const mesh = new THREE.Mesh(merged, l.material);
        mesh.name = 'artworkDecal';
        mesh.userData.layerId = l.id;
        mesh.renderOrder = 1 + this.layers.indexOf(l);
        this.root.add(mesh);
        l.mesh = mesh;
    }

    _removeMesh(l) {
        if (!l.mesh) return;
        l.mesh.geometry.dispose();
        if (l.mesh.parent) l.mesh.parent.remove(l.mesh);
        l.mesh = null;
    }

    _dispose(l) {
        this._removeMesh(l);
        l.texture?.dispose(); l.bumpTexture?.dispose(); l.material?.dispose();
    }

    /* ---------------------------- picking ---------------------------- */

    _rayFrom(clientX, clientY) {
        const cam = this.viewer.camera, el = this.viewer.renderer.domElement;
        const r = el.getBoundingClientRect();
        _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
        _ray.setFromCamera(_ndc, cam);
        return _ray.ray;
    }

    /** Nearest garment hit under a client point: { point, normal (outward, world), dist } or null. */
    hitGarment(clientX, clientY) {
        return this._hitRay(this._rayFrom(clientX, clientY));
    }

    _hitRay(ray) {
        let best = null;
        const o = new THREE.Vector3(), d = new THREE.Vector3();
        for (const part of this.parts) {
            if (ray.intersectsBox(part.box) === false) continue;
            const grid = this._grid(part);
            const inv = _m1.copy(part.mesh.matrixWorld).invert();
            o.copy(ray.origin).applyMatrix4(inv);
            d.copy(ray.direction).transformDirection(inv);
            const h = grid.raycast(o, d);
            if (!h) continue;
            const point = o.clone().addScaledVector(d, h.t).applyMatrix4(part.mesh.matrixWorld);
            const dist = point.distanceTo(ray.origin);
            if (best && dist >= best.dist) continue;
            const normal = grid.normalAt(h, new THREE.Vector3()).transformDirection(part.mesh.matrixWorld);
            if (normal.dot(ray.direction) > 0) normal.negate();              // face the viewer
            best = { point, normal, dist, part, toEye: ray.direction.clone().negate() };
        }
        return best;
    }

    /** Layer under a client point (only if not hidden behind the garment). */
    pickLayer(clientX, clientY) {
        if (!this.layers.length) return null;
        const ray = this._rayFrom(clientX, clientY);
        const meshes = this.layers.map((l) => l.mesh).filter(Boolean);
        if (!meshes.length) return null;
        _ray.ray.copy(ray);
        const hits = _ray.intersectObjects(meshes, false);
        if (!hits.length) return null;
        const g = this._hitRay(ray);
        // Topmost layer at that spot: the last drawn among hits at (almost) the same depth
        const near = hits.filter((h) => h.distance <= hits[0].distance + 0.004);
        if (g && hits[0].distance > g.dist + 0.012) return null;            // behind the garment
        let top = null, order = -1;
        for (const h of near) {
            const l = this.getLayer(h.object.userData.layerId);
            const i = this.layers.indexOf(l);
            if (l && i > order) { top = l; order = i; }
        }
        return top;
    }

    /** Anchor from a hit: the surface direction averaged over the layer's footprint (less stretch, no jitter). */
    _anchorFrom(hit, widthM) {
        const n = hit.normal.clone();
        const grid = hit.part ? this._grid(hit.part) : null;
        if (grid) {
            const mw = hit.part.mesh.matrixWorld, inv = _m1.copy(mw).invert();
            const scale = mw.getMaxScaleOnAxis() || 1;
            const r = Math.max(0.01, widthM * 0.35) / scale;
            const c = hit.point.clone().applyMatrix4(inv);
            const nl = n.clone().transformDirection(inv);
            const sum = new THREE.Vector3(), f = new THREE.Vector3();
            let count = 0;
            const min = c.clone().addScalar(-r), max = c.clone().addScalar(r);
            grid.queryBox(min, max, (t) => {
                if (count > 30000) return;
                const p = grid.pos, a = grid.vi(t, 0) * 3;
                const dx = p[a] - c.x, dy = p[a + 1] - c.y, dz = p[a + 2] - c.z;
                if (dx * dx + dy * dy + dz * dz > r * r) return;
                grid.faceNormal(t, f);
                if (f.dot(nl) <= 0) return;                                  // other side / inner layer
                sum.add(f); count++;
            });
            if (count > 0 && sum.lengthSq() > 1e-20) {
                const avg = sum.transformDirection(mw);
                if (avg.dot(n) > 0.2) n.copy(avg).multiplyScalar(0.75).addScaledVector(hit.normal, 0.25).normalize();
            }
        }
        // Grazing spots (seams, hem edges, sides seen at an angle): lean towards the viewer,
        // so the layer faces the customer instead of sliding off sideways
        if (hit.toEye) {
            const facing = n.dot(hit.toEye);
            if (facing < 0.5) n.addScaledVector(hit.toEye, 0.5 - Math.max(0, facing)).normalize();
        }
        return { p: hit.point.clone(), n };
    }

    /** Snap a free point back onto the surface along its direction. */
    _snapAnchor(p, n, widthM) {
        const ray = new THREE.Ray(p.clone().addScaledVector(n, 0.25), n.clone().negate());
        const h = this._hitRay(ray);
        return h && h.point.distanceTo(p) < 0.2 ? this._anchorFrom(h, widthM) : null;
    }

    /**
     * Where a new layer goes: the product's print zone that faces the camera best (front
     * chest from the front view, back from the back view, cap front panel ...), else the
     * middle of the view (sleeves and sides).
     */
    _viewCentreHit() {
        const el = this.viewer.renderer.domElement, r = el.getBoundingClientRect();
        const cam = this.viewer.camera;
        let bestZone = null, bestDot = 0.6;
        for (const z of this.viewer.currentZones || []) {
            const p = new THREE.Vector3(...z.position), n = new THREE.Vector3(...z.normal).normalize();
            const dot = n.dot(_v1.copy(cam.position).sub(p).normalize());
            if (dot > bestDot) { bestDot = dot; bestZone = { p, n }; }
        }
        if (bestZone) {
            const s = bestZone.p.clone().project(cam);
            if (Math.abs(s.x) < 0.95 && Math.abs(s.y) < 0.95) {
                const h = this.hitGarment(r.left + (s.x + 1) / 2 * r.width, r.top + (1 - s.y) / 2 * r.height);
                if (h && h.point.distanceTo(bestZone.p) < 0.05) return h;
            }
        }
        for (const [fx, fy] of [[0.5, 0.42], [0.5, 0.5], [0.5, 0.34], [0.44, 0.45], [0.56, 0.45]]) {
            const h = this.hitGarment(r.left + r.width * fx, r.top + r.height * fy);
            if (h) return h;
        }
        return null;
    }

    /** Front print zone from the manifest (or the front of the bounding box). */
    _defaultAnchor() {
        const z = (this.viewer.currentZones || [])[0];
        if (z) {
            const p = new THREE.Vector3(...z.position), n = new THREE.Vector3(...z.normal).normalize();
            return this._snapAnchor(p, n, 0.1) || { p, n };
        }
        const c = this.box.getCenter(new THREE.Vector3());
        return { p: new THREE.Vector3(c.x, c.y, this.box.max.z), n: new THREE.Vector3(0, 0, 1) };
    }

    /** Moves a layer to the garment point under a client position. */
    moveTo(id, clientX, clientY) {
        const l = this.getLayer(id);
        if (!l) return false;
        const h = this.hitGarment(clientX, clientY);
        if (!h) return false;
        l.anchor = this._anchorFrom(h, l.widthM);
        this._build(l);
        this.viewer?.requestRender?.();
        this._commit();
        this.emit('move', l);
        return true;
    }

    /**
     * Moves a layer to a named spot ('Back, middle', 'Left sleeve' ...). Casts rays from the
     * matching side of the product around an ideal point and takes the first hit that
     * spotAt() recognises as that spot (fallback: the first hit). Returns the new anchor or null.
     */
    moveToSpot(id, label) {
        const l = this.getLayer(id);
        if (!l || !label || !this.box) return null;
        const t = this._spotTarget(label);
        if (!t) return null;
        const b = this.box;
        const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
        const halfW = (b.max.x - b.min.x) / 2, halfD = (b.max.z - b.min.z) / 2, H = b.max.y - b.min.y;
        const far = Math.max(halfW, halfD, H) + 0.5;
        const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        const offs = [0, 0.08, -0.08, 0.16, -0.16, 0.26, -0.26];
        const cands = [];
        for (const du of offs) for (const dv of offs) cands.push([du, dv]);
        cands.sort((a, c) => (a[0] ** 2 + a[1] ** 2) - (c[0] ** 2 + c[1] ** 2));
        let fallback = null;
        for (const [du, dv] of cands) {
            const u = clamp(t.u + du, -0.98, 0.98), v = clamp(t.v + dv, 0.02, 0.98);
            const o = new THREE.Vector3(), d = new THREE.Vector3();
            if (t.dir === 'front' || t.dir === 'back') {
                const s = t.dir === 'front' ? 1 : -1;
                o.set(cx + u * halfW, b.min.y + v * H, cz + s * far); d.set(0, 0, -s);
            } else if (t.dir === 'left' || t.dir === 'right') {
                const s = t.dir === 'left' ? 1 : -1;                         // wearer's left = +X
                o.set(cx + s * far, b.min.y + v * H, cz + u * halfD); d.set(-s, 0, 0);
            } else {                                                          // top: u = x, v = z (front = +1)
                o.set(cx + u * halfW, b.max.y + far, cz + v * halfD); d.set(0, -1, 0);
            }
            const h = this._hitRay(new THREE.Ray(o, d));
            if (!h) continue;
            const a = this._anchorFrom(h, l.widthM);
            if (this.spotAt(a.p, a.n).label === label) return this._applySpotAnchor(l, a, '');
            if (!fallback) fallback = a;
        }
        return fallback ? this._applySpotAnchor(l, fallback, label) : null;
    }

    _applySpotAnchor(l, anchor, spot) {
        l.anchor = anchor;
        l.spot = spot;                       // '' = the detected spot already matches
        this._build(l);
        this.viewer?.requestRender?.();
        this._commit();
        this.emit('move', l);
        return anchor;
    }

    /** Side to cast from and ideal point for a spot name (u, v in -1..1 / 0..1 box units). */
    _spotTarget(label) {
        const pid = this.productId;
        if (GARMENTS.includes(pid)) {
            const sl = ((PLACEMENT_CONFIG.sleeveFrom[pid] || 0.78) + 1) / 2;
            return ({
                'Centre chest': { dir: 'front', u: 0, v: 0.72 },
                'Left chest': { dir: 'front', u: 0.28, v: 0.72 },
                'Right chest': { dir: 'front', u: -0.28, v: 0.72 },
                'Front, middle': { dir: 'front', u: 0, v: 0.47 },
                'Front, lower': { dir: 'front', u: 0, v: 0.2 },
                'Upper back': { dir: 'back', u: 0, v: 0.68 },
                'Back, middle': { dir: 'back', u: 0, v: 0.45 },
                'Back, lower': { dir: 'back', u: 0, v: 0.2 },
                'Nape (below collar)': { dir: 'back', u: 0, v: 0.87 },
                'Left sleeve': { dir: 'front', u: sl, v: 0.74 },
                'Right sleeve': { dir: 'front', u: -sl, v: 0.74 },
                'Left side': { dir: 'left', u: 0, v: 0.4 },
                'Right side': { dir: 'right', u: 0, v: 0.4 },
                'Hood': { dir: 'back', u: 0, v: 0.93 },
                'Collar': { dir: 'front', u: 0, v: 0.97 }
            })[label] || null;
        }
        if (pid === 'cap' || pid === 'visor') {
            return ({
                'Front': { dir: 'front', u: 0, v: 0.6 },
                'Back': { dir: 'back', u: 0, v: 0.5 },
                'Strap': { dir: 'back', u: 0, v: 0.6 },
                'Left side': { dir: 'left', u: 0, v: 0.5 },
                'Right side': { dir: 'right', u: 0, v: 0.5 },
                'Top': { dir: 'top', u: 0, v: 0 },
                'Peak (brim)': { dir: 'top', u: 0, v: 0.75 }
            })[label] || null;
        }
        if (pid === 'bag') {
            return ({
                'Front': { dir: 'front', u: 0, v: 0.45 },
                'Back': { dir: 'back', u: 0, v: 0.45 },
                'Left side': { dir: 'left', u: 0, v: 0.45 },
                'Right side': { dir: 'right', u: 0, v: 0.45 },
                'Handle': { dir: 'front', u: 0.45, v: 0.8 }
            })[label] || null;
        }
        return ({ 'Front': { dir: 'front', u: 0, v: 0.5 }, 'Back': { dir: 'back', u: 0, v: 0.5 } })[label] || null;
    }

    /* ---------------------------- pointer input ---------------------------- */

    /**
     * Mouse: press on any layer and drag it. Touch: tap a layer to select it, drag the
     * selected layer, tap the garment to move the selected layer there, tap outside to
     * deselect. Everything else orbits the camera as before.
     */
    attachInput(container, canvas, controls) {
        this.controls = controls;
        const pointers = new Map();
        let down = null, raf = 0, last = null;

        const endDrag = (commit) => {
            if (!this.drag) return;
            const d = this.drag;
            this.drag = null;
            controls.enabled = true;
            canvas.style.cursor = '';
            if (!commit && d.before) { const l = this.getLayer(d.id); if (l) { l.anchor = d.before; this._build(l); this.viewer.requestRender(); } }
            else this._commit();
            this.emit('move', this.getLayer(d.id));
        };

        container.addEventListener('pointerdown', (e) => {
            if (e.target !== canvas) return;
            pointers.set(e.pointerId, e);
            if (pointers.size > 1) { endDrag(false); down = null; return; }      // pinch / two fingers: camera
            if (e.button > 0) return;
            down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, type: e.pointerType };
            if (!this.layers.length) return;
            const hitLayer = this.pickLayer(e.clientX, e.clientY);
            const canDrag = hitLayer && (e.pointerType === 'mouse' || hitLayer.id === this.selectedId);
            if (!canDrag) return;
            if (hitLayer.id !== this.selectedId) this.select(hitLayer.id);
            this.drag = { id: hitLayer.id, before: { p: hitLayer.anchor.p.clone(), n: hitLayer.anchor.n.clone() } };
            controls.enabled = false;                       // OrbitControls ignores this press
            this.viewer.toggleAutoRotate?.(false);
            canvas.style.cursor = 'grabbing';
            try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }, { capture: true });

        const onMove = (e) => {
            if (pointers.has(e.pointerId)) pointers.set(e.pointerId, e);
            if (this.drag && down && e.pointerId === down.id) {
                last = e;
                if (!raf) raf = requestAnimationFrame(() => {
                    raf = 0;
                    if (this.drag && last) {
                        const l = this.getLayer(this.drag.id), h = l && this.hitGarment(last.clientX, last.clientY);
                        if (h) { l.anchor = this._anchorFrom(h, l.widthM); this._build(l); this.viewer.requestRender(); }
                    }
                });
                return;
            }
            if (!this.drag && e.pointerType === 'mouse' && !e.buttons && this.layers.length) this._hover(e, canvas);
        };
        window.addEventListener('pointermove', onMove, { passive: true });

        const onUp = (e) => {
            pointers.delete(e.pointerId);
            if (!down || e.pointerId !== down.id) return;
            const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < TAP_MS;
            const wasDrag = !!this.drag;
            if (wasDrag) endDrag(true);
            if (moved <= TAP_PX && quick && e.type === 'pointerup') this._tap(e.clientX, e.clientY, wasDrag, down.type);
            down = null;
        };
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); if (down && e.pointerId === down.id) { endDrag(false); down = null; } });

        // The canvas lets the page scroll on a vertical swipe (touch-action: pan-y). While a
        // selected design is being dragged, stop the page from scrolling instead.
        // (pointerdown above runs first, so this.drag is already set.)
        const stopScroll = (e) => { if (this.drag && e.cancelable) e.preventDefault(); };
        canvas.addEventListener('touchstart', stopScroll, { passive: false });
        canvas.addEventListener('touchmove', stopScroll, { passive: false });

        // Ctrl+Z undo, Ctrl+Y / Ctrl+Shift+Z redo (not while typing)
        window.addEventListener('keydown', (e) => {
            if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
            const t = e.target;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            const k = e.key.toLowerCase();
            if (k === 'z' && !e.shiftKey) { if (this.undo()) e.preventDefault(); }
            else if (k === 'y' || (k === 'z' && e.shiftKey)) { if (this.redo()) e.preventDefault(); }
        });

        // Delete / Backspace removes the selected layer (not while typing)
        window.addEventListener('keydown', (e) => {
            if (!this.selectedId || (e.key !== 'Delete' && e.key !== 'Backspace')) return;
            const t = e.target;
            if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
            if (!container.contains(document.activeElement) && document.activeElement !== document.body) return;
            e.preventDefault();
            this.removeLayer(this.selectedId);
        });

        if (this.debug) this._debugOverlay(container, canvas);
    }

    /** Tap: select a layer; on touch screens a tap on the garment moves the selected layer there. */
    _tap(x, y, wasDrag, type) {
        const l = this.pickLayer(x, y);
        if (l) { this.select(l.id); return; }
        if (wasDrag) return;
        const sel = this.getSelected();
        if (sel && type !== 'mouse' && this.hitGarment(x, y)) { this.moveTo(sel.id, x, y); return; }
        this.select(null);
    }

    _hover(e, canvas) {
        if (this._hoverRaf) return;
        this._hoverRaf = requestAnimationFrame(() => {
            this._hoverRaf = 0;
            canvas.style.cursor = this.pickLayer(e.clientX, e.clientY) ? 'grab' : '';
        });
    }

    _debugOverlay(container, canvas) {
        const box = document.createElement('div');
        box.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:40;font:11px/1.35 monospace;background:rgba(15,23,42,.8);color:#e2e8f0;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';
        container.appendChild(box);
        canvas.addEventListener('pointermove', (e) => {
            const h = this.hitGarment(e.clientX, e.clientY);
            if (!h) { box.textContent = 'off model'; return; }
            const s = this.spotAt(h.point, h.normal);
            box.textContent = `${s.label}  [${s.area}]\nx/halfW ${s.rx.toFixed(2)}  y/H ${s.ry.toFixed(2)}\nnormal ${h.normal.x.toFixed(2)} ${h.normal.y.toFixed(2)} ${h.normal.z.toFixed(2)}`;
        });
    }

    /* ---------------------------- undo / redo ---------------------------- */

    /** Plain records of the current product's layers (images are shared, not copied). */
    _snapshot() {
        return this.layers.map((l) => this._record(l, true));
    }

    _record(l, withImage) {
        const r = {
            id: l.id, kind: l.kind, text: l.text, font: l.font, color: l.color, name: l.name, spot: l.spot,
            rotation: l.rotation, widthM: l.widthM, data: l.data,
            p: l.anchor ? l.anchor.p.toArray() : null, n: l.anchor ? l.anchor.n.toArray() : null
        };
        if (withImage) r.image = l.image;
        return r;
    }

    _hist() {
        const pid = this.productId;
        if (!pid) return null;
        return this.hist[pid] || (this.hist[pid] = { base: this._snapshot(), past: [], future: [] });
    }

    /** Records the current state as one undo step. */
    _commit() {
        clearTimeout(this._commitTimer);
        this._commitTimer = 0;
        const h = this._hist();
        if (!h) return;
        const now = this._snapshot();
        if (JSON.stringify(now.map(stripImage)) === JSON.stringify(h.base.map(stripImage))) return;
        h.past.push(h.base);
        if (h.past.length > 60) h.past.shift();
        h.base = now;
        h.future.length = 0;
        this.emit('history');
    }

    /** Slider / typing changes: one undo step after a short pause. */
    _commitSoon() {
        clearTimeout(this._commitTimer);
        this._commitTimer = setTimeout(() => this._commit(), 450);
    }

    canUndo() { const h = this._hist(); return !!h && (h.past.length > 0 || !!this._commitTimer); }
    canRedo() { const h = this._hist(); return !!h && h.future.length > 0; }

    undo() {
        if (this._commitTimer) this._commit();
        const h = this._hist();
        if (!h || !h.past.length || this.drag) return false;
        h.future.push(h.base);
        h.base = h.past.pop();
        this._restore(h.base);
        return true;
    }

    redo() {
        const h = this._hist();
        if (!h || !h.future.length || this.drag) return false;
        h.past.push(h.base);
        h.base = h.future.pop();
        this._restore(h.base);
        return true;
    }

    /** Replaces the current product's layers with a snapshot. */
    _restore(records) {
        for (const l of this.layers) this._dispose(l);
        this.layers.length = 0;
        for (const r of records) this.layers.push(this._newLayer(r));
        if (!this.getLayer(this.selectedId)) this.selectedId = null;
        for (const l of this.layers) { this._renderArt(l); this._build(l); }
        this.viewer?.requestRender?.();
        this.emit('clear');
        this.emit('history');
    }

    /* ---------------------------- saved designs ---------------------------- */

    /** Every product's layers as plain JSON-safe records (logo files as data URLs). */
    exportAll() {
        const out = {};
        for (const pid in this.store) {
            const list = this.store[pid].filter((l) => l.anchor).map((l) => this._record(l, false));
            if (list.length) out[pid] = list;
        }
        return out;
    }

    /**
     * Loads saved layers (from exportAll) for products that have none yet. Logo images are
     * decoded first; the current product is drawn as soon as its images are ready.
     */
    importAll(products) {
        const jobs = [];
        for (const pid in products) {
            if (!Array.isArray(products[pid]) || (this.store[pid] && this.store[pid].length)) continue;
            const recs = products[pid].filter((r) => r && r.p && r.n && (r.kind === 'text' ? r.text : r.data)).slice(0, PLACEMENT_CONFIG.maxLayers);
            jobs.push(Promise.all(recs.map((r) => (r.kind === 'logo' ? loadImage(r.data).then((image) => ({ ...r, image }), () => null) : Promise.resolve(r))))
                .then((list) => {
                    const layers = list.filter(Boolean).map((r) => this._newLayer(r));
                    if (this.store[pid] && this.store[pid].length) return 0;
                    this.store[pid] = layers;
                    delete this.hist[pid];
                    if (pid === this.productId) {
                        this.layers = layers;
                        for (const l of layers) { this._renderArt(l); this._build(l); }
                        this.hist[pid] = { base: this._snapshot(), past: [], future: [] };
                        this.viewer?.requestRender?.();
                        this.emit('clear');
                    }
                    return layers.length;
                }));
        }
        return Promise.all(jobs).then((n) => n.reduce((a, b) => a + b, 0));
    }

    /* ---------------------------- order info ---------------------------- */

    /** Spot name + price area for a world point and direction (front of the model = +Z, wearer's left = +X). */
    spotAt(p, n) {
        const b = this.box, pid = this.productId;
        const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
        const halfW = Math.max(1e-6, (b.max.x - b.min.x) / 2), halfD = Math.max(1e-6, (b.max.z - b.min.z) / 2);
        const H = Math.max(1e-6, b.max.y - b.min.y);
        const rx = (p.x - cx) / halfW, ry = (p.y - b.min.y) / H, rz = (p.z - cz) / halfD;
        const side = rx >= 0 ? 'Left' : 'Right';                  // wearer's left / right
        const out = (label, area) => ({ label, area, rx, ry, rz });

        if (GARMENTS.includes(pid)) {
            const sleeve = PLACEMENT_CONFIG.sleeveFrom[pid] || 0.78;
            if (Math.abs(rx) >= sleeve && ry < 0.92) return out(`${side} sleeve`, `sleeve-${side.toLowerCase()}`);
            if (pid === 'hoodie' && ry > 0.84 && (n.z < -0.15 || rz < -0.1)) return out('Hood', 'hood');
            if (n.z >= 0.35) {
                if (ry > 0.6) return out(Math.abs(rx) < 0.12 ? 'Centre chest' : `${side} chest`, 'front');
                return out(ry > 0.3 ? 'Front, middle' : 'Front, lower', 'front');
            }
            if (n.z <= -0.35) {
                if (ry > 0.82) return out('Nape (below collar)', 'back');
                if (ry > 0.55) return out('Upper back', 'back');
                return out(ry > 0.3 ? 'Back, middle' : 'Back, lower', 'back');
            }
            return out(`${side} side`, `side-${side.toLowerCase()}`);
        }
        if (pid === 'cap' || pid === 'visor') {
            // Peak: low and forward, or any flat, upward-facing surface in the front part (on the cap
            // model the peak sits at about half the cap's height)
            if ((rz > 0.35 && ry < 0.4 && n.y > 0.35) || (rz > 0.4 && n.y > 0.85)) return out('Peak (brim)', 'brim');
            if (pid === 'cap' && n.y > 0.75) return out('Top', 'top');
            if (n.z >= 0.5) return out('Front', 'front');
            if (n.z <= -0.5) return out(pid === 'cap' ? 'Back' : 'Strap', 'back');
            return out(`${side} side`, `side-${side.toLowerCase()}`);
        }
        if (pid === 'bag') {
            if (ry > 0.7) return out('Handle', 'handle');                   // straps above the bag body (body ends at ~0.65)
            if (n.z >= 0.35) return out('Front', 'front');
            if (n.z <= -0.35) return out('Back', 'back');
            return out(`${side} side`, `side-${side.toLowerCase()}`);
        }
        if (n.z >= 0) return out('Front', 'front');
        return out('Back', 'back');
    }

    /** Spot of a layer: the customer's own choice if set, else detected from its position. */
    spotOf(l) {
        const auto = this.spotAt(l.anchor.p, l.anchor.n);
        if (!l.spot) return auto;
        return { ...auto, label: l.spot, area: areaOfLabel(l.spot), auto: auto.label };
    }

    /** Spot names the customer can pick for the current product. */
    spotOptions() {
        const pid = this.productId;
        if (GARMENTS.includes(pid)) {
            const list = ['Centre chest', 'Left chest', 'Right chest', 'Front, middle', 'Front, lower', 'Upper back', 'Back, middle', 'Back, lower', 'Nape (below collar)', 'Left sleeve', 'Right sleeve', 'Left side', 'Right side'];
            if (pid === 'hoodie') list.push('Hood');
            if (pid === 'varsity' || pid === 'polo') list.push('Collar');
            return list;
        }
        if (pid === 'cap') return ['Front', 'Left side', 'Right side', 'Back', 'Top', 'Peak (brim)'];
        if (pid === 'visor') return ['Front', 'Left side', 'Right side', 'Peak (brim)', 'Strap'];
        if (pid === 'bag') return ['Front', 'Back', 'Left side', 'Right side', 'Handle'];
        return ['Front', 'Back'];
    }

    sizeCm(l) {
        const w = l.widthM * 100;
        return { w, h: w / l.aspect };
    }

    /** Price areas with at least one layer (current product). */
    decoratedAreas() {
        return [...new Set(this.layers.filter((l) => l.anchor).map((l) => this.spotOf(l).area))];
    }

    /** Compatibility side for the current order endpoint (front / back / rear). */
    legacySide(l) {
        if (this.productId === 'visor') return 'front';
        const back = l.anchor.n.z < 0;
        if (!back) return 'front';
        return this.productId === 'cap' ? 'rear' : 'back';
    }

    /** Plain description of every layer for the order. */
    describe() {
        let logoNo = 0;
        return this.layers.map((l, i) => {
            const s = this.spotOf(l), size = this.sizeCm(l);
            const d = {
                n: i + 1,
                kind: l.kind,
                spot: s.label,
                area: s.area,
                side: this.legacySide(l),
                widthCm: Math.round(size.w * 10) / 10,
                heightCm: Math.round(size.h * 10) / 10,
                rotation: Math.round(l.rotation),
                position: [l.anchor.p.x, l.anchor.p.y - this.box.min.y, l.anchor.p.z].map((v) => Math.round(v * 1000) / 10)
            };
            if (l.kind === 'text') { d.text = l.text; d.font = l.font; d.color = l.color; }
            else { d.file = l.name || 'logo'; d.logo = ++logoNo; }
            return d;
        });
    }
}

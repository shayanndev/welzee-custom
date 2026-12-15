/* Background remover.
 * Mode "ai" (default): U^2-Net-p finds the main subject (bg-ai-worker.js), a guided filter snaps the
 *   low-resolution mask to the real edges of the photo, then sharpness/cut sliders fine-tune it.
 * Mode "color": logos on a plain background: colour distance + flood fill from the edges, soft edge band.
 * Everything runs on the visitor's device.
 */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_SIDE = 4000;      // working size limit
    const REFINE_SIDE = 1024;   // guided filter resolution
    const AI_SIZE = 320;        // model input
    let src = null;             // ImageData of the original (work size)
    let srcCanvas = null;
    let name = 'image';
    let mode = 'ai';
    let timer = 0;
    let aiSoft = null;          // Float32Array(work w*h) refined mask 0..1, cached per image
    let aiJob = 0, worker = null, aiPending = false;

    const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    const parseHex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
    const scriptBase = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

    /* ---------------- shared ---------------- */

    function show(out) {
        const c = $('rbCanvas');
        c.width = out.width; c.height = out.height;
        c.getContext('2d').putImageData(out, 0, 0);
        let clear = 0;
        for (let i = 3; i < out.data.length; i += 4) if (out.data[i] < 8) clear++;
        $('rbInfo').textContent = out.width + ' x ' + out.height + ' px. ' + Math.round(clear / (out.width * out.height) * 100) + '% of the image is now transparent.';
    }

    function busy(text, p) {
        $('rbBusy').classList.toggle('hidden', !text);
        if (text) $('rbBusyText').textContent = text;
        $('rbBar').style.width = Math.round((p || 0) * 100) + '%';
        $('rbDownload').disabled = !!text;
    }

    function setMode(m) {
        mode = m;
        document.querySelectorAll('.rb-mode').forEach((b) => {
            const on = b.dataset.mode === m;
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.classList.toggle('bg-white', on); b.classList.toggle('shadow', on);
            b.classList.toggle('text-secondary', on); b.classList.toggle('text-gray-500', !on);
        });
        $('rbAiBox').classList.toggle('hidden', m !== 'ai');
        $('rbColorBox').classList.toggle('hidden', m !== 'color');
        $('rbCanvas').classList.toggle('cursor-crosshair', m === 'color');
        $('rbModeHelp').textContent = m === 'ai'
            ? 'AI finds the main subject (person, product, animal, object) and removes everything else.'
            : 'For logos and graphics on one plain colour: removes exactly that colour, with crisp edges.';
        run();
    }

    function run() {
        if (!src) return;
        if (mode === 'ai') runAi(); else processColour();
    }

    /* ---------------- AI mode ---------------- */

    function getWorker() {
        if (!worker) {
            worker = new Worker(scriptBase + 'bg-ai-worker.js?v=' + ($('rbWork').dataset.workerV || '1'));   // version: never use an old cached copy
            worker.onmessage = onWorker;
            worker.onerror = () => {
                worker = null; warmed = false;   // try again with the next photo
                if (aiPending) failAi('The AI could not start in this browser.');
            };
        }
        return worker;
    }

    /** Start downloading the AI as soon as the visitor shows interest, so it is ready when the photo arrives. */
    let warmed = false;
    function warmAi() {
        if (warmed || mode !== 'ai') return;
        warmed = true;
        try { getWorker().postMessage({ warm: true, model: $('rbWork').dataset.model }); } catch (e) { /* runAi reports */ }
    }

    function runAi() {
        if (aiSoft) { applyAi(); return; }
        warmed = true;
        aiPending = true;
        const job = ++aiJob;
        const small = WTK.toCanvas(srcCanvas, AI_SIZE, AI_SIZE);
        const pixels = small.getContext('2d').getImageData(0, 0, AI_SIZE, AI_SIZE).data;
        busy('Loading the AI (about 5 MB, only the first time)...', 0);
        try {
            getWorker().postMessage({ id: job, model: $('rbWork').dataset.model, pixels }, [pixels.buffer]);
        } catch (e) { failAi(e.message); }
    }

    function onWorker(e) {
        const m = e.data;
        if (m.type === 'ready') return;
        if (!aiPending) return;   // pre-load messages while no photo is waiting
        if (m.type === 'progress') { busy('Loading the AI (about 5 MB, only the first time)...', m.p); return; }
        if (m.type === 'running') { busy('Finding the subject...', 1); return; }
        if (m.type === 'error') { failAi(m.message); return; }
        if (m.type === 'done' && m.id === aiJob) {
            aiPending = false;
            const t0 = performance.now();
            aiSoft = refine(m.mask);
            busy('');
            applyAi();
            WTK.track('tool_use', { tool: 'background_remover_ai', ms: Math.round(performance.now() - t0) });
        }
    }

    function failAi(msg) {
        aiPending = false;
        busy('');
        WTK.say($('tkMsg'), 'The automatic mode could not run (' + msg + '). Check your internet connection and try again, or use "Logo / colour" mode.', 'error');
    }

    /** Box filter (mean over a (2r+1)^2 window) with running sums, edges clamped. */
    function box(a, w, h, r) {
        const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
        for (let y = 0; y < h; y++) {
            const row = y * w;
            let s = 0;
            for (let x = -r; x <= r; x++) s += a[row + Math.min(w - 1, Math.max(0, x))];
            for (let x = 0; x < w; x++) {
                tmp[row + x] = s;
                s += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
            }
        }
        const k = 1 / ((2 * r + 1) * (2 * r + 1));
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
            for (let y = 0; y < h; y++) {
                out[y * w + x] = s * k;
                s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
            }
        }
        return out;
    }

    /** 320x320 mask -> guided-filtered mask at work size (Float32 0..1). */
    function refine(mask320) {
        const W = src.width, H = src.height;
        const s = Math.min(1, REFINE_SIDE / Math.max(W, H));
        const w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
        // Mask -> canvas -> scaled to refine size
        const mc = document.createElement('canvas'); mc.width = AI_SIZE; mc.height = AI_SIZE;
        const md = new ImageData(AI_SIZE, AI_SIZE);
        for (let i = 0; i < mask320.length; i++) { const v = mask320[i] * 255; md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255; }
        mc.getContext('2d').putImageData(md, 0, 0);
        const p8 = WTK.toCanvas(mc, w, h).getContext('2d').getImageData(0, 0, w, h).data;
        const g8 = WTK.toCanvas(srcCanvas, w, h).getContext('2d').getImageData(0, 0, w, h).data;
        const n = w * h, I = new Float32Array(n), p = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const j = i * 4;
            I[i] = (0.299 * g8[j] + 0.587 * g8[j + 1] + 0.114 * g8[j + 2]) / 255;
            p[i] = p8[j] / 255;
        }
        // Guided filter (He et al.): edges of the mask follow the edges of the photo
        const r = Math.max(2, Math.round(Math.max(w, h) / 220)), eps = 0.0008;
        const II = new Float32Array(n), Ip = new Float32Array(n);
        for (let i = 0; i < n; i++) { II[i] = I[i] * I[i]; Ip[i] = I[i] * p[i]; }
        const mI = box(I, w, h, r), mp = box(p, w, h, r), mII = box(II, w, h, r), mIp = box(Ip, w, h, r);
        const a = new Float32Array(n), b = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const v = mII[i] - mI[i] * mI[i], cv = mIp[i] - mI[i] * mp[i];
            a[i] = cv / (v + eps); b[i] = mp[i] - a[i] * mI[i];
        }
        const ma = box(a, w, h, r), mb = box(b, w, h, r);
        const q = new Uint8ClampedArray(n * 4);
        for (let i = 0; i < n; i++) { const v = (ma[i] * I[i] + mb[i]) * 255; q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = v; q[i * 4 + 3] = 255; }
        // Scale the refined mask up to the work size
        const qc = document.createElement('canvas'); qc.width = w; qc.height = h;
        qc.getContext('2d').putImageData(new ImageData(q, w, h), 0, 0);
        const big = WTK.toCanvas(qc, W, H).getContext('2d').getImageData(0, 0, W, H).data;
        const out = new Float32Array(W * H);
        for (let i = 0; i < out.length; i++) out[i] = big[i * 4] / 255;
        return out;
    }

    function applyAi() {
        const k = parseInt($('rbSharp').value, 10), cut = parseInt($('rbCut').value, 10);
        $('rbSharpVal').textContent = k;
        $('rbCutVal').textContent = cut === 0 ? 'normal' : (cut < 0 ? 'keep more' : 'closer');
        const centre = 0.5 + cut / 100, gain = 0.6 + k * 0.6;
        const d = src.data, out = new ImageData(new Uint8ClampedArray(d), src.width, src.height), o = out.data;
        for (let i = 0; i < aiSoft.length; i++) {
            const a = Math.max(0, Math.min(1, (aiSoft[i] - centre) * gain + 0.5));
            o[i * 4 + 3] = Math.round(d[i * 4 + 3] * a);
        }
        show(out);
    }

    /* ---------------- Logo / colour mode ---------------- */

    function detectBg(d, w, h) {
        // Most common colour along the border (rounded), usually the background. Also returns how plain the border is.
        const counts = new Map();
        let total = 0;
        const add = (x, y) => {
            const i = (y * w + x) * 4;
            if (d[i + 3] < 200) return;
            const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3);
            counts.set(k, (counts.get(k) || 0) + 1); total++;
        };
        const step = Math.max(1, Math.floor(Math.max(w, h) / 400));
        for (let x = 0; x < w; x += step) { add(x, 0); add(x, h - 1); }
        for (let y = 0; y < h; y += step) { add(0, y); add(w - 1, y); }
        let best = -1, n = 0;
        counts.forEach((v, k) => { if (v > n) { n = v; best = k; } });
        if (best < 0) return { colour: '#ffffff', plain: 0 };
        return { colour: hex(((best >> 10) & 31) << 3 | 4, ((best >> 5) & 31) << 3 | 4, (best & 31) << 3 | 4), plain: n / total };
    }

    function processColour() {
        if (!src) return;
        const tol = parseInt($('rbTol').value, 10), soft = parseInt($('rbSoft').value, 10);
        $('rbTolVal').textContent = tol;
        $('rbSoftVal').textContent = soft;
        const [br, bgc, bb] = parseHex($('rbColor').value);
        const w = src.width, h = src.height, d = src.data;
        const out = new ImageData(new Uint8ClampedArray(d), w, h);
        const o = out.data;
        const n = w * h;
        const dist = new Float32Array(n);
        for (let p = 0, i = 0; p < n; p++, i += 4) {
            const dr = d[i] - br, dg = d[i + 1] - bgc, db = d[i + 2] - bb;
            dist[p] = Math.sqrt(dr * dr + dg * dg + db * db);
        }
        const limit = tol + soft;
        let mask = null; // 1 = may be removed
        if ($('rbMode').value !== 'all') {
            // Flood fill from every edge pixel through pixels within tolerance + soft band
            mask = new Uint8Array(n);
            const stack = new Int32Array(n);
            let sp = 0;
            const push = (p) => { if (!mask[p] && dist[p] <= limit && d[p * 4 + 3] > 0) { mask[p] = 1; stack[sp++] = p; } };
            for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
            for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
            while (sp) {
                const p = stack[--sp], x = p % w;
                if (x > 0) push(p - 1);
                if (x < w - 1) push(p + 1);
                if (p >= w) push(p - w);
                if (p < n - w) push(p + w);
            }
        }
        for (let p = 0, i = 0; p < n; p++, i += 4) {
            if (mask && !mask[p]) continue;
            const dd = dist[p];
            if (dd <= tol) o[i + 3] = 0;
            else if (soft > 0 && dd < limit) {
                const a = (dd - tol) / soft;              // 0 -> fully background, 1 -> fully logo
                o[i + 3] = Math.round(d[i + 3] * a);
                // Remove the background colour mixed into the edge pixel
                if (a > 0.05) {
                    o[i] = Math.max(0, Math.min(255, (d[i] - br * (1 - a)) / a));
                    o[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - bgc * (1 - a)) / a));
                    o[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - bb * (1 - a)) / a));
                }
            }
        }
        show(out);
    }

    /* ---------------- input & controls ---------------- */

    async function onFiles(files) {
        try {
            const im = await WTK.readImage(files[0]);
            const s = Math.min(1, MAX_SIDE / Math.max(im.width, im.height));
            srcCanvas = WTK.toCanvas(im.img, im.width * s, im.height * s);
            src = srcCanvas.getContext('2d').getImageData(0, 0, srcCanvas.width, srcCanvas.height);
            name = WTK.baseName(im.file);
            aiSoft = null;
            const bg = detectBg(src.data, src.width, src.height);
            $('rbColor').value = bg.colour;
            // A logo on one plain colour: suggest the sharper colour mode (but keep the user's choice)
            const hint = $('rbHint');
            hint.classList.toggle('hidden', !(bg.plain > 0.9 && mode === 'ai'));
            hint.innerHTML = 'This looks like a logo on a plain background. <button type="button" class="underline font-bold" id="rbHintBtn">Try "Logo / colour" mode</button> for crisp edges.';
            const hb = $('rbHintBtn'); if (hb) hb.addEventListener('click', () => { hint.classList.add('hidden'); setMode('color'); });
            $('rbWork').classList.remove('hidden');
            WTK.say($('tkMsg'), s < 1 ? 'Large image: reduced to ' + srcCanvas.width + ' x ' + srcCanvas.height + ' px for speed.' : '', 'info');
            if (s === 1) $('tkMsg').hidden = true;
            WTK.track('tool_use', { tool: 'background_remover', mode });
            run();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    // Colour mode: click the preview to pick the background colour
    $('rbCanvas').addEventListener('click', (e) => {
        if (!src || mode !== 'color') return;
        const r = e.target.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left) / r.width * src.width), y = Math.floor((e.clientY - r.top) / r.height * src.height);
        const i = (y * src.width + x) * 4;
        $('rbColor').value = hex(src.data[i], src.data[i + 1], src.data[i + 2]);
        processColour();
    });
    document.querySelectorAll('.rb-bg').forEach((b) => b.addEventListener('click', () => {
        const st = $('rbStage');
        if (b.dataset.bg === 'checker') { st.classList.add('tk-checker'); st.style.background = ''; }
        else { st.classList.remove('tk-checker'); st.style.background = b.dataset.bg; }
    }));
    document.querySelectorAll('.rb-mode').forEach((b) => b.addEventListener('click', () => { $('rbHint').classList.add('hidden'); setMode(b.dataset.mode); }));
    const later = (fn) => () => { clearTimeout(timer); timer = setTimeout(fn, 60); };
    ['rbTol', 'rbSoft'].forEach((id) => $(id).addEventListener('input', later(processColour)));
    ['rbSharp', 'rbCut'].forEach((id) => $(id).addEventListener('input', later(() => { if (aiSoft) applyAi(); })));
    ['rbColor', 'rbMode'].forEach((id) => $(id).addEventListener('change', processColour));
    $('rbDownload').addEventListener('click', async () => {
        const blob = await WTK.canvasToBlob($('rbCanvas'), 'image/png');
        WTK.downloadBlob(blob, name + '-no-background.png');
        WTK.track('tool_download', { tool: 'background_remover', mode });
    });
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
    ['pointerenter', 'pointerdown', 'touchstart', 'focusin', 'dragenter'].forEach((t) =>
        $('tkDrop').addEventListener(t, warmAi, { passive: true, once: true }));
    document.addEventListener('paste', warmAi, { once: true });
    setMode('ai');
})();

/* Remove white (or any plain) background: colour distance + flood fill from the edges, soft edge band. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_SIDE = 4000;
    let src = null;      // ImageData of the original
    let name = 'logo';
    let timer = 0;

    const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    const parseHex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));

    function detectBg(d, w, h) {
        // Most common colour along the border (rounded), usually the background
        const counts = new Map();
        const add = (x, y) => {
            const i = (y * w + x) * 4;
            if (d[i + 3] < 200) return;
            const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3);
            counts.set(k, (counts.get(k) || 0) + 1);
        };
        const step = Math.max(1, Math.floor(Math.max(w, h) / 400));
        for (let x = 0; x < w; x += step) { add(x, 0); add(x, h - 1); }
        for (let y = 0; y < h; y += step) { add(0, y); add(w - 1, y); }
        let best = -1, n = 0;
        counts.forEach((v, k) => { if (v > n) { n = v; best = k; } });
        if (best < 0) return '#ffffff';
        return hex(((best >> 10) & 31) << 3 | 4, ((best >> 5) & 31) << 3 | 4, (best & 31) << 3 | 4);
    }

    function process() {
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
        let mask; // 1 = may be removed
        if ($('rbMode').value === 'all') {
            mask = null;
        } else {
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
        let removed = 0;
        for (let p = 0, i = 0; p < n; p++, i += 4) {
            if (mask && !mask[p]) continue;
            const dd = dist[p];
            if (dd <= tol) { o[i + 3] = 0; removed++; }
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
        const c = $('rbCanvas');
        c.width = w; c.height = h;
        c.getContext('2d').putImageData(out, 0, 0);
        $('rbInfo').textContent = w + ' x ' + h + ' px. ' + Math.round(removed / n * 100) + '% of the image is now transparent.';
    }

    function schedule() { clearTimeout(timer); timer = setTimeout(process, 120); }

    async function onFiles(files) {
        try {
            const im = await WTK.readImage(files[0]);
            const s = Math.min(1, MAX_SIDE / Math.max(im.width, im.height));
            const c = WTK.toCanvas(im.img, im.width * s, im.height * s);
            src = c.getContext('2d').getImageData(0, 0, c.width, c.height);
            name = WTK.baseName(im.file);
            $('rbColor').value = detectBg(src.data, src.width, src.height);
            $('rbWork').classList.remove('hidden');
            WTK.say($('tkMsg'), s < 1 ? 'Large image: reduced to ' + c.width + ' x ' + c.height + ' px for speed.' : '', 'info');
            if (s === 1) $('tkMsg').hidden = true;
            WTK.track('tool_use', { tool: 'remove_background' });
            process();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    // Click the preview to pick the background colour
    $('rbCanvas').addEventListener('click', (e) => {
        if (!src) return;
        const r = e.target.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left) / r.width * src.width), y = Math.floor((e.clientY - r.top) / r.height * src.height);
        const i = (y * src.width + x) * 4;
        $('rbColor').value = hex(src.data[i], src.data[i + 1], src.data[i + 2]);
        process();
    });
    document.querySelectorAll('.rb-bg').forEach((b) => b.addEventListener('click', () => {
        const st = $('rbStage');
        if (b.dataset.bg === 'checker') { st.classList.add('tk-checker'); st.style.background = ''; }
        else { st.classList.remove('tk-checker'); st.style.background = b.dataset.bg; }
    }));
    ['rbTol', 'rbSoft'].forEach((id) => $(id).addEventListener('input', schedule));
    ['rbColor', 'rbMode'].forEach((id) => $(id).addEventListener('change', process));
    $('rbDownload').addEventListener('click', async () => {
        const blob = await WTK.canvasToBlob($('rbCanvas'), 'image/png');
        WTK.downloadBlob(blob, name + '-transparent.png');
        WTK.track('tool_download', { tool: 'remove_background' });
    });
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

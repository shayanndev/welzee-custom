/* Logo colour extractor: k-means on solid pixels, then merge near-identical colours. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    let img = null, iw = 0, ih = 0, name = 'logo', palette = [], bgColour = null;

    const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
    const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    /** Squared distance from colour p to the straight line segment between colours a and b. */
    function segDist2(p, a, b) {
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
        if (!len) return dist2(p, a);
        const t = Math.max(0.05, Math.min(0.95, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / len));
        return dist2(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]);
    }

    function samples() {
        const s = Math.min(1, 220 / Math.max(iw, ih));
        const c = WTK.toCanvas(img, iw * s, ih * s);
        const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
        const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
        const cs = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
        const bg = $('ceIgnore').checked && cs.every((p) => p[3] > 250) ? cs[0].slice(0, 3) : null;
        bgColour = bg;
        const pts = [];
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                if (d[i + 3] < 200) continue;                     // skip see-through and soft edges
                const p = [d[i], d[i + 1], d[i + 2]];
                if (bg && dist2(p, bg) < 900) continue;
                pts.push(p);
            }
        }
        return pts;
    }

    function kmeans(pts, k) {
        if (!pts.length) return [];
        const cents = [pts[Math.floor(pts.length / 2)].slice()];
        while (cents.length < k) {                                // k-means++ style seeding (deterministic)
            let best = null, bd = -1;
            for (let i = 0; i < pts.length; i += 3) {
                let m = Infinity;
                for (const c of cents) m = Math.min(m, dist2(pts[i], c));
                if (m > bd) { bd = m; best = pts[i]; }
            }
            if (bd < 400) break;                                  // no more clearly different colours
            cents.push(best.slice());
        }
        let assign = new Int32Array(pts.length);
        for (let it = 0; it < 12; it++) {
            const sum = cents.map(() => [0, 0, 0, 0]);
            for (let i = 0; i < pts.length; i++) {
                let bi = 0, bd2 = Infinity;
                for (let j = 0; j < cents.length; j++) { const dd = dist2(pts[i], cents[j]); if (dd < bd2) { bd2 = dd; bi = j; } }
                assign[i] = bi;
                const s = sum[bi]; s[0] += pts[i][0]; s[1] += pts[i][1]; s[2] += pts[i][2]; s[3]++;
            }
            sum.forEach((s, j) => { if (s[3]) cents[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
        }
        const counts = new Array(cents.length).fill(0);
        for (let i = 0; i < pts.length; i++) counts[assign[i]]++;
        let out = cents.map((c, j) => ({ c, n: counts[j] })).filter((o) => o.n);
        // Merge colours closer than ~ 28 RGB units
        out.sort((a, b) => b.n - a.n);
        const merged = [];
        for (const o of out) {
            const m = merged.find((x) => dist2(x.c, o.c) < 784);
            if (m) m.n += o.n; else merged.push({ c: o.c, n: o.n });
        }
        // Fold "edge" shades into real colours: a small cluster that lies on the line between two bigger
        // colours (or between a colour and the background) is just anti-aliasing / JPG blur, not a new colour.
        const kept = [];
        for (const o of merged) {
            const anchors = kept.map((k) => k.c);
            if (bgColour) anchors.push(bgColour);
            let fold = null;
            if (o.n < merged[0].n * 0.5 && o.n < pts.length * 0.06) {
                for (let a = 0; a < anchors.length && !fold; a++) {
                    for (let b = a + 1; b < anchors.length && !fold; b++) {
                        if (segDist2(o.c, anchors[a], anchors[b]) < 600) fold = dist2(o.c, anchors[a]) <= dist2(o.c, anchors[b]) ? anchors[a] : anchors[b];
                    }
                }
            }
            if (!fold) kept.push(o);
            else { const k = kept.find((x) => x.c === fold); if (k) k.n += o.n; }  // folded into the background: just dropped
        }
        const total = kept.reduce((t, o) => t + o.n, 0) || 1;
        return kept.map((o) => ({ c: o.c, share: o.n / total })).filter((o) => o.share >= 0.005).sort((a, b) => b.share - a.share);
    }

    function render() {
        if (!img) return;
        const pts = samples();
        if (!pts.length) { WTK.say($('tkMsg'), 'No solid colours found. Is the image empty or fully see-through?', 'error'); return; }
        palette = kmeans(pts, 12);
        const main = palette.filter((p) => p.share >= 0.03);
        $('ceCount').textContent = main.length;
        $('ceThreads').textContent = main.length <= 1 ? '1' : main.length + (palette.length > main.length ? '–' + Math.min(palette.length, main.length + 2) : '');
        $('ceList').innerHTML = palette.map((p) => {
            const hx = hex(p.c);
            return '<button type="button" class="ce-sw w-full flex items-center gap-3 p-2 rounded-xl border border-gray-200 bg-white hover:border-primary text-left" data-hex="' + hx + '" title="Copy ' + hx + '">' +
                '<span class="w-10 h-10 rounded-lg border border-gray-300 flex-shrink-0" style="background:' + hx + '"></span>' +
                '<span class="flex-1"><b class="text-secondary font-mono">' + hx + '</b><span class="block text-xs text-gray-500">RGB ' + p.c.map(Math.round).join(', ') + '</span></span>' +
                '<span class="text-sm font-semibold text-gray-700">' + (p.share * 100).toFixed(p.share < 0.1 ? 1 : 0) + '%</span>' +
                '<span class="w-24 h-2 rounded bg-gray-100 overflow-hidden hidden sm:block"><span class="block h-full bg-secondary" style="width:' + Math.max(2, p.share * 100) + '%"></span></span></button>';
        }).join('');
        $('ceEmpty').classList.add('hidden');
        $('ceOut').classList.remove('hidden');
    }

    async function copy(text) {
        try { await navigator.clipboard.writeText(text); WTK.say($('ceCopied'), 'Copied: ' + text, 'ok'); }
        catch (e) { WTK.say($('ceCopied'), text, 'info'); }
    }

    async function onFiles(files) {
        try {
            const im = await WTK.readImage(files[0]);
            img = im.img; iw = im.width; ih = im.height; name = WTK.baseName(im.file);
            $('cePreview').src = im.url;
            $('ceWrap').classList.remove('hidden');
            $('tkMsg').hidden = true;
            WTK.track('tool_use', { tool: 'color_extractor' });
            render();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    $('ceIgnore').addEventListener('change', render);
    $('ceList').addEventListener('click', (e) => { const b = e.target.closest('.ce-sw'); if (b) copy(b.dataset.hex); });
    $('ceCopyAll').addEventListener('click', () => copy(palette.map((p) => hex(p.c)).join(', ')));
    $('ceDownload').addEventListener('click', async () => {
        const rowH = 90, c = document.createElement('canvas');
        c.width = 900; c.height = palette.length * rowH + 60;
        const x = c.getContext('2d');
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
        palette.forEach((p, i) => {
            const y = i * rowH + 20;
            x.fillStyle = hex(p.c); x.fillRect(20, y, 160, rowH - 16);
            x.fillStyle = '#0f172a'; x.font = '700 30px Inter, Arial, sans-serif'; x.fillText(hex(p.c), 210, y + 34);
            x.fillStyle = '#4b5563'; x.font = '400 22px Inter, Arial, sans-serif';
            x.fillText('RGB ' + p.c.map(Math.round).join(', ') + '   ' + (p.share * 100).toFixed(1) + '%', 210, y + 66);
        });
        x.fillStyle = '#9ca3af'; x.font = '400 18px Inter, Arial, sans-serif'; x.textAlign = 'right';
        x.fillText('Made with welzee.com', c.width - 20, c.height - 18);
        WTK.downloadBlob(await WTK.canvasToBlob(c, 'image/png'), name + '-palette.png');
        WTK.track('tool_download', { tool: 'color_extractor' });
    });
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

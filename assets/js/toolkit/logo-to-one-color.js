/* Logo to one colour: brightness (or transparency) threshold -> one ink colour, optional soft edges. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_SIDE = 4000;
    let src = null, name = 'logo', timer = 0;

    function guessMode(d) {
        let transparent = 0, n = 0;
        for (let i = 3; i < d.length; i += 40) { n++; if (d[i] < 128) transparent++; }
        return transparent / n > 0.1 ? 'alpha' : 'dark';
    }

    function process() {
        if (!src) return;
        const th = parseInt($('ocTh').value, 10) / 100 * 255;
        $('ocThVal').textContent = $('ocTh').value;
        const mode = $('ocMode').value, smooth = $('ocSmooth').checked, band = smooth ? 40 : 0;
        const ink = [1, 3, 5].map((i) => parseInt($('ocInk').value.substr(i, 2), 16));
        const bg = $('ocBg').value;
        const bgc = bg ? [1, 3, 5].map((i) => parseInt(bg.substr(i, 2), 16)) : null;
        const w = src.width, h = src.height, d = src.data;
        const out = new ImageData(w, h), o = out.data;
        for (let i = 0; i < d.length; i += 4) {
            let v;                                               // how strongly this pixel belongs to the logo (0..1)
            if (mode === 'alpha') v = smooth ? d[i + 3] / 255 : (d[i + 3] >= th ? 1 : 0);
            else {
                // Transparent pixels count as background
                const lum = d[i + 3] < 20 ? (mode === 'dark' ? 255 : 0) : 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                const k = mode === 'dark' ? th - lum : lum - th;
                v = band ? Math.max(0, Math.min(1, 0.5 + k / band)) : (k > 0 ? 1 : 0);
            }
            if (bgc) {
                o[i] = bgc[0] + (ink[0] - bgc[0]) * v; o[i + 1] = bgc[1] + (ink[1] - bgc[1]) * v; o[i + 2] = bgc[2] + (ink[2] - bgc[2]) * v; o[i + 3] = 255;
            } else {
                o[i] = ink[0]; o[i + 1] = ink[1]; o[i + 2] = ink[2]; o[i + 3] = Math.round(v * 255);
            }
        }
        const c = $('ocCanvas');
        c.width = w; c.height = h;
        c.getContext('2d').putImageData(out, 0, 0);
        // Show a white ink on a dark stage so it stays visible
        const light = 0.299 * ink[0] + 0.587 * ink[1] + 0.114 * ink[2] > 200 && !bgc;
        $('ocStage').classList.toggle('tk-checker', !light);
        $('ocStage').style.background = light ? '#1f2937' : '';
    }

    const later = () => { clearTimeout(timer); timer = setTimeout(process, 100); };

    async function onFiles(files) {
        try {
            const im = await WTK.readImage(files[0]);
            const s = Math.min(1, MAX_SIDE / Math.max(im.width, im.height));
            const c = WTK.toCanvas(im.img, im.width * s, im.height * s);
            src = c.getContext('2d').getImageData(0, 0, c.width, c.height);
            name = WTK.baseName(im.file);
            $('ocMode').value = guessMode(src.data);
            $('ocWork').classList.remove('hidden');
            $('tkMsg').hidden = true;
            WTK.track('tool_use', { tool: 'one_colour' });
            process();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    document.querySelectorAll('.oc-ink').forEach((b) => b.addEventListener('click', () => { $('ocInk').value = b.dataset.c; process(); }));
    $('ocTh').addEventListener('input', later);
    ['ocInk', 'ocMode', 'ocSmooth', 'ocBg'].forEach((id) => $(id).addEventListener('change', process));
    $('ocInk').addEventListener('input', later);
    $('ocDownload').addEventListener('click', async () => {
        WTK.downloadBlob(await WTK.canvasToBlob($('ocCanvas'), 'image/png'), name + '-one-colour.png');
        WTK.track('tool_download', { tool: 'one_colour' });
    });
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

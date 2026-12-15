/* Monogram maker: draws a monogram on a canvas, checks real letter height for embroidery, exports a cropped PNG. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MIN_LETTER_MM = 4.5;
    let timer = 0, lastBox = null, lastSmallCap = 0;

    function opts() {
        return {
            text: $('mgText').value.trim() || 'A',
            layout: $('mgLayout').value,
            font: $('mgFont').value,
            frame: $('mgFrame').value,
            ink: $('mgInk').value,
            fabric: $('mgFabric').value,
        };
    }

    function fontStr(font, px) {
        const weight = font === 'Great Vibes' ? '400' : '700';
        return weight + ' ' + Math.round(px) + 'px "' + font + '", Georgia, serif';
    }

    /** Draws onto ctx (size S x S). Returns the cap height in px of the smallest letter. */
    function draw(ctx, S, o, withBg) {
        ctx.clearRect(0, 0, S, S);
        if (withBg) { ctx.fillStyle = o.fabric; ctx.fillRect(0, 0, S, S); }
        ctx.fillStyle = o.ink; ctx.strokeStyle = o.ink;
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        const c = S / 2, framed = o.frame !== 'none';
        const area = framed ? S * 0.52 : S * 0.8;           // width the text may use
        let smallCap = 0;

        const capOf = (px) => { ctx.font = fontStr(o.font, px); const m = ctx.measureText('H'); return m.actualBoundingBoxAscent || px * 0.7; };

        if (o.layout === 'classic' && o.text.replace(/\s/g, '').length >= 2) {
            const L = [...o.text.replace(/\s/g, '').toUpperCase()].slice(0, 3);
            // Classic order: first, LAST (big), middle. With 2 letters both are the same size.
            const big = L.length === 3 ? L[2] : null;
            const parts = L.length === 3 ? [L[0], big, L[1]] : L;
            let px = S * (framed ? 0.34 : 0.5);
            const sizes = parts.map((_, i) => (L.length === 3 && i !== 1 ? 0.68 : 1));
            const widthAt = (p) => parts.reduce((w, ch, i) => { ctx.font = fontStr(o.font, p * sizes[i]); return w + ctx.measureText(ch).width; }, 0) + p * 0.06 * (parts.length - 1);
            while (widthAt(px) > area && px > 10) px *= 0.95;
            const capBig = capOf(px);
            let x = c - widthAt(px) / 2;
            parts.forEach((ch, i) => {
                const p = px * sizes[i];
                ctx.font = fontStr(o.font, p);
                const w = ctx.measureText(ch).width;
                ctx.fillText(ch, x + w / 2, c + capBig / 2);  // all letters share the centre line
                x += w + px * 0.06;
            });
            smallCap = capOf(px * Math.min(...sizes));
        } else {
            const t = o.layout === 'word' ? o.text : o.text.replace(/\s/g, '').toUpperCase();
            let px = S * (framed ? 0.3 : 0.45);
            ctx.font = fontStr(o.font, px);
            while (ctx.measureText(t).width > area && px > 8) { px *= 0.95; ctx.font = fontStr(o.font, px); }
            const cap = capOf(px);
            ctx.font = fontStr(o.font, px);
            ctx.fillText(t, c, c + cap / 2);
            // Lower-case letters are smaller than capitals: x-height ~ 70% of cap height
            smallCap = /[a-z]/.test(t) ? cap * 0.7 : cap;
        }

        const lw = S * 0.018;
        ctx.lineWidth = lw;
        const r = S * 0.4;
        ctx.beginPath();
        if (o.frame === 'circle' || o.frame === 'double') {
            ctx.arc(c, c, r, 0, Math.PI * 2);
            if (o.frame === 'double') { ctx.moveTo(c + r * 0.88, c); ctx.arc(c, c, r * 0.88, 0, Math.PI * 2); }
        } else if (o.frame === 'square') {
            const s = r * 1.7, rad = S * 0.06, x0 = c - s / 2, y0 = c - s / 2;
            ctx.moveTo(x0 + rad, y0); ctx.arcTo(x0 + s, y0, x0 + s, y0 + s, rad); ctx.arcTo(x0 + s, y0 + s, x0, y0 + s, rad);
            ctx.arcTo(x0, y0 + s, x0, y0, rad); ctx.arcTo(x0, y0, x0 + s, y0, rad); ctx.closePath();
        } else if (o.frame === 'diamond') {
            ctx.moveTo(c, c - r * 1.12); ctx.lineTo(c + r * 1.12, c); ctx.lineTo(c, c + r * 1.12); ctx.lineTo(c - r * 1.12, c); ctx.closePath();
        } else if (o.frame === 'lines') {
            ctx.moveTo(c - r, c - r * 0.55); ctx.lineTo(c + r, c - r * 0.55);
            ctx.moveTo(c - r, c + r * 0.55); ctx.lineTo(c + r, c + r * 0.55);
        }
        if (framed) ctx.stroke();
        return smallCap;
    }

    /** Bounding box of drawn (non-transparent) pixels. */
    function contentBox(ctx, S) {
        const d = ctx.getImageData(0, 0, S, S).data;
        let x0 = S, y0 = S, x1 = -1, y1 = -1;
        for (let y = 0; y < S; y++) {
            for (let x = 0; x < S; x++) {
                if (d[(y * S + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
        }
        return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    }

    function render() {
        const o = opts();
        const cv = $('mgCanvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
        const S = cv.width;
        lastSmallCap = draw(ctx, S, o, false);
        lastBox = contentBox(ctx, S);
        draw(ctx, S, o, true);
        $('mgStage').style.background = o.fabric;
        checkSize();
    }

    function checkSize() {
        const msg = $('mgMsg');
        const hCm = parseFloat($('mgHeight').value);
        if (!lastBox || !(hCm > 0)) { msg.hidden = true; return; }
        const widthCm = hCm * lastBox.w / lastBox.h;
        const letterMm = hCm * 10 * lastSmallCap / lastBox.h;
        const base = 'Embroidery size: ' + hCm.toFixed(1) + ' x ' + widthCm.toFixed(1) + ' cm. Smallest letter: about ' + letterMm.toFixed(1) + ' mm tall.';
        if (letterMm < MIN_LETTER_MM) {
            WTK.say(msg, base + ' This is too small to stitch cleanly (keep letters at least ' + MIN_LETTER_MM + ' mm). Make it bigger or use fewer letters.', 'error');
        } else {
            WTK.say(msg, base + ' Good size for embroidery.', 'ok');
        }
    }

    const later = () => { clearTimeout(timer); timer = setTimeout(render, 80); };

    async function loadFont() {
        const f = $('mgFont').value;
        try { if (document.fonts && document.fonts.load) await document.fonts.load(fontStr(f, 80), 'AZW'); } catch (e) { /* fall back to Georgia */ }
        render();
    }

    ['mgText', 'mgInk', 'mgFabric'].forEach((id) => $(id).addEventListener('input', later));
    ['mgLayout', 'mgFrame'].forEach((id) => $(id).addEventListener('change', render));
    $('mgFont').addEventListener('change', loadFont);
    $('mgHeight').addEventListener('input', checkSize);
    $('mgLayout').addEventListener('change', () => {
        if ($('mgLayout').value === 'word' && $('mgText').value.length <= 3) $('mgText').value = 'Welzee';
        render();
    });

    $('mgDownload').addEventListener('click', async () => {
        const o = opts(), S = 2000, pad = 40;
        const big = document.createElement('canvas'); big.width = big.height = S;
        const bctx = big.getContext('2d', { willReadFrequently: true });
        draw(bctx, S, o, false);
        const box = contentBox(bctx, S) || { x: 0, y: 0, w: S, h: S };
        const out = document.createElement('canvas');
        out.width = box.w + pad * 2; out.height = box.h + pad * 2;
        const octx = out.getContext('2d');
        if (!$('mgTransparent').checked) { octx.fillStyle = o.fabric; octx.fillRect(0, 0, out.width, out.height); }
        octx.drawImage(big, box.x, box.y, box.w, box.h, pad, pad, box.w, box.h);
        const name = 'monogram-' + (o.text.replace(/[^\w]+/g, '').slice(0, 14) || 'welzee') + '.png';
        WTK.downloadBlob(await WTK.canvasToBlob(out, 'image/png'), name);
        WTK.track('tool_download', { tool: 'monogram' });
    });

    loadFont();
    WTK.track('tool_use', { tool: 'monogram' });
})();

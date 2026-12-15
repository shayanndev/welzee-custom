/* Monogram maker: draws a monogram (letters, optional second line, frame) on a canvas, checks the real letter
 * height for embroidery, estimates stitches and thread colours, exports a cropped PNG, and can hand the design
 * to the 3D studio (localStorage 'welzee_import_logo' + ?import=1, read by assets/js/3d/order-state.js). */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MIN_LETTER_MM = 4.5;
    // Monograms are sewn with satin columns: about 2 stitches per 0.4 mm along each column, i.e. ~2.5 stitches
    // per mm of outline, plus ~30% for underlay. Wide solid areas use the fill rule (stitches per square inch).
    const SATIN_PER_MM_OUTLINE = 2.5 * 1.3;
    const FILL_DENSITY = 1700;
    let timer = 0, last = null;          // last measurement { box, smallCap, cover }

    const SCRIPT_FONTS = ['Great Vibes', 'Pinyon Script', 'Bebas Neue'];

    function opts() {
        return {
            text: $('mgText').value.trim() || 'A',
            sub: $('mgSub').value.trim(),
            layout: $('mgLayout').value,
            font: $('mgFont').value,
            frame: $('mgFrame').value,
            ink: $('mgInk').value,
            ink2: $('mgInk2').value,
            fabric: $('mgFabric').value,
        };
    }

    function fontStr(font, px) {
        const weight = SCRIPT_FONTS.includes(font) ? '400' : '700';
        return weight + ' ' + Math.max(1, Math.round(px)) + 'px "' + font + '", Georgia, serif';
    }

    /** Letter-spaced text centred on x (works in every browser, unlike ctx.letterSpacing). */
    function spaced(ctx, t, x, y, gap) {
        const chars = [...t], ws = chars.map((ch) => ctx.measureText(ch).width);
        const total = ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
        let cx = x - total / 2;
        ctx.textAlign = 'left';
        chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += ws[i] + gap; });
        ctx.textAlign = 'center';
        return total;
    }

    function laurel(ctx, c, R, S) {
        for (const side of [1, -1]) {
            const at = (t) => Math.PI / 2 + side * (0.22 + t * (Math.PI - 0.95));
            ctx.beginPath();
            ctx.lineWidth = S * 0.01;
            for (let i = 0; i <= 40; i++) {
                const a = at(i / 40), x = c + Math.cos(a) * R, y = c + Math.sin(a) * R;
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.stroke();
            for (let i = 0; i < 9; i++) {
                const t = 0.06 + i * 0.105, a = at(t);
                const dir = a + side * Math.PI / 2;                       // growth direction along the stem
                for (const k of [1, -1]) {
                    const rr = R + k * S * 0.022;
                    ctx.save();
                    ctx.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
                    ctx.rotate(dir + k * side * 0.55);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, S * 0.034 * (1 - i * 0.04), S * 0.012, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }
        }
    }

    /** Draws onto ctx (S x S). Returns { smallCap } in px (smallest letter cap height). */
    function draw(ctx, S, o, withBg) {
        ctx.clearRect(0, 0, S, S);
        if (withBg) { ctx.fillStyle = o.fabric; ctx.fillRect(0, 0, S, S); }
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        const c = S / 2, framed = o.frame !== 'none';
        const area = { none: 0.8, shield: 0.42, laurel: 0.46, diamond: 0.44 }[o.frame] || 0.52;
        const maxW = S * area;
        const hasSub = !!o.sub;
        const capOf = (px) => { ctx.font = fontStr(o.font, px); const m = ctx.measureText('H'); return m.actualBoundingBoxAscent || px * 0.7; };
        let smallCap, capBig, mainBase;
        const midY = c - (hasSub ? S * (framed ? 0.05 : 0.07) : 0) + (o.frame === 'shield' ? -S * 0.03 : 0);

        ctx.fillStyle = o.ink;
        const letters = o.text.replace(/\s/g, '');
        if (o.layout === 'classic' && letters.length >= 2) {
            const L = [...letters.toUpperCase()].slice(0, 3);
            // Classic order: first, LAST (big, in the middle), middle. With 2 letters both are the same size.
            const parts = L.length === 3 ? [L[0], L[2], L[1]] : L;
            const sizes = parts.map((_, i) => (L.length === 3 && i !== 1 ? 0.68 : 1));
            let px = S * (framed ? 0.34 : 0.5) * (hasSub ? 0.85 : 1);
            const widthAt = (p) => parts.reduce((w, ch, i) => { ctx.font = fontStr(o.font, p * sizes[i]); return w + ctx.measureText(ch).width; }, 0) + p * 0.06 * (parts.length - 1);
            while (widthAt(px) > maxW && px > 10) px *= 0.95;
            capBig = capOf(px);
            mainBase = midY + capBig / 2;
            let x = c - widthAt(px) / 2;
            parts.forEach((ch, i) => {
                const p = px * sizes[i];
                ctx.font = fontStr(o.font, p);
                const w = ctx.measureText(ch).width;
                const capHere = capOf(p);
                ctx.font = fontStr(o.font, p);
                ctx.fillText(ch, x + w / 2, midY + capHere / 2);   // every letter centred on the same line
                x += w + px * 0.06;
            });
            smallCap = capOf(px * Math.min(...sizes));
        } else {
            const t = o.layout === 'word' ? o.text : letters.toUpperCase();
            let px = S * (framed ? 0.3 : 0.45) * (hasSub ? 0.85 : 1);
            ctx.font = fontStr(o.font, px);
            while (ctx.measureText(t).width > maxW && px > 8) { px *= 0.95; ctx.font = fontStr(o.font, px); }
            capBig = capOf(px);
            ctx.font = fontStr(o.font, px);
            mainBase = midY + capBig / 2;
            ctx.fillText(t, c, mainBase);
            // Lower-case letters are smaller than capitals: x-height ~ 70% of cap height
            smallCap = /[a-z]/.test(t) && !SCRIPT_FONTS.includes(o.font) ? capBig * 0.7 : capBig;
        }

        let contentBottom = mainBase;
        ctx.fillStyle = o.ink2;
        if (hasSub) {
            let sp = S * 0.06;
            const subFont = (p) => '700 ' + Math.round(p) + 'px "Montserrat", Arial, sans-serif';
            const subText = o.sub.toUpperCase();
            const gapOf = (p) => p * 0.18;
            ctx.font = subFont(sp);
            const wOf = () => [...subText].reduce((w, ch) => w + ctx.measureText(ch).width, 0) + gapOf(sp) * (subText.length - 1);
            while (wOf() > maxW * 0.95 && sp > 6) { sp *= 0.95; ctx.font = subFont(sp); }
            const subCap = ctx.measureText('H').actualBoundingBoxAscent || sp * 0.7;
            const subBase = mainBase + S * 0.045 + subCap;
            spaced(ctx, subText, c, subBase, gapOf(sp));
            contentBottom = subBase;
            smallCap = Math.min(smallCap, subCap);
        }

        ctx.strokeStyle = o.ink2;
        const lw = S * 0.018;
        ctx.lineWidth = lw;
        const r = S * 0.4;
        ctx.beginPath();
        if (o.frame === 'circle' || o.frame === 'double') {
            ctx.arc(c, c, r, 0, Math.PI * 2);
            if (o.frame === 'double') { ctx.moveTo(c + r * 0.88, c); ctx.arc(c, c, r * 0.88, 0, Math.PI * 2); }
            ctx.stroke();
        } else if (o.frame === 'square') {
            const s = r * 1.7, rad = S * 0.06, x0 = c - s / 2, y0 = c - s / 2;
            ctx.moveTo(x0 + rad, y0); ctx.arcTo(x0 + s, y0, x0 + s, y0 + s, rad); ctx.arcTo(x0 + s, y0 + s, x0, y0 + s, rad);
            ctx.arcTo(x0, y0 + s, x0, y0, rad); ctx.arcTo(x0, y0, x0 + s, y0, rad); ctx.closePath();
            ctx.stroke();
        } else if (o.frame === 'diamond') {
            ctx.moveTo(c, c - r * 1.12); ctx.lineTo(c + r * 1.12, c); ctx.lineTo(c, c + r * 1.12); ctx.lineTo(c - r * 1.12, c); ctx.closePath();
            ctx.stroke();
        } else if (o.frame === 'shield') {
            const w = r * 1.5, top = c - r * 1.05, x0 = c - w / 2, x1 = c + w / 2;
            ctx.moveTo(x0, top); ctx.lineTo(x1, top); ctx.lineTo(x1, c + r * 0.1);
            ctx.quadraticCurveTo(x1, c + r * 0.85, c, c + r * 1.15); ctx.quadraticCurveTo(x0, c + r * 0.85, x0, c + r * 0.1);
            ctx.closePath();
            ctx.stroke();
        } else if (o.frame === 'lines') {
            const yTop = mainBase - capBig - S * 0.06, yBot = contentBottom + S * 0.06;
            ctx.moveTo(c - r, yTop); ctx.lineTo(c + r, yTop);
            ctx.moveTo(c - r, yBot); ctx.lineTo(c + r, yBot);
            ctx.stroke();
        } else if (o.frame === 'laurel') {
            ctx.fillStyle = o.ink2;
            laurel(ctx, c, r, S);
        }
        return { smallCap };
    }

    /** Bounding box of drawn pixels and how much of the box is covered with thread. */
    function measure(ctx, S) {
        const d = ctx.getImageData(0, 0, S, S).data;
        let x0 = S, y0 = S, x1 = -1, y1 = -1, filled = 0, edge = 0;
        const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 128;
        for (let y = 0; y < S; y++) {
            for (let x = 0; x < S; x++) {
                const a = d[(y * S + x) * 4 + 3];
                if (a > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
                if (a > 128) {
                    filled++;
                    if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) edge++;
                }
            }
        }
        if (x1 < 0) return null;
        const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
        // Edge pixels on a pixel grid over-count diagonal outlines by ~25%
        return { box, cover: filled / (box.w * box.h), outlinePx: edge * 0.8 };
    }

    function render() {
        const o = opts();
        const cv = $('mgCanvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
        const S = cv.width;
        const r = draw(ctx, S, o, false);
        const m = measure(ctx, S);
        last = m ? { box: m.box, cover: m.cover, outlinePx: m.outlinePx, smallCap: r.smallCap } : null;
        draw(ctx, S, o, true);
        $('mgStage').style.background = o.fabric;
        report();
    }

    function report() {
        const msg = $('mgMsg'), o = opts();
        const hCm = parseFloat($('mgHeight').value);
        if (!last || !(hCm > 0)) { msg.hidden = true; return; }
        const wCm = hCm * last.box.w / last.box.h;
        const letterMm = hCm * 10 * last.smallCap / last.box.h;
        const areaIn2 = (wCm / 2.54) * (hCm / 2.54);
        const mmPerPx = hCm * 10 / last.box.h;
        const stitches = Math.max(last.outlinePx * mmPerPx * SATIN_PER_MM_OUTLINE, areaIn2 * last.cover * FILL_DENSITY);
        const usesInk2 = o.frame !== 'none' || !!o.sub;
        const threads = usesInk2 && o.ink2.toLowerCase() !== o.ink.toLowerCase() ? 2 : 1;
        $('mgStSize').textContent = wCm.toFixed(1) + ' x ' + hCm.toFixed(1) + ' cm';
        $('mgStLetter').textContent = letterMm.toFixed(1) + ' mm';
        $('mgStStitch').textContent = WTK.fmtNum(Math.round(stitches * 0.8 / 100) * 100) + '–' + WTK.fmtNum(Math.round(stitches * 1.2 / 100) * 100);
        $('mgStThread').textContent = threads;
        $('mgStLetter').parentElement.classList.toggle('!border-red-300', letterMm < MIN_LETTER_MM);
        if (letterMm < MIN_LETTER_MM) {
            WTK.say(msg, 'The smallest letters would be ' + letterMm.toFixed(1) + ' mm tall: too small to stitch cleanly (keep at least ' + MIN_LETTER_MM + ' mm). Make it taller, use fewer letters' + (o.sub ? ' or remove the second line' : '') + '.', 'error');
        } else if (wCm > 30 || hCm > 30) {
            WTK.say(msg, 'This is larger than most embroidery hoops (about 30 cm). Back designs this big are usually printed instead.', 'info');
        } else {
            WTK.say(msg, 'Good size for embroidery. Stitch count is an estimate; the exact number comes from digitizing.', 'ok');
        }
    }

    const later = () => { clearTimeout(timer); timer = setTimeout(render, 80); };

    async function loadFonts() {
        const f = $('mgFont').value;
        try {
            if (document.fonts && document.fonts.load) {
                await Promise.all([document.fonts.load(fontStr(f, 80), 'AZW'), document.fonts.load('700 40px "Montserrat"', 'EST')]);
            }
        } catch (e) { /* fall back to Georgia */ }
        render();
    }

    /** Transparent, cropped PNG canvas of the design (long side <= maxSide). */
    function exportCanvas(maxSide, withBg) {
        const o = opts(), S = 2000, pad = 40;
        const big = document.createElement('canvas'); big.width = big.height = S;
        const bctx = big.getContext('2d', { willReadFrequently: true });
        draw(bctx, S, o, false);
        const m = measure(bctx, S);
        const box = m ? m.box : { x: 0, y: 0, w: S, h: S };
        const k = Math.min(1, maxSide / (Math.max(box.w, box.h) + pad * 2));
        const out = document.createElement('canvas');
        out.width = Math.round((box.w + pad * 2) * k); out.height = Math.round((box.h + pad * 2) * k);
        const octx = out.getContext('2d');
        if (withBg) { octx.fillStyle = o.fabric; octx.fillRect(0, 0, out.width, out.height); }
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(big, box.x, box.y, box.w, box.h, pad * k, pad * k, box.w * k, box.h * k);
        return out;
    }

    const fileName = () => 'monogram-' + (opts().text.replace(/[^\w]+/g, '').slice(0, 14) || 'welzee');

    $('mgDownload').addEventListener('click', async () => {
        const out = exportCanvas(2100, !$('mgTransparent').checked);
        WTK.downloadBlob(await WTK.canvasToBlob(out, 'image/png'), fileName() + '.png');
        WTK.track('tool_download', { tool: 'monogram' });
    });

    $('mgTry').addEventListener('click', () => {
        let data = exportCanvas(1200, false).toDataURL('image/png');
        try {
            try { localStorage.setItem('welzee_import_logo', JSON.stringify({ data, name: fileName() + '.png', t: Date.now() })); }
            catch (e) {   // storage full: try a smaller copy
                data = exportCanvas(700, false).toDataURL('image/png');
                localStorage.setItem('welzee_import_logo', JSON.stringify({ data, name: fileName() + '.png', t: Date.now() }));
            }
        } catch (e) {
            WTK.say($('mgMsg'), 'Your browser blocked storage, so the monogram cannot be passed on. Download the PNG and upload it in the 3D studio instead.', 'error');
            return;
        }
        WTK.track('tool_use', { tool: 'monogram_to_3d', product: $('mgProduct').value });
        const q = new URLSearchParams({ product: $('mgProduct').value, color: opts().fabric, import: '1' });
        window.location.href = '3d-mockup-generator?' + q.toString();
    });

    document.querySelectorAll('.mg-thread').forEach((b) => b.addEventListener('click', () => {
        $('mgInk').value = b.dataset.c; $('mgInk2').value = b.dataset.c; render();
    }));
    ['mgText', 'mgSub', 'mgInk', 'mgInk2', 'mgFabric'].forEach((id) => $(id).addEventListener('input', later));
    $('mgFrame').addEventListener('change', render);
    $('mgFont').addEventListener('change', loadFonts);
    $('mgPlace').addEventListener('change', () => { if ($('mgPlace').value) { $('mgHeight').value = $('mgPlace').value; report(); } });
    $('mgHeight').addEventListener('input', () => { $('mgPlace').value = ''; report(); });
    $('mgLayout').addEventListener('change', () => {
        if ($('mgLayout').value === 'word' && $('mgText').value.length <= 3) $('mgText').value = 'Welzee';
        render();
    });

    loadFonts();
})();

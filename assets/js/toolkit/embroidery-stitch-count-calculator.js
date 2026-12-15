/* Embroidery stitch count calculator: area x coverage x density (stitches per square inch). */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const W = $('scW'), H = $('scH'), unit = $('scUnit'), lock = $('scLock'), cov = $('scCov'), style = $('scStyle'),
        colors = $('scColors'), qty = $('scQty'), textH = $('scText');
    const SPM = 700;               // typical commercial machine speed, stitches per minute
    const CHANGE_MIN = 0.3;        // minutes per colour change and trim
    let ratio = W.value / H.value; // width / height of the uploaded logo

    function fmtTime(min) {
        if (min < 1) return Math.max(1, Math.round(min * 60)) + ' s';
        if (min < 60) return Math.round(min) + ' min';
        const h = Math.floor(min / 60), m = Math.round(min % 60);
        return h + ' h ' + (m ? m + ' min' : '');
    }

    function calc() {
        const toIn = unit.value === 'cm' ? 1 / WTK.CM_PER_IN : 1;
        const wIn = Math.max(0, parseFloat(W.value) || 0) * toIn;
        const hIn = Math.max(0, parseFloat(H.value) || 0) * toIn;
        const coverage = (parseFloat(cov.value) || 0) / 100;
        const density = parseFloat(style.value) || 1700;
        const n = Math.max(1, parseInt(colors.value, 10) || 1);
        const pieces = Math.max(1, parseInt(qty.value, 10) || 1);
        $('scCovVal').textContent = Math.round(coverage * 100) + '%';

        const stitches = wIn * hIn * coverage * density;
        if (!stitches) { ['scStitches', 'scClass', 'scTime', 'scTotal'].forEach((id) => { $(id).textContent = '-'; }); return; }
        const lo = Math.round(stitches * 0.8 / 100) * 100, hi = Math.round(stitches * 1.2 / 100) * 100;
        $('scStitches').textContent = WTK.fmtNum(lo) + ' – ' + WTK.fmtNum(hi);
        $('scClass').textContent = stitches < 5000 ? 'Small' : stitches < 10000 ? 'Medium' : stitches < 20000 ? 'Large' : 'Very large';
        const perPiece = stitches / SPM + (n - 1) * CHANGE_MIN;
        $('scTime').textContent = fmtTime(perPiece);
        $('scTotal').textContent = fmtTime(perPiece * pieces);
        $('scTotalLbl').textContent = 'Time for ' + WTK.fmtNum(pieces) + ' pieces (1 head)';

        const notes = [];
        const th = parseFloat(textH.value);
        if (th && th < 4.5) notes.push('Text smaller than about 4.5 mm is hard to read in thread. Make the lettering taller or use printing for it.');
        const minSide = Math.min(wIn, hIn) * WTK.CM_PER_IN;
        if (minSide && minSide < 1.5) notes.push('This design is very small. Fine details will be simplified when it is digitized.');
        if (wIn * WTK.CM_PER_IN > 30 || hIn * WTK.CM_PER_IN > 35) notes.push('This is larger than most embroidery hoops for garments (about 30 x 35 cm). Large back designs may need printing or a jacket-back hoop.');
        if (stitches > 25000) notes.push('Very high stitch counts make the fabric stiff and heavy. A lighter fill or printing may be better for big areas.');
        WTK.say($('scNote'), notes.join(' '), notes.length ? 'info' : 'info');
        if (!notes.length) $('scNote').hidden = true;
    }

    function onSize(changed) {
        if (lock.checked && ratio > 0) {
            if (changed === W) H.value = (parseFloat(W.value) / ratio).toFixed(1);
            else W.value = (parseFloat(H.value) * ratio).toFixed(1);
        }
        calc();
    }

    /** Measures ink coverage (inside the logo's own bounding box) and counts main colours. */
    function analyse(img, iw, ih) {
        const scale = Math.min(1, 500 / Math.max(iw, ih));
        const c = WTK.toCanvas(img, iw * scale, ih * scale);
        const { width: w, height: h } = c;
        const d = c.getContext('2d').getImageData(0, 0, w, h).data;
        // Background: transparent, or the colour of the corners when the image is opaque
        const corner = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
        const cs = [corner(0, 0), corner(w - 1, 0), corner(0, h - 1), corner(w - 1, h - 1)];
        const opaqueBg = cs.every((p) => p[3] > 250);
        const bg = opaqueBg ? cs[0] : null;
        const isInk = (i) => {
            if (d[i + 3] < 40) return false;
            if (!bg) return true;
            return Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 60;
        };
        let minX = w, minY = h, maxX = -1, maxY = -1, ink = 0;
        const buckets = new Map();
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                if (!isInk(i)) continue;
                ink++;
                if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
                const key = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | (d[i + 2] >> 5);
                buckets.set(key, (buckets.get(key) || 0) + 1);
            }
        }
        if (!ink) return null;
        const bw = maxX - minX + 1, bh = maxY - minY + 1;
        const main = [...buckets.values()].filter((n) => n / ink > 0.03).length;
        return { coverage: Math.min(1, ink / (bw * bh)), ratio: bw / bh, colours: Math.max(1, Math.min(15, main)) };
    }

    async function onFiles(files) {
        const msg = $('tkMsg');
        try {
            const im = await WTK.readImage(files[0]);
            $('scPreview').src = im.url;
            $('scPreviewWrap').classList.remove('hidden');
            const a = analyse(im.img, im.width, im.height);
            if (!a) { WTK.say(msg, 'No logo shapes found in this image. Is it completely empty or one flat colour?', 'error'); return; }
            ratio = a.ratio;
            cov.value = Math.round(a.coverage * 100);
            colors.value = a.colours;
            lock.checked = true;
            H.value = (parseFloat(W.value) / ratio).toFixed(1);
            WTK.say(msg, 'Logo measured: about ' + Math.round(a.coverage * 100) + '% of its area is covered and it has about ' + a.colours + ' main colour' + (a.colours > 1 ? 's' : '') + '. Now set the width you want.', 'ok');
            WTK.track('tool_use', { tool: 'stitch_count', action: 'logo' });
            calc();
        } catch (e) {
            WTK.say(msg, e.message, 'error');
        }
    }

    W.addEventListener('input', () => onSize(W));
    H.addEventListener('input', () => onSize(H));
    unit.addEventListener('change', () => {
        const f = unit.value === 'cm' ? WTK.CM_PER_IN : 1 / WTK.CM_PER_IN;
        W.value = ((parseFloat(W.value) || 0) * f).toFixed(1);
        H.value = ((parseFloat(H.value) || 0) * f).toFixed(1);
        calc();
    });
    [cov, style, colors, qty, textH].forEach((el) => el.addEventListener('input', calc));
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
    calc();
})();

/* Image resizer: pixel or percentage resize with ratio lock, high-quality step-down, PNG/JPG/WebP output. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_OUT = 10000, MAX_OUT_PIXELS = 40e6;
    let im = null;

    const ratio = () => im.width / im.height;

    function target() {
        if ($('rsMode').value === 'pct') {
            const p = parseInt($('rsPct').value, 10) / 100;
            return { w: Math.max(1, Math.round(im.width * p)), h: Math.max(1, Math.round(im.height * p)) };
        }
        return { w: parseInt($('rsW').value, 10) || 0, h: parseInt($('rsH').value, 10) || 0 };
    }

    function update() {
        if (!im) return;
        $('rsPctVal').textContent = $('rsPct').value;
        const t = target();
        const note = $('rsNote');
        if (t.w > im.width || t.h > im.height) note.textContent = 'Making an image bigger cannot add real detail: it may look soft. For printing, start from a larger original if you can.';
        else note.textContent = '';
        $('rsInfo').textContent = 'Original: ' + im.width + ' x ' + im.height + ' px (' + WTK.fmtBytes(im.file.size) + ')  ->  New: ' + t.w + ' x ' + t.h + ' px';
    }

    /** Halves the size step by step when shrinking a lot: sharper result than a single big jump. */
    function resize(img, sw, sh, w, h) {
        let src = img, cw = sw, ch = sh;
        while (cw / 2 >= w && ch / 2 >= h) {
            const c = document.createElement('canvas');
            c.width = Math.round(cw / 2); c.height = Math.round(ch / 2);
            const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
            x.drawImage(src, 0, 0, c.width, c.height);
            src = c; cw = c.width; ch = c.height;
        }
        const out = document.createElement('canvas');
        out.width = w; out.height = h;
        const ctx = out.getContext('2d'); ctx.imageSmoothingQuality = 'high';
        return { out, ctx, src };
    }

    async function onFiles(files) {
        try {
            if (im) URL.revokeObjectURL(im.url);
            im = await WTK.readImage(files[0]);
            $('rsPreview').src = im.url;
            $('rsW').value = im.width; $('rsH').value = im.height;
            $('rsWork').classList.remove('hidden');
            $('tkMsg').hidden = true;
            update();
            WTK.track('tool_use', { tool: 'resizer' });
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    $('rsMode').addEventListener('change', () => {
        const pct = $('rsMode').value === 'pct';
        $('rsPxBox').classList.toggle('hidden', pct);
        $('rsPctBox').classList.toggle('hidden', !pct);
        update();
    });
    $('rsW').addEventListener('input', () => { if (im && $('rsLock').checked) $('rsH').value = Math.max(1, Math.round(($('rsW').value || 0) / ratio())); update(); });
    $('rsH').addEventListener('input', () => { if (im && $('rsLock').checked) $('rsW').value = Math.max(1, Math.round(($('rsH').value || 0) * ratio())); update(); });
    $('rsPct').addEventListener('input', update);
    document.querySelectorAll('.rs-quick').forEach((b) => b.addEventListener('click', () => {
        if (!im) return;
        $('rsMode').value = 'px'; $('rsMode').dispatchEvent(new Event('change'));
        $('rsW').value = b.dataset.w;
        if (b.dataset.h) { $('rsH').value = b.dataset.h; $('rsLock').checked = false; }
        else { $('rsLock').checked = true; $('rsH').value = Math.round(b.dataset.w / ratio()); }
        update();
    }));

    $('rsDownload').addEventListener('click', async () => {
        if (!im) return;
        const t = target();
        if (t.w < 1 || t.h < 1 || t.w > MAX_OUT || t.h > MAX_OUT || t.w * t.h > MAX_OUT_PIXELS) {
            WTK.say($('tkMsg'), 'Please choose a size between 1 and ' + MAX_OUT + ' px per side (and under 40 megapixels).', 'error');
            return;
        }
        let type = $('rsFormat').value;
        if (type === 'same') type = /png|gif|svg/.test(im.file.type) ? 'image/png' : (/webp/.test(im.file.type) ? 'image/webp' : 'image/jpeg');
        const { out, ctx, src } = resize(im.img, im.width, im.height, t.w, t.h);
        // "Cover" when the shape changes (crop the centre), so the picture is never stretched
        const sr = src.width / src.height, tr = t.w / t.h;
        let sx = 0, sy = 0, sw = src.width, sh = src.height;
        if (Math.abs(sr - tr) > 0.01) {
            if (sr > tr) { sw = sh * tr; sx = (src.width - sw) / 2; } else { sh = sw / tr; sy = (src.height - sh) / 2; }
        }
        if (type === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, t.w, t.h); }
        ctx.drawImage(src, sx, sy, sw, sh, 0, 0, t.w, t.h);
        try {
            let blob = await WTK.canvasToBlob(out, type, 0.9);
            if (blob.type !== type) type = blob.type;   // browser could not make WebP: it gave PNG instead
            const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[type] || 'png';
            WTK.downloadBlob(blob, WTK.baseName(im.file) + '-' + t.w + 'x' + t.h + '.' + ext);
            WTK.say($('tkMsg'), 'Done: ' + t.w + ' x ' + t.h + ' px, ' + WTK.fmtBytes(blob.size) + '.' + (Math.abs(sr - tr) > 0.01 ? ' The shape changed, so the edges were trimmed from the centre (no stretching).' : ''), 'ok');
            WTK.track('tool_download', { tool: 'resizer' });
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    });

    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

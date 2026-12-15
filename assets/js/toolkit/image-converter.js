/* Image converter: draw to canvas, export as PNG / JPG / WebP. SVG is rendered at the chosen width. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };
    let items = [];

    async function convert(it) {
        const type = $('cvFormat').value;
        let w = it.width, h = it.height;
        if (it.isSvg) {
            const sw = Math.min(8000, Math.max(64, parseInt($('cvSvgW').value, 10) || 2000));
            h = Math.round(sw * it.height / it.width);
            w = sw;
        }
        const c = WTK.toCanvas(it.img, w, h, type === 'image/jpeg' ? $('cvBg').value : null);
        it.blob = await WTK.canvasToBlob(c, type, 0.92);
        it.name = WTK.baseName(it.file) + '.' + (EXT[it.blob.type] || 'png');
        it.outW = w; it.outH = h;
        it.fallback = it.blob.type !== type;   // e.g. a browser without WebP export
    }

    async function render() {
        if (!items.length) return;
        $('cvList').innerHTML = '<p class="text-sm text-gray-500">Converting...</p>';
        for (const it of items) await convert(it);
        $('cvList').innerHTML = items.map((it, i) =>
            '<div class="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white">' +
            '<span class="flex-1 min-w-[10rem] text-sm font-semibold text-secondary truncate">' + it.file.name.replace(/</g, '&lt;') + '</span>' +
            '<span class="text-xs text-gray-600">&rarr; <b class="text-secondary">' + it.name.replace(/</g, '&lt;') + '</b> &middot; ' + it.outW + ' x ' + it.outH + ' &middot; ' + WTK.fmtBytes(it.blob.size) +
            (it.fallback ? ' <span class="text-red-700">(this browser cannot save that format; saved as ' + (EXT[it.blob.type] || 'PNG').toUpperCase() + ')</span>' : '') + '</span>' +
            '<button type="button" class="tk-btn tk-btn-light !py-1.5 cv-dl" data-i="' + i + '"><i class="fa-solid fa-download"></i> Download</button></div>').join('');
        $('cvTotal').classList.toggle('hidden', items.length < 2);
    }

    async function onFiles(files) {
        items = [];
        $('tkMsg').hidden = true;
        for (const f of files.slice(0, 20)) {
            try { const im = await WTK.readImage(f); items.push({ file: f, img: im.img, width: im.width, height: im.height, isSvg: im.isSvg }); }
            catch (e) { WTK.say($('tkMsg'), f.name + ': ' + e.message, 'error'); }
        }
        WTK.track('tool_use', { tool: 'converter', count: items.length });
        render();
    }

    ['cvFormat', 'cvBg', 'cvSvgW'].forEach((id) => $(id).addEventListener('change', render));
    $('cvList').addEventListener('click', (e) => {
        const b = e.target.closest('.cv-dl');
        if (!b) return;
        const it = items[+b.dataset.i];
        WTK.downloadBlob(it.blob, it.name);
        WTK.track('tool_download', { tool: 'converter' });
    });
    $('cvAll').addEventListener('click', () => items.forEach((it, i) => setTimeout(() => WTK.downloadBlob(it.blob, it.name), i * 400)));
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

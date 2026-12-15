/* Image compressor: re-encode with the browser's JPG/WebP encoder at the chosen quality and width. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const MAX_FILES = 20;
    let items = [];   // { file, img, width, height, blob, name }

    const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };

    async function encode(it) {
        let type = $('icFormat').value;
        if (type === 'same') type = EXT[it.file.type] ? it.file.type : 'image/jpeg';
        const max = parseInt($('icMax').value, 10) || 0;
        const s = max && it.width > max ? max / it.width : 1;
        // JPG has no transparency: put transparent areas on white
        const c = WTK.toCanvas(it.img, it.width * s, it.height * s, type === 'image/jpeg' ? '#ffffff' : null);
        let blob = await WTK.canvasToBlob(c, type, parseInt($('icQ').value, 10) / 100);
        let kept = false;
        // Never hand back a bigger file at the same pixel size: keep the original (in its own format)
        if (blob.size >= it.file.size && s === 1) { blob = it.file; kept = true; }
        it.blob = blob;
        it.kept = kept;
        it.name = kept ? it.file.name : WTK.baseName(it.file) + '-compressed.' + (EXT[blob.type] || 'jpg');
        it.outW = kept ? it.width : c.width; it.outH = kept ? it.height : c.height;
    }

    function row(it, i) {
        const saved = it.file.size ? Math.round((1 - it.blob.size / it.file.size) * 100) : 0;
        const label = it.kept ? 'already small, kept original' : (saved >= 0 ? '-' + saved + '%' : '+' + (-saved) + '%');
        return '<div class="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white">' +
            '<span class="flex-1 min-w-[10rem] text-sm font-semibold text-secondary truncate" title="' + it.file.name.replace(/"/g, '') + '">' + it.file.name.replace(/</g, '&lt;') + '</span>' +
            '<span class="text-xs text-gray-600">' + WTK.fmtBytes(it.file.size) + ' &rarr; <b class="text-secondary">' + WTK.fmtBytes(it.blob.size) + '</b> (' + label + ') &middot; ' + it.outW + ' x ' + it.outH + '</span>' +
            '<button type="button" class="tk-btn tk-btn-light !py-1.5 ic-dl" data-i="' + i + '"><i class="fa-solid fa-download"></i> Download</button></div>';
    }

    async function renderAll() {
        if (!items.length) return;
        $('icList').innerHTML = '<p class="text-sm text-gray-500">Compressing...</p>';
        for (const it of items) await encode(it);
        $('icList').innerHTML = items.map(row).join('');
        const before = items.reduce((s, it) => s + it.file.size, 0), after = items.reduce((s, it) => s + it.blob.size, 0);
        $('icSummary').innerHTML = items.length + ' image' + (items.length > 1 ? 's' : '') + ': ' + WTK.fmtBytes(before) + ' &rarr; <b>' + WTK.fmtBytes(after) + '</b> (' + Math.round((1 - after / before) * 100) + '% smaller)';
        $('icTotal').classList.remove('hidden');
    }

    let t = 0;
    const later = () => { clearTimeout(t); t = setTimeout(renderAll, 250); };

    async function onFiles(files) {
        const list = files.filter((f) => /image\/(png|jpeg|webp)/.test(f.type)).slice(0, MAX_FILES);
        if (!list.length) { WTK.say($('tkMsg'), 'Please choose JPG, PNG or WebP images.', 'error'); return; }
        WTK.say($('tkMsg'), files.length > MAX_FILES ? 'Only the first ' + MAX_FILES + ' images are used.' : '', 'info');
        if (files.length <= MAX_FILES) $('tkMsg').hidden = true;
        items = [];
        for (const f of list) {
            try { const im = await WTK.readImage(f); items.push({ file: f, img: im.img, width: im.width, height: im.height }); }
            catch (e) { WTK.say($('tkMsg'), f.name + ': ' + e.message, 'error'); }
        }
        WTK.track('tool_use', { tool: 'compressor', count: items.length });
        renderAll();
    }

    $('icQ').addEventListener('input', () => { $('icQVal').textContent = $('icQ').value; later(); });
    ['icFormat', 'icMax'].forEach((id) => $(id).addEventListener('change', renderAll));
    $('icList').addEventListener('click', (e) => {
        const b = e.target.closest('.ic-dl');
        if (!b) return;
        const it = items[+b.dataset.i];
        WTK.downloadBlob(it.blob, it.name);
        WTK.track('tool_download', { tool: 'compressor' });
    });
    $('icAll').addEventListener('click', () => {
        items.forEach((it, i) => setTimeout(() => WTK.downloadBlob(it.blob, it.name), i * 400));
        WTK.track('tool_download', { tool: 'compressor', count: items.length });
    });
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

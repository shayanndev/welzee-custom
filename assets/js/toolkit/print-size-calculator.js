/* Print size calculator: inches = pixels / DPI, pixels = inches x DPI. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const num = (id) => Math.max(0, parseFloat($(id).value) || 0);

    function a() {
        const dpi = num('psDpiA'), w = num('psPxW'), h = num('psPxH');
        if (!dpi || !w || !h) { $('psOutCm').textContent = $('psOutIn').textContent = '-'; return; }
        const wi = w / dpi, hi = h / dpi;
        $('psOutCm').textContent = (wi * WTK.CM_PER_IN).toFixed(1) + ' x ' + (hi * WTK.CM_PER_IN).toFixed(1);
        $('psOutIn').textContent = wi.toFixed(2) + ' x ' + hi.toFixed(2);
    }

    function b() {
        const dpi = num('psDpiB'), f = $('psUnit').value === 'cm' ? 1 / WTK.CM_PER_IN : 1;
        const w = Math.ceil(num('psSzW') * f * dpi), h = Math.ceil(num('psSzH') * f * dpi);
        if (!w || !h) { $('psOutPx').textContent = $('psOutMp').textContent = '-'; return; }
        $('psOutPx').textContent = WTK.fmtNum(w) + ' x ' + WTK.fmtNum(h);
        $('psOutMp').textContent = (w * h / 1e6).toFixed(1) + ' MP';
    }

    ['psPxW', 'psPxH', 'psDpiA'].forEach((id) => $(id).addEventListener('input', a));
    ['psSzW', 'psSzH', 'psDpiB'].forEach((id) => $(id).addEventListener('input', b));
    $('psUnit').addEventListener('change', () => {
        const f = $('psUnit').value === 'cm' ? WTK.CM_PER_IN : 1 / WTK.CM_PER_IN;
        $('psSzW').value = (num('psSzW') * f).toFixed(1);
        $('psSzH').value = (num('psSzH') * f).toFixed(1);
        b();
    });
    $('tkFile').addEventListener('change', async () => {
        const f = $('tkFile').files[0];
        $('tkFile').value = '';
        if (!f) return;
        try {
            const im = await WTK.readImage(f);
            if (im.isSvg) { WTK.say($('tkMsg'), 'SVG is a vector file: it can be printed at any size without losing quality.', 'ok'); return; }
            $('psPxW').value = im.width;
            $('psPxH').value = im.height;
            WTK.say($('tkMsg'), 'Read ' + im.width + ' x ' + im.height + ' px from "' + f.name + '".', 'ok');
            WTK.track('tool_use', { tool: 'print_size' });
            a();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    });
    a(); b();
})();

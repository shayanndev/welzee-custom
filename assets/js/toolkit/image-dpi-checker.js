/* Image DPI checker: pixels / print width in inches = DPI. */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    let cur = null; // { width, height, file, isSvg, hasAlpha }

    function hasTransparency(img, w, h) {
        const s = Math.min(1, 300 / Math.max(w, h));
        const c = WTK.toCanvas(img, w * s, h * s);
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (let i = 3; i < d.length; i += 16) if (d[i] < 250) return true;
        return false;
    }

    function fmtLen(inches) {
        const cm = inches * WTK.CM_PER_IN;
        return cm.toFixed(cm < 10 ? 1 : 0) + ' cm (' + inches.toFixed(1) + '")';
    }

    function render() {
        if (!cur) return;
        $('dpResult').classList.remove('hidden');
        const facts = [];
        facts.push('File: ' + (cur.file.type || 'image') + ', ' + WTK.fmtBytes(cur.file.size));
        facts.push(cur.hasAlpha ? 'Transparent background: yes (good for printing on any colour)' : 'Transparent background: no. A white box may print around the logo. Try our white background remover.');
        if (cur.isSvg) {
            ['dpDpi', 'dpMax300', 'dpMax150'].forEach((id) => { $(id).textContent = 'Any'; });
            $('dpPx').textContent = 'Vector';
            WTK.say($('dpVerdict'), 'This is an SVG vector file. It stays sharp at any size: the best format for printing and embroidery digitizing.', 'ok');
            $('dpFacts').innerHTML = facts.map((f) => '<li>' + f + '</li>').join('');
            return;
        }
        const wIn = (parseFloat($('dpW').value) || 0) / ($('dpUnit').value === 'cm' ? WTK.CM_PER_IN : 1);
        const dpi = wIn > 0 ? cur.width / wIn : 0;
        $('dpDpi').textContent = dpi ? Math.round(dpi) : '-';
        $('dpPx').textContent = cur.width + ' x ' + cur.height;
        $('dpMax300').textContent = fmtLen(cur.width / 300);
        $('dpMax150').textContent = fmtLen(cur.width / 150);
        const hIn = wIn * cur.height / cur.width;
        facts.push('At this width the print is ' + (wIn * WTK.CM_PER_IN).toFixed(1) + ' x ' + (hIn * WTK.CM_PER_IN).toFixed(1) + ' cm.');
        let text, kind;
        if (!dpi) { text = 'Enter the print width.'; kind = 'info'; }
        else if (dpi >= 300) { text = 'Excellent (' + Math.round(dpi) + ' DPI). Sharp at this size for any print method.'; kind = 'ok'; }
        else if (dpi >= 200) { text = 'Good (' + Math.round(dpi) + ' DPI). Prints well on clothing; fine details may be slightly soft.'; kind = 'ok'; }
        else if (dpi >= 150) { text = 'Fair (' + Math.round(dpi) + ' DPI). Usable for clothing prints seen from a distance, but edges can look soft. A larger file is better.'; kind = 'info'; }
        else { text = 'Too low (' + Math.round(dpi) + ' DPI). It will look blurry or pixelated at this size. Use a bigger image, a vector file (SVG, AI, PDF), or print it smaller.'; kind = 'error'; }
        WTK.say($('dpVerdict'), text, kind);
        $('dpFacts').innerHTML = facts.map((f) => '<li>' + f + '</li>').join('');
    }

    async function onFiles(files) {
        try {
            const im = await WTK.readImage(files[0]);
            cur = { width: im.width, height: im.height, file: im.file, isSvg: im.isSvg, hasAlpha: im.isSvg || hasTransparency(im.img, im.width, im.height) };
            $('dpPreview').src = im.url;
            $('dpPreviewWrap').classList.remove('hidden');
            WTK.say($('tkMsg'), '', 'info');
            WTK.track('tool_use', { tool: 'dpi_checker' });
            render();
        } catch (e) { WTK.say($('tkMsg'), e.message, 'error'); }
    }

    $('dpPreset').addEventListener('change', () => {
        if (!$('dpPreset').value) return;
        $('dpUnit').value = 'cm';
        $('dpW').value = $('dpPreset').value;
        render();
    });
    $('dpW').addEventListener('input', () => { $('dpPreset').value = ''; render(); });
    $('dpUnit').addEventListener('change', render);
    WTK.bindDrop($('tkDrop'), $('tkFile'), onFiles);
})();

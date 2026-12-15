/* assets/js/toolkit/common.js
 * Shared helpers for Welzee's free browser tools. Everything runs on the visitor's device:
 * no file is uploaded anywhere. Exposes window.WTK.
 */
(function () {
    'use strict';

    const MAX_PIXELS = 40e6;            // refuse giant images that would freeze a phone

    /** Reads an image File (PNG, JPG, WebP, GIF, SVG) -> { img, width, height, file, isSvg }. */
    function readImage(file) {
        return new Promise((resolve, reject) => {
            if (!file || !/^image\//.test(file.type) && !/\.(svg|png|jpe?g|webp|gif)$/i.test(file.name || '')) {
                reject(new Error('Please choose an image file (PNG, JPG, WebP, GIF or SVG).'));
                return;
            }
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                const isSvg = /svg/i.test(file.type) || /\.svg$/i.test(file.name || '');
                let w = img.naturalWidth, h = img.naturalHeight;
                if (isSvg && (!w || !h)) { w = 1000; h = 1000; }
                if (w * h > MAX_PIXELS) {
                    URL.revokeObjectURL(url);
                    reject(new Error('This image is very large (' + w + ' x ' + h + ' px). Please use one under 40 megapixels.'));
                    return;
                }
                resolve({ img, width: w, height: h, file, isSvg, url });
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be opened as an image.')); };
            img.src = url;
        });
    }

    /** Draws an image to a new canvas (optionally scaled) and returns it. */
    function toCanvas(img, width, height, background) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(width));
        c.height = Math.max(1, Math.round(height));
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c;
    }

    /** Canvas -> Blob (Promise). type: 'image/png' | 'image/jpeg' | 'image/webp'. */
    function canvasToBlob(canvas, type, quality) {
        return new Promise((resolve, reject) => {
            canvas.toBlob((b) => b ? resolve(b) : reject(new Error('This browser could not create the image.')), type || 'image/png', quality);
        });
    }

    /** Starts a download of a Blob with the given file name. */
    function downloadBlob(blob, name) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
    }

    function baseName(file) {
        return ((file && file.name) || 'image').replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '-').slice(0, 60) || 'image';
    }

    function fmtBytes(n) {
        if (n < 1024) return n + ' B';
        if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
        return (n / 1024 / 1024).toFixed(2) + ' MB';
    }

    function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }

    /**
     * Wires a drop zone + hidden file input. onFiles(FileList-as-array) is called on pick or drop.
     */
    function bindDrop(zone, input, onFiles) {
        if (!zone || !input) return;
        input.addEventListener('change', () => { if (input.files && input.files.length) onFiles([...input.files]); input.value = ''; });
        ['dragenter', 'dragover'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.add('tk-drop-active'); }));
        ['dragleave', 'drop'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.remove('tk-drop-active'); }));
        zone.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files; if (f && f.length) onFiles([...f]); });
        // Paste an image from the clipboard anywhere on the page
        window.addEventListener('paste', (e) => {
            const items = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type));
            if (items.length) onFiles(items);
        });
    }

    /** Shows a message in an element (kind: 'info' | 'error' | 'ok'). */
    function say(el, text, kind) {
        if (!el) return;
        el.textContent = text;
        el.className = 'tk-msg tk-msg-' + (kind || 'info');
        el.hidden = !text;
    }

    /** Analytics event (only if GA is on and allowed). */
    function track(name, params) {
        try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* ignore */ }
    }

    const CM_PER_IN = 2.54;

    window.WTK = { readImage, toCanvas, canvasToBlob, downloadBlob, baseName, fmtBytes, fmtNum, bindDrop, say, track, CM_PER_IN };
})();

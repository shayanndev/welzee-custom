<?php // UI: Image converter (script: assets/js/toolkit/image-converter.js) ?>
<div class="grid md:grid-cols-3 gap-3 mb-4">
    <label><span class="tk-label">Convert to</span>
        <select id="cvFormat" class="tk-select">
            <option value="image/png">PNG (keeps transparency)</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP</option>
        </select>
    </label>
    <label><span class="tk-label">Background for JPG</span>
        <span class="flex gap-2 items-center"><input id="cvBg" type="color" value="#ffffff" class="h-10 w-14 rounded border border-gray-300" aria-label="Background colour for JPG"><span class="text-[11px] text-gray-500">JPG cannot be transparent; see-through areas get this colour.</span></span>
    </label>
    <label><span class="tk-label">SVG output width (px)</span>
        <input id="cvSvgW" type="number" min="64" max="8000" value="2000" class="tk-input">
    </label>
</div>
<?php $dropMultiple = true; $dropHint = 'PNG, JPG, WebP, GIF or SVG. Up to 20 images at once.'; include __DIR__ . '/_drop.php'; ?>
<div id="cvList" class="mt-4 space-y-2" aria-live="polite"></div>
<div id="cvTotal" class="hidden mt-4 text-right"><button type="button" id="cvAll" class="tk-btn"><i class="fa-solid fa-download"></i> Download all</button></div>

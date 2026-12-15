<?php // UI: Image compressor (script: assets/js/toolkit/image-compressor.js) ?>
<div class="grid md:grid-cols-3 gap-3 mb-4">
    <label><span class="tk-label">Save as</span>
        <select id="icFormat" class="tk-select">
            <option value="image/webp">WebP (smallest, for websites)</option>
            <option value="image/jpeg" selected>JPG (works everywhere)</option>
            <option value="same">Same format as the original</option>
        </select>
    </label>
    <label><span class="tk-label">Quality: <b id="icQVal">75</b>%</span>
        <input id="icQ" type="range" min="30" max="95" value="75" class="tk-range">
    </label>
    <label><span class="tk-label">Maximum width</span>
        <select id="icMax" class="tk-select">
            <option value="0">Keep original size</option>
            <option value="2560">2560 px</option>
            <option value="1920">1920 px (full HD)</option>
            <option value="1280">1280 px</option>
            <option value="800">800 px</option>
        </select>
    </label>
</div>
<?php $dropMultiple = true; $dropHint = 'JPG, PNG or WebP. Up to 20 images at once.'; $dropAccept = 'image/png,image/jpeg,image/webp'; include __DIR__ . '/_drop.php'; ?>

<div id="icList" class="mt-4 space-y-2" aria-live="polite"></div>
<div id="icTotal" class="hidden mt-4 flex flex-wrap items-center justify-between gap-3">
    <p class="text-sm text-gray-700" id="icSummary"></p>
    <button type="button" id="icAll" class="tk-btn"><i class="fa-solid fa-download"></i> Download all</button>
</div>

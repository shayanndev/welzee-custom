<?php // UI: Image DPI checker (script: assets/js/toolkit/image-dpi-checker.js) ?>
<div class="grid lg:grid-cols-2 gap-6">
    <div>
        <h2 class="text-base font-bold text-secondary mb-2">1. Your image or logo</h2>
        <?php include __DIR__ . '/_drop.php'; ?>
        <div id="dpPreviewWrap" class="hidden mt-3 tk-checker rounded-xl p-3"><img id="dpPreview" class="tk-preview" alt="Your image"></div>
    </div>
    <div>
        <h2 class="text-base font-bold text-secondary mb-2">2. How big will it be printed?</h2>
        <label class="block"><span class="tk-label">Quick choice</span>
            <select id="dpPreset" class="tk-select">
                <option value="">Choose a common size...</option>
                <option value="9">Left chest logo (9 cm wide)</option>
                <option value="10.5">Cap front (10.5 cm wide)</option>
                <option value="25">Hoodie chest (25 cm wide)</option>
                <option value="28">T-shirt full front (28 cm wide)</option>
                <option value="30">Full back print (30 cm wide)</option>
                <option value="21">A4 width (21 cm)</option>
                <option value="29.7">A3 width (29.7 cm)</option>
            </select>
        </label>
        <div class="grid grid-cols-2 gap-2 mt-3">
            <label><span class="tk-label">Print width</span><input id="dpW" type="number" min="0.1" step="0.1" value="28" class="tk-input" inputmode="decimal"></label>
            <label><span class="tk-label">Unit</span><select id="dpUnit" class="tk-select"><option value="cm">cm</option><option value="in">inch</option></select></label>
        </div>

        <div id="dpResult" class="mt-5 hidden" aria-live="polite">
            <div class="grid grid-cols-2 gap-3">
                <div class="tk-stat"><b id="dpDpi">-</b><span>DPI at this size</span></div>
                <div class="tk-stat"><b id="dpPx">-</b><span>Image size (pixels)</span></div>
                <div class="tk-stat"><b id="dpMax300">-</b><span>Largest print at 300 DPI</span></div>
                <div class="tk-stat"><b id="dpMax150">-</b><span>Largest print at 150 DPI</span></div>
            </div>
            <p id="dpVerdict" class="tk-msg" hidden></p>
            <ul id="dpFacts" class="mt-3 text-sm text-gray-700 space-y-1"></ul>
        </div>
    </div>
</div>

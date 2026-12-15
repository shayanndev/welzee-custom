<?php // UI: Embroidery stitch count calculator (script: assets/js/toolkit/embroidery-stitch-count-calculator.js) ?>
<div class="grid lg:grid-cols-2 gap-6">
    <div>
        <h2 class="text-base font-bold text-secondary mb-2">1. Your logo (optional)</h2>
        <?php $dropHint = 'Upload your logo to measure its shape and colours automatically. PNG with a transparent background works best.'; include __DIR__ . '/_drop.php'; ?>
        <div id="scPreviewWrap" class="hidden mt-3 tk-checker rounded-xl p-3">
            <img id="scPreview" class="tk-preview" alt="Your logo">
        </div>
    </div>
    <div>
        <h2 class="text-base font-bold text-secondary mb-2">2. Size and style</h2>
        <div class="grid grid-cols-3 gap-2">
            <label><span class="tk-label">Width</span><input id="scW" type="number" min="0.5" step="0.1" value="9" class="tk-input" inputmode="decimal"></label>
            <label><span class="tk-label">Height</span><input id="scH" type="number" min="0.5" step="0.1" value="6" class="tk-input" inputmode="decimal"></label>
            <label><span class="tk-label">Unit</span>
                <select id="scUnit" class="tk-select"><option value="cm">cm</option><option value="in">inch</option></select>
            </label>
        </div>
        <label class="flex items-center gap-2 mt-2 text-sm text-gray-700"><input id="scLock" type="checkbox" checked class="accent-green-700"> Keep the logo's proportions</label>

        <label class="block mt-4"><span class="tk-label">Area covered by stitches: <b id="scCovVal">60%</b></span>
            <input id="scCov" type="range" min="5" max="100" value="60" class="tk-range">
            <span class="text-[11px] text-gray-500">Filled automatically when you upload a logo. Outline-only logos are often 20&ndash;40%, solid badges 70&ndash;100%.</span>
        </label>

        <div class="grid grid-cols-2 gap-2 mt-4">
            <label><span class="tk-label">Stitch style</span>
                <select id="scStyle" class="tk-select">
                    <option value="2000">Dense fill (solid areas)</option>
                    <option value="1700" selected>Standard (fill + satin)</option>
                    <option value="1300">Light (mostly satin text / outlines)</option>
                </select>
            </label>
            <label><span class="tk-label">Thread colours</span><input id="scColors" type="number" min="1" max="15" value="3" class="tk-input"></label>
            <label><span class="tk-label">Pieces</span><input id="scQty" type="number" min="1" max="100000" value="50" class="tk-input"></label>
            <label><span class="tk-label">Smallest text height (mm, optional)</span><input id="scText" type="number" min="0" step="0.5" placeholder="e.g. 6" class="tk-input"></label>
        </div>
    </div>
</div>

<div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
    <div class="tk-stat"><b id="scStitches">-</b><span>Estimated stitches</span></div>
    <div class="tk-stat"><b id="scClass">-</b><span>Design size class</span></div>
    <div class="tk-stat"><b id="scTime">-</b><span>Machine time per piece</span></div>
    <div class="tk-stat"><b id="scTotal">-</b><span id="scTotalLbl">Time for all pieces (1 head)</span></div>
</div>
<p id="scNote" class="tk-msg" hidden></p>
<p class="text-[11px] text-gray-500 mt-3">Estimate only. The exact stitch count is known after digitizing, because stitch direction, underlay and density are chosen by hand for each logo.</p>

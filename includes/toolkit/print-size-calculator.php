<?php // UI: Print size calculator (script: assets/js/toolkit/print-size-calculator.js) ?>
<div class="grid md:grid-cols-2 gap-6">
    <div class="rounded-xl border border-gray-200 p-4">
        <h2 class="text-base font-bold text-secondary mb-1">Pixels &rarr; print size</h2>
        <p class="text-xs text-gray-500 mb-3">How big can my image be printed?</p>
        <div class="grid grid-cols-2 gap-2">
            <label><span class="tk-label">Width (px)</span><input id="psPxW" type="number" min="1" value="3000" class="tk-input" inputmode="numeric"></label>
            <label><span class="tk-label">Height (px)</span><input id="psPxH" type="number" min="1" value="3600" class="tk-input" inputmode="numeric"></label>
        </div>
        <label class="block mt-2"><span class="tk-label">Resolution (DPI)</span>
            <select id="psDpiA" class="tk-select">
                <option value="300" selected>300 DPI (best print quality)</option>
                <option value="240">240 DPI</option>
                <option value="200">200 DPI (good for clothing)</option>
                <option value="150">150 DPI (minimum for clothing)</option>
                <option value="72">72 DPI (screen)</option>
            </select>
        </label>
        <label class="tk-btn-light tk-btn w-full mt-3 cursor-pointer relative">
            <i class="fa-solid fa-image"></i> Or read the size from an image
            <input id="tkFile" type="file" accept="image/*" class="absolute inset-0 opacity-0 cursor-pointer" aria-label="Choose an image to read its size">
        </label>
        <p id="tkMsg" class="tk-msg" hidden></p>
        <div class="grid grid-cols-2 gap-3 mt-4" aria-live="polite">
            <div class="tk-stat"><b id="psOutCm">-</b><span>Print size (cm)</span></div>
            <div class="tk-stat"><b id="psOutIn">-</b><span>Print size (inches)</span></div>
        </div>
    </div>

    <div class="rounded-xl border border-gray-200 p-4">
        <h2 class="text-base font-bold text-secondary mb-1">Print size &rarr; pixels needed</h2>
        <p class="text-xs text-gray-500 mb-3">How many pixels does my artwork need?</p>
        <div class="grid grid-cols-3 gap-2">
            <label><span class="tk-label">Width</span><input id="psSzW" type="number" min="0.1" step="0.1" value="28" class="tk-input" inputmode="decimal"></label>
            <label><span class="tk-label">Height</span><input id="psSzH" type="number" min="0.1" step="0.1" value="35" class="tk-input" inputmode="decimal"></label>
            <label><span class="tk-label">Unit</span><select id="psUnit" class="tk-select"><option value="cm">cm</option><option value="in">inch</option></select></label>
        </div>
        <label class="block mt-2"><span class="tk-label">Resolution (DPI)</span>
            <select id="psDpiB" class="tk-select">
                <option value="300" selected>300 DPI (best print quality)</option>
                <option value="240">240 DPI</option>
                <option value="200">200 DPI (good for clothing)</option>
                <option value="150">150 DPI (minimum for clothing)</option>
            </select>
        </label>
        <div class="grid grid-cols-2 gap-3 mt-4" aria-live="polite">
            <div class="tk-stat"><b id="psOutPx">-</b><span>Pixels needed (W x H)</span></div>
            <div class="tk-stat"><b id="psOutMp">-</b><span>Megapixels</span></div>
        </div>
    </div>
</div>

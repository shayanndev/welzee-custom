<?php // UI: Image resizer (script: assets/js/toolkit/image-resizer.js)
$dropHint = 'PNG, JPG, WebP or GIF. Your image stays on your device.';
include __DIR__ . '/_drop.php'; ?>
<div id="rsWork" class="hidden mt-5 grid lg:grid-cols-3 gap-5">
    <div class="lg:col-span-2">
        <div class="tk-checker rounded-xl p-3 flex items-center justify-center min-h-[220px]">
            <img id="rsPreview" alt="Your image" class="tk-preview">
        </div>
        <p id="rsInfo" class="text-sm text-gray-600 mt-2"></p>
    </div>
    <div>
        <label class="block"><span class="tk-label">Resize by</span>
            <select id="rsMode" class="tk-select">
                <option value="px">Pixels (width and height)</option>
                <option value="pct">Percentage</option>
            </select>
        </label>
        <div id="rsPxBox" class="grid grid-cols-2 gap-3 mt-4">
            <label class="block"><span class="tk-label">Width (px)</span><input id="rsW" type="number" min="1" max="10000" class="tk-input"></label>
            <label class="block"><span class="tk-label">Height (px)</span><input id="rsH" type="number" min="1" max="10000" class="tk-input"></label>
            <label class="col-span-2 flex items-center gap-2 text-sm text-gray-700"><input id="rsLock" type="checkbox" checked class="accent-green-700"> Keep the shape (lock ratio)</label>
        </div>
        <label id="rsPctBox" class="hidden block mt-4"><span class="tk-label">Size: <b id="rsPctVal">50</b>%</span>
            <input id="rsPct" type="range" min="5" max="300" value="50" class="tk-range">
        </label>
        <div class="flex flex-wrap gap-2 mt-3" aria-label="Quick sizes">
            <button type="button" class="rs-quick tk-btn tk-btn-light !py-1.5 text-xs" data-w="1080" data-h="1080">1080 x 1080 square</button>
            <button type="button" class="rs-quick tk-btn tk-btn-light !py-1.5 text-xs" data-w="1080" data-h="1350">1080 x 1350 portrait</button>
            <button type="button" class="rs-quick tk-btn tk-btn-light !py-1.5 text-xs" data-w="1920" data-h="">1920 wide</button>
            <button type="button" class="rs-quick tk-btn tk-btn-light !py-1.5 text-xs" data-w="800" data-h="">800 wide</button>
        </div>
        <label class="block mt-4"><span class="tk-label">Save as</span>
            <select id="rsFormat" class="tk-select">
                <option value="same">Same format as the original</option>
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
            </select>
        </label>
        <p id="rsNote" class="text-xs text-gray-500 mt-3"></p>
        <button type="button" id="rsDownload" class="tk-btn w-full mt-4"><i class="fa-solid fa-download"></i> Resize and download</button>
    </div>
</div>

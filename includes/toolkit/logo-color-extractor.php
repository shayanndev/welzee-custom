<?php // UI: Logo colour extractor (script: assets/js/toolkit/logo-color-extractor.js) ?>
<div class="grid lg:grid-cols-5 gap-6">
    <div class="lg:col-span-2">
        <?php include __DIR__ . '/_drop.php'; ?>
        <div id="ceWrap" class="hidden mt-3 tk-checker rounded-xl p-3"><img id="cePreview" class="tk-preview" alt="Your logo"></div>
        <label class="flex items-center gap-2 mt-3 text-sm text-gray-700"><input id="ceIgnore" type="checkbox" checked class="accent-green-700"> Ignore the background colour</label>
    </div>
    <div class="lg:col-span-3">
        <div id="ceEmpty" class="h-full min-h-[160px] flex items-center justify-center text-sm text-gray-500 border border-dashed border-gray-300 rounded-xl p-6 text-center">The colours of your logo will appear here.</div>
        <div id="ceOut" class="hidden" aria-live="polite">
            <div class="grid grid-cols-2 gap-3 mb-4">
                <div class="tk-stat"><b id="ceCount">-</b><span>Main colours (&ge; 3% of the logo)</span></div>
                <div class="tk-stat"><b id="ceThreads">-</b><span>Likely thread / ink colours</span></div>
            </div>
            <div id="ceList" class="space-y-2"></div>
            <div class="flex flex-wrap gap-2 mt-4">
                <button type="button" id="ceCopyAll" class="tk-btn tk-btn-light"><i class="fa-regular fa-copy"></i> Copy all hex codes</button>
                <button type="button" id="ceDownload" class="tk-btn"><i class="fa-solid fa-download"></i> Download palette (PNG)</button>
            </div>
            <p id="ceCopied" class="tk-msg tk-msg-ok" hidden></p>
        </div>
    </div>
</div>

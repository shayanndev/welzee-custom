<?php // UI: Logo to one colour (script: assets/js/toolkit/logo-to-one-color.js) ?>
<?php include __DIR__ . '/_drop.php'; ?>
<div id="ocWork" class="hidden mt-5 grid lg:grid-cols-3 gap-5">
    <div class="lg:col-span-2">
        <div id="ocStage" class="tk-checker rounded-xl p-3 flex items-center justify-center min-h-[240px]">
            <canvas id="ocCanvas" class="tk-preview" aria-label="Preview of your one-colour logo"></canvas>
        </div>
    </div>
    <div>
        <label class="block"><span class="tk-label">Logo colour</span>
            <span class="flex gap-2 flex-wrap items-center">
                <input id="ocInk" type="color" value="#000000" class="h-10 w-14 rounded border border-gray-300" aria-label="Logo colour">
                <button type="button" class="oc-ink w-7 h-7 rounded-full border border-gray-300" style="background:#000000" data-c="#000000" aria-label="Black"></button>
                <button type="button" class="oc-ink w-7 h-7 rounded-full border border-gray-300" style="background:#ffffff" data-c="#ffffff" aria-label="White"></button>
                <button type="button" class="oc-ink w-7 h-7 rounded-full border border-gray-300" style="background:#b8860b" data-c="#b8860b" aria-label="Gold"></button>
                <button type="button" class="oc-ink w-7 h-7 rounded-full border border-gray-300" style="background:#c0c0c0" data-c="#c0c0c0" aria-label="Silver"></button>
                <button type="button" class="oc-ink w-7 h-7 rounded-full border border-gray-300" style="background:#991b1b" data-c="#991b1b" aria-label="Red"></button>
            </span>
        </label>
        <label class="block mt-4"><span class="tk-label">Keep parts that are</span>
            <select id="ocMode" class="tk-select">
                <option value="dark">Darker than the threshold (logo on light background)</option>
                <option value="light">Lighter than the threshold (logo on dark background)</option>
                <option value="alpha">Not transparent (PNG logo with see-through background)</option>
            </select>
        </label>
        <label class="block mt-4"><span class="tk-label">Threshold: <b id="ocThVal">50</b>%</span>
            <input id="ocTh" type="range" min="5" max="95" value="50" class="tk-range">
        </label>
        <label class="flex items-center gap-2 mt-3 text-sm text-gray-700"><input id="ocSmooth" type="checkbox" checked class="accent-green-700"> Smooth edges</label>
        <label class="block mt-4"><span class="tk-label">Background</span>
            <select id="ocBg" class="tk-select">
                <option value="">Transparent</option>
                <option value="#ffffff">White</option>
                <option value="#000000">Black</option>
            </select>
        </label>
        <button type="button" id="ocDownload" class="tk-btn w-full mt-5"><i class="fa-solid fa-download"></i> Download PNG</button>
    </div>
</div>

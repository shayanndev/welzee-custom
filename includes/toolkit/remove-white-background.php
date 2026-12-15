<?php // UI: Remove white background (script: assets/js/toolkit/remove-white-background.js) ?>
<?php $dropHint = 'Best for logos and artwork on a plain white or single-colour background. JPG, PNG or WebP.'; include __DIR__ . '/_drop.php'; ?>

<div id="rbWork" class="hidden mt-5 grid lg:grid-cols-3 gap-5">
    <div class="lg:col-span-2">
        <div id="rbStage" class="tk-checker rounded-xl p-3 flex items-center justify-center min-h-[240px]">
            <canvas id="rbCanvas" class="tk-preview cursor-crosshair" aria-label="Preview of your logo without background"></canvas>
        </div>
        <div class="flex flex-wrap gap-2 mt-2 text-xs">
            <span class="text-gray-500 self-center">Preview on:</span>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="checker">Checkerboard</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#111827">Black</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#1e3a8a">Navy</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#991b1b">Red</button>
        </div>
    </div>
    <div>
        <label class="block"><span class="tk-label">Background colour to remove</span>
            <span class="flex gap-2 items-center">
                <input id="rbColor" type="color" value="#ffffff" class="h-10 w-14 rounded border border-gray-300" aria-label="Background colour">
                <span class="text-xs text-gray-500">Detected automatically. Or click the background in the preview.</span>
            </span>
        </label>
        <label class="block mt-4"><span class="tk-label">Remove</span>
            <select id="rbMode" class="tk-select">
                <option value="edge">Only background touching the edges</option>
                <option value="all">This colour everywhere (also inside letters like O, A)</option>
            </select>
        </label>
        <label class="block mt-4"><span class="tk-label">Tolerance: <b id="rbTolVal">40</b></span>
            <input id="rbTol" type="range" min="0" max="160" value="40" class="tk-range">
            <span class="text-[11px] text-gray-500">Raise it if a light halo stays around the logo; lower it if parts of the logo disappear.</span>
        </label>
        <label class="block mt-4"><span class="tk-label">Edge smoothing: <b id="rbSoftVal">30</b></span>
            <input id="rbSoft" type="range" min="0" max="80" value="30" class="tk-range">
        </label>
        <button type="button" id="rbDownload" class="tk-btn w-full mt-5"><i class="fa-solid fa-download"></i> Download transparent PNG</button>
        <p id="rbInfo" class="text-[11px] text-gray-500 mt-2"></p>
    </div>
</div>

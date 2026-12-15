<?php // UI: Background remover (script: assets/js/toolkit/background-remover.js, AI: bg-ai-worker.js) ?>
<?php $dropHint = 'Photos, products, people or logos. JPG, PNG or WebP. You can also paste with Ctrl+V.'; include __DIR__ . '/_drop.php'; ?>

<div id="rbWork" class="hidden mt-5 grid lg:grid-cols-3 gap-5" data-model="<?php echo $__base; ?>assets/models/ai/u2netp.onnx" data-worker-v="<?php echo (int) @filemtime(__DIR__ . '/../../assets/js/toolkit/bg-ai-worker.js'); ?>">
    <div class="lg:col-span-2">
        <div id="rbStage" class="tk-checker rounded-xl p-3 flex items-center justify-center min-h-[240px] relative">
            <canvas id="rbCanvas" class="tk-preview" aria-label="Preview of your image without background"></canvas>
            <div id="rbBusy" class="hidden absolute inset-0 rounded-xl bg-white/80 flex flex-col items-center justify-center gap-3 text-sm font-semibold text-secondary" aria-live="polite">
                <i class="fa-solid fa-spinner fa-spin text-2xl text-primary" aria-hidden="true"></i>
                <span id="rbBusyText">Working...</span>
                <span class="w-48 h-1.5 rounded bg-gray-200 overflow-hidden"><span id="rbBar" class="block h-full bg-primary" style="width:0%"></span></span>
            </div>
        </div>
        <div class="flex flex-wrap gap-2 mt-2 text-xs">
            <span class="text-gray-500 self-center">Preview on:</span>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="checker">Checkerboard</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#ffffff">White</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#111827">Black</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#1e3a8a">Navy</button>
            <button type="button" class="rb-bg tk-btn-light tk-btn !py-1 !px-2.5" data-bg="#991b1b">Red</button>
        </div>
    </div>
    <div>
        <span class="tk-label">Mode</span>
        <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-gray-100" role="group" aria-label="Removal mode">
            <button type="button" class="rb-mode rounded-lg py-2 text-sm font-bold" data-mode="ai" aria-pressed="true"><i class="fa-solid fa-wand-magic-sparkles mr-1" aria-hidden="true"></i> Automatic</button>
            <button type="button" class="rb-mode rounded-lg py-2 text-sm font-bold" data-mode="color" aria-pressed="false"><i class="fa-solid fa-fill-drip mr-1" aria-hidden="true"></i> Logo / colour</button>
        </div>
        <p id="rbModeHelp" class="text-[11px] text-gray-500 mt-1.5"></p>
        <p id="rbHint" class="hidden tk-msg tk-msg-info !mt-2 text-xs"></p>

        <div id="rbAiBox">
            <label class="block mt-4"><span class="tk-label">Edge sharpness: <b id="rbSharpVal">3</b></span>
                <input id="rbSharp" type="range" min="1" max="10" value="3" class="tk-range">
            </label>
            <label class="block mt-4"><span class="tk-label">Cut: <b id="rbCutVal">normal</b></span>
                <input id="rbCut" type="range" min="-30" max="30" value="0" class="tk-range" aria-describedby="rbCutHelp">
                <span id="rbCutHelp" class="text-[11px] text-gray-500">Left keeps more around the subject, right cuts closer.</span>
            </label>
        </div>

        <div id="rbColorBox" class="hidden">
            <label class="block mt-4"><span class="tk-label">Background colour to remove</span>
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
        </div>

        <button type="button" id="rbDownload" class="tk-btn w-full mt-5"><i class="fa-solid fa-download"></i> Download transparent PNG</button>
        <p id="rbInfo" class="text-[11px] text-gray-500 mt-2"></p>
    </div>
</div>

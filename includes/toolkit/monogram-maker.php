<?php // UI: Monogram maker (script: assets/js/toolkit/monogram-maker.js) ?>
<div class="grid lg:grid-cols-3 gap-5">
    <div class="lg:col-span-2">
        <div id="mgStage" class="rounded-xl p-3 flex items-center justify-center min-h-[260px]" style="background:#1f2937">
            <canvas id="mgCanvas" width="900" height="900" class="tk-preview" style="max-height:460px" aria-label="Preview of your monogram"></canvas>
        </div>
        <p id="mgMsg" class="tk-msg tk-msg-info mt-3" hidden></p>
    </div>
    <div>
        <label class="block"><span class="tk-label">Initials in order: first, middle, last (or a name)</span>
            <input id="mgText" type="text" maxlength="14" value="AZW" class="tk-input" autocomplete="off">
        </label>
        <label class="block mt-4"><span class="tk-label">Layout</span>
            <select id="mgLayout" class="tk-select">
                <option value="classic">Classic: middle letter bigger (first, LAST, middle)</option>
                <option value="row">Letters in a row, same size</option>
                <option value="word">Name or word</option>
            </select>
        </label>
        <label class="block mt-4"><span class="tk-label">Font</span>
            <select id="mgFont" class="tk-select">
                <option value="Cinzel">Cinzel (classic serif)</option>
                <option value="Playfair Display">Playfair Display (elegant)</option>
                <option value="Great Vibes">Great Vibes (script)</option>
                <option value="Montserrat">Montserrat (modern)</option>
            </select>
        </label>
        <label class="block mt-4"><span class="tk-label">Frame</span>
            <select id="mgFrame" class="tk-select">
                <option value="none">No frame</option>
                <option value="circle">Circle</option>
                <option value="double">Double circle</option>
                <option value="square">Rounded square</option>
                <option value="diamond">Diamond</option>
                <option value="lines">Lines above and below</option>
            </select>
        </label>
        <div class="grid grid-cols-2 gap-3 mt-4">
            <label class="block"><span class="tk-label">Thread colour</span>
                <input id="mgInk" type="color" value="#d4af37" class="h-10 w-full rounded border border-gray-300" aria-label="Thread colour">
            </label>
            <label class="block"><span class="tk-label">Fabric colour</span>
                <input id="mgFabric" type="color" value="#1f2937" class="h-10 w-full rounded border border-gray-300" aria-label="Fabric colour">
            </label>
        </div>
        <label class="block mt-4"><span class="tk-label">Embroidery height (cm)</span>
            <input id="mgHeight" type="number" min="1" max="30" step="0.5" value="4" class="tk-input">
        </label>
        <label class="flex items-center gap-2 mt-3 text-sm text-gray-700"><input id="mgTransparent" type="checkbox" checked class="accent-green-700"> Transparent background in the download</label>
        <button type="button" id="mgDownload" class="tk-btn w-full mt-5"><i class="fa-solid fa-download"></i> Download PNG</button>
        <a href="<?php echo $__base; ?>polo-shirt-mockup-generator" class="tk-btn tk-btn-light w-full mt-2"><i class="fa-solid fa-cube"></i> Try it on a 3D polo</a>
    </div>
</div>

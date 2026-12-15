<?php // UI: Monogram maker (script: assets/js/toolkit/monogram-maker.js) ?>
<div class="grid lg:grid-cols-5 gap-5">
    <div class="lg:col-span-3">
        <div id="mgStage" class="rounded-xl p-3 flex items-center justify-center min-h-[260px]" style="background:#1f2937">
            <canvas id="mgCanvas" width="900" height="900" class="tk-preview" style="max-height:440px" aria-label="Preview of your monogram"></canvas>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            <div class="tk-stat"><b id="mgStSize">-</b><span>Embroidery size</span></div>
            <div class="tk-stat"><b id="mgStLetter">-</b><span>Smallest letter</span></div>
            <div class="tk-stat"><b id="mgStStitch">-</b><span>Estimated stitches</span></div>
            <div class="tk-stat"><b id="mgStThread">-</b><span>Thread colours</span></div>
        </div>
        <p id="mgMsg" class="tk-msg tk-msg-info" hidden></p>

        <div class="mt-4 p-4 rounded-xl border border-gray-200 bg-gray-50">
            <p class="text-sm font-bold text-secondary mb-2"><i class="fa-solid fa-cube text-primary mr-1" aria-hidden="true"></i> See it on a 3D garment</p>
            <div class="flex flex-wrap gap-2 items-center">
                <select id="mgProduct" class="tk-select !w-auto" aria-label="Garment">
                    <option value="polo">Polo shirt</option>
                    <option value="tshirt">T-shirt</option>
                    <option value="hoodie">Hoodie</option>
                    <option value="cap">Cap</option>
                    <option value="bag">Tote bag</option>
                </select>
                <button type="button" id="mgTry" class="tk-btn"><i class="fa-solid fa-shirt" aria-hidden="true"></i> Put it on 3D</button>
            </div>
            <p class="text-[11px] text-gray-500 mt-2">Opens the free 3D studio with your monogram on the garment, in your fabric colour. You can move and resize it there, download a mockup or request a quote.</p>
        </div>
    </div>

    <div class="lg:col-span-2">
        <label class="block"><span class="tk-label">Initials in order: first, middle, last (or a name)</span>
            <input id="mgText" type="text" maxlength="14" value="AZW" class="tk-input" autocomplete="off">
        </label>
        <div class="grid grid-cols-2 gap-3 mt-3">
            <label class="block"><span class="tk-label">Layout</span>
                <select id="mgLayout" class="tk-select">
                    <option value="classic">Classic (middle big)</option>
                    <option value="row">Letters in a row</option>
                    <option value="word">Name or word</option>
                </select>
            </label>
            <label class="block"><span class="tk-label">Font</span>
                <select id="mgFont" class="tk-select">
                    <option value="Cinzel">Cinzel</option>
                    <option value="Playfair Display">Playfair</option>
                    <option value="Cormorant Garamond">Cormorant</option>
                    <option value="Great Vibes">Great Vibes (script)</option>
                    <option value="Pinyon Script">Pinyon (script)</option>
                    <option value="Montserrat">Montserrat</option>
                    <option value="Bebas Neue">Bebas (college)</option>
                </select>
            </label>
        </div>
        <label class="block mt-3"><span class="tk-label">Frame</span>
            <select id="mgFrame" class="tk-select">
                <option value="none">No frame</option>
                <option value="circle">Circle</option>
                <option value="double">Double circle</option>
                <option value="laurel">Laurel wreath</option>
                <option value="shield">Shield</option>
                <option value="square">Rounded square</option>
                <option value="diamond">Diamond</option>
                <option value="lines">Lines above and below</option>
            </select>
        </label>
        <label class="block mt-3"><span class="tk-label">Second line (optional)</span>
            <input id="mgSub" type="text" maxlength="24" placeholder="e.g. EST. 2024 or a family name" class="tk-input" autocomplete="off">
        </label>

        <span class="tk-label mt-3">Thread colour</span>
        <div class="flex flex-wrap gap-1.5" role="group" aria-label="Thread colour presets">
            <?php foreach (['#d4af37' => 'Gold', '#c0c0c0' => 'Silver', '#ffffff' => 'White', '#111111' => 'Black', '#1e3a8a' => 'Navy', '#b91c1c' => 'Red', '#7f1d1d' => 'Maroon', '#166534' => 'Green'] as $hx => $nm): ?>
            <button type="button" class="mg-thread w-7 h-7 rounded-full border border-gray-300" style="background:<?php echo $hx; ?>" data-c="<?php echo $hx; ?>" aria-label="<?php echo $nm; ?>" title="<?php echo $nm; ?>"></button>
            <?php endforeach; ?>
        </div>
        <div class="grid grid-cols-3 gap-2 mt-2">
            <label class="block"><span class="text-[11px] text-gray-600">Letters</span>
                <input id="mgInk" type="color" value="#d4af37" class="h-9 w-full rounded border border-gray-300" aria-label="Letter thread colour">
            </label>
            <label class="block"><span class="text-[11px] text-gray-600">Frame</span>
                <input id="mgInk2" type="color" value="#d4af37" class="h-9 w-full rounded border border-gray-300" aria-label="Frame thread colour">
            </label>
            <label class="block"><span class="text-[11px] text-gray-600">Fabric</span>
                <input id="mgFabric" type="color" value="#1f2937" class="h-9 w-full rounded border border-gray-300" aria-label="Fabric colour">
            </label>
        </div>

        <div class="grid grid-cols-2 gap-3 mt-3">
            <label class="block"><span class="tk-label">Where</span>
                <select id="mgPlace" class="tk-select">
                    <option value="2.5">Shirt cuff</option>
                    <option value="5" selected>Polo chest</option>
                    <option value="6">Shirt / hoodie chest</option>
                    <option value="5.5">Cap front</option>
                    <option value="8">Towel / robe</option>
                    <option value="10">Tote bag</option>
                    <option value="">Custom</option>
                </select>
            </label>
            <label class="block"><span class="tk-label">Height (cm)</span>
                <input id="mgHeight" type="number" min="1" max="30" step="0.5" value="5" class="tk-input">
            </label>
        </div>
        <label class="flex items-center gap-2 mt-3 text-sm text-gray-700"><input id="mgTransparent" type="checkbox" checked class="accent-green-700"> Transparent background in the download</label>
        <button type="button" id="mgDownload" class="tk-btn w-full mt-4"><i class="fa-solid fa-download"></i> Download PNG</button>
    </div>
</div>

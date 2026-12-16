<?php
// includes/studio3d.php
// The 3D studio (design | model | product and order). Used by custom_order_3d.php (the main
// customizer) and by the tool pages (mockup generators). Settings come from $studio:
//   h1, badge, mode ('order' | 'mockup'), posterFile, defaults (['product' => ..., 'color' => ...]).
// The page must set $csrfToken and include header.php first (with 3d.css and the import map).
$studio = array_merge([
    'h1'         => 'Design Your Custom Apparel in 3D',
    'badge'      => '3D Studio (Beta)',
    'mode'       => 'order',
    'posterFile' => 'tshirt.png',
    'defaults'   => [],
], $studio ?? []);
?>
<div class="customizer-3d-container studio-page max-w-full mx-auto w-full px-3 sm:px-5 lg:px-6 py-4 lg:py-3">

    <!-- Slim title bar: keeps the studio on the first screen -->
    <div class="customizer-3d-header studio-titlebar">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 class="text-2xl lg:text-xl font-extrabold tracking-tight text-gray-900"><?php echo e($studio['h1']); ?></h1>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-brand-50 border border-brand-200 rounded-full text-[11px] font-semibold text-brand-700">
                <i class="fa-solid fa-cube"></i> <?php echo e($studio['badge']); ?>

            </span>
        </div>
        <p class="text-sm text-gray-500">
            Prefer the simple designer?
            <a href="<?php echo $base_url; ?>custom_order" class="js-classic-link font-semibold text-brand-700 underline hover:text-brand-800">Classic view</a>
        </p>
    </div>

    <!-- Fallback Notice for unsupported browsers (Hidden by default) -->
    <div id="webglFallbackAlert" class="hidden mb-6 max-w-4xl mx-auto">
        <div class="webgl-fallback-card">
            <i class="fa-solid fa-triangle-exclamation text-3xl text-amber-500 mb-3"></i>
            <h2 class="text-xl font-bold text-gray-900 mb-2">3D Hardware Acceleration Unavailable</h2>
            <p class="text-sm text-gray-600 mb-4 max-w-lg mx-auto">Your current browser or device does not have WebGL enabled or has data-saving active. You can use our classic 2D apparel designer with full functionality.</p>
            <a href="<?php echo $base_url; ?>custom_order" class="js-classic-link inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition">
                <i class="fa-solid fa-wand-magic-sparkles"></i> Switch to Standard 2D Customizer
            </a>
        </div>
    </div>

    <!-- Studio: left = your design, centre = 3D model, right = product and order.
         On phones and tablets the columns stack: model first, then design, then order. -->
    <div class="studio">

        <!-- LEFT: text, logos and every design on the garment (built by order-state.js) -->
        <aside class="studio-col studio-left design-panel" id="designPanel" aria-label="Your design">
            <div class="design-panel-head">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-layer-group text-brand-600"></i>
                    <span class="text-sm font-bold text-gray-800">Your design</span>
                    <span id="artworkProductBadge" class="text-[11px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">TSHIRT</span>
                </div>
                <div class="flex gap-1.5">
                    <button type="button" id="undoBtn" class="dp-btn dp-icon" onclick="canvasManager.undo()" title="Undo (Ctrl+Z)" aria-label="Undo" disabled><i class="fa-solid fa-rotate-left"></i></button>
                    <button type="button" id="redoBtn" class="dp-btn dp-icon" onclick="canvasManager.redo()" title="Redo (Ctrl+Y)" aria-label="Redo" disabled><i class="fa-solid fa-rotate-right"></i></button>
                </div>
            </div>

            <p id="restoreNote" class="dp-restore hidden"><i class="fa-solid fa-clock-rotate-left"></i> We kept your last design from this browser. <button type="button" class="dp-link" onclick="canvasManager.startOver()">Start over</button></p>

            <!-- Add text -->
            <div class="dp-section">
                <label for="textInput" class="dp-section-title"><i class="fa-solid fa-font"></i> Add text</label>
                <div class="flex gap-2">
                    <input type="text" id="textInput" class="dp-input flex-grow min-w-0" placeholder="e.g. Your Company Name" maxlength="80">
                    <button type="button" onclick="canvasManager.addText()" class="dp-add-btn">Add</button>
                </div>
            </div>

            <!-- Add logo -->
            <div class="dp-section">
                <span class="dp-section-title"><i class="fa-solid fa-image"></i> Add logo</span>
                <div class="dp-dropzone relative" id="dropzone">
                    <input type="file" id="uploadImage" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        accept="image/png, image/jpeg, image/jpg, image/svg+xml" aria-label="Upload a logo">
                    <i class="fa-solid fa-cloud-arrow-up text-xl text-brand-500"></i>
                    <span><span class="font-semibold text-gray-700">Click or drop a logo</span><br><span class="text-[11px] text-gray-500">PNG, JPG, SVG up to 5MB · up to 6 logos</span></span>
                </div>
            </div>

            <p class="dp-help">New designs appear in the middle of the view. Place them <strong>anywhere</strong>: front, back, sleeves, hood or sides. <span class="dp-help-mouse">Drag a design on the garment to move it.</span><span class="dp-help-touch">Tap a design to select it, then drag it or tap a new spot on the garment.</span></p>

            <p id="layerEmpty" class="dp-empty"><i class="fa-regular fa-hand-pointer"></i> No text or logo yet.</p>
            <ul id="layerList" class="layer-list" aria-label="Text and logos on this product"></ul>

            <!-- Controls for the selected layer -->
            <div id="layerEditor" class="layer-editor hidden">
                <div class="flex items-center justify-between gap-2 mb-3">
                    <div>
                        <span id="layerEditorTitle" class="text-xs font-bold uppercase tracking-wider text-gray-500">Selected</span>
                        <span id="layerEditorSpot" class="dp-spot"></span>
                    </div>
                    <button type="button" class="dp-link" onclick="canvasManager.deselect()">Done</button>
                </div>
                <div id="layerTextRow" class="hidden grid grid-cols-3 gap-3 mb-3">
                    <label class="col-span-3 block">
                        <span class="dp-label">Text (press Enter for a new line, up to 4 lines)</span>
                        <textarea id="layerTextInput" rows="2" maxlength="120" class="dp-input dp-textarea" oninput="canvasManager.updateLayerText(this.value)"></textarea>
                    </label>
                    <label class="block col-span-2">
                        <span class="dp-label">Font</span>
                        <select id="fontFamily" class="dp-input" onchange="canvasManager.updateTextOptions()">
                            <option value="Inter">Inter</option>
                            <option value="Arial">Arial</option>
                            <option value="Times New Roman">Times</option>
                            <option value="Courier New">Courier</option>
                            <option value="Georgia">Georgia</option>
                            <option value="Impact">Impact</option>
                        </select>
                    </label>
                    <label class="block">
                        <span class="dp-label">Colour</span>
                        <input type="color" id="textColor" class="dp-color" oninput="canvasManager.updateTextOptions()">
                    </label>
                </div>
                <label class="block mb-3">
                    <span class="dp-label">Spot name (for our team; change it if it is not right)</span>
                    <select id="layerSpot" class="dp-input" onchange="canvasManager.setLayerSpot(this.value)"></select>
                </label>
                <div class="mb-3">
                    <div class="dp-label flex items-center justify-between gap-2">
                        <label for="layerSizeInput">Size (width)</label>
                        <span class="flex items-center gap-1 text-gray-700">
                            <input type="number" id="layerSizeInput" min="1.5" max="100" step="0.5" inputmode="decimal" class="dp-input dp-size-input" aria-describedby="layerSizeHint"
                                   oninput="canvasManager.setLayerSize(this.value)" onchange="canvasManager.commitLayerSize(this.value)">
                            <span>cm</span><span id="layerSizeVal" class="whitespace-nowrap"></span>
                        </span>
                    </div>
                    <input type="range" id="layerSize" min="1.5" max="40" step="0.5" class="dp-range" aria-label="Size (width) slider" oninput="canvasManager.setLayerSize(this.value)">
                    <p id="layerSizeHint" class="text-[11px] text-gray-500 mt-1"></p>
                </div>
                <label class="block mb-3">
                    <span class="dp-label flex justify-between"><span>Rotation</span><span id="layerRotateVal" class="text-gray-700"></span></span>
                    <input type="range" id="layerRotate" min="-180" max="180" step="1" class="dp-range" oninput="canvasManager.setLayerRotation(this.value)">
                </label>
                <div class="flex flex-wrap gap-2">
                    <button type="button" class="dp-btn" onclick="canvasManager.duplicateSelected()"><i class="fa-regular fa-clone"></i> Duplicate</button>
                    <button type="button" class="dp-btn dp-btn-danger" onclick="canvasManager.deleteSelected()"><i class="fa-solid fa-trash-can"></i> Remove</button>
                </div>
            </div>

            <!-- Decoration method -->
            <div class="dp-section mt-4">
                <span class="dp-section-title"><i class="fa-solid fa-wand-magic-sparkles"></i> Decoration method</span>
                <div class="grid grid-cols-2 gap-2">
                    <label class="cursor-pointer relative">
                        <input type="radio" name="designMethod" value="embroidery" class="peer sr-only" checked onchange="canvasManager.setDesignMethod(this.value)">
                        <div class="dp-method peer-checked:border-brand-500 peer-checked:bg-brand-50">
                            <span class="font-bold text-sm text-gray-700">Embroidery</span>
                            <span class="text-[10px] text-gray-500">Raised thread & sheen</span>
                        </div>
                    </label>
                    <label class="cursor-pointer relative">
                        <input type="radio" name="designMethod" value="print" class="peer sr-only" onchange="canvasManager.setDesignMethod(this.value)">
                        <div class="dp-method peer-checked:border-brand-500 peer-checked:bg-brand-50">
                            <span class="font-bold text-sm text-gray-700">Print</span>
                            <span class="text-[10px] text-gray-500">Smooth matte finish</span>
                        </div>
                    </label>
                </div>
            </div>

            <div class="flex flex-wrap justify-between items-center gap-2 mt-4 pt-3 border-t border-gray-100">
                <button type="button" id="layerClearBtn" onclick="canvasManager.clearCanvas()" class="dp-btn" disabled>
                    <i class="fa-solid fa-trash-can text-gray-400"></i> Clear all
                </button>
                <button type="button" onclick="canvasManager.downloadDesign()" class="dp-btn dp-btn-brand">
                    <i class="fa-solid fa-camera"></i> Save snapshot
                </button>
            </div>
            <p class="dp-note"><i class="fa-regular fa-envelope"></i> Every design is checked by our team. We email you a proof with placement and final price before production.</p>
        </aside>

        <!-- CENTRE: the 3D model -->
        <div class="studio-center">
            <div class="viewport-3d-wrapper relative overflow-hidden" id="viewport3d">
                <!-- Static Instant Poster for Initial LCP -->
                <div id="posterContainer" class="absolute inset-0 flex items-center justify-center transition-opacity duration-500 z-10 pointer-events-none">
                    <div class="relative w-full h-full flex items-center justify-center p-4">
                        <img id="viewportPoster"
                             src="<?php echo $base_url; ?>assets/images/products/<?php echo e($studio['posterFile']); ?>"
                             alt="Custom Apparel Preview"
                             width="480" height="480"
                             class="max-h-[85%] max-w-[85%] object-contain"
                             fetchpriority="high" />
                        <div id="posterColorOverlay" class="absolute inset-0 mix-blend-multiply opacity-20 pointer-events-none transition-colors duration-200"></div>
                    </div>
                </div>

                <!-- Manual 3D start: Save-Data visitors, or visitors who chose the classic view before -->
                <div id="lowSpecOverlay" class="hidden absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/50 backdrop-blur-xs transition-opacity duration-300">
                    <button type="button" id="btnExplore3D" class="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm rounded-full shadow-lg flex items-center space-x-2 transition transform active:scale-95 cursor-pointer">
                        <i class="fa-solid fa-cube text-base"></i>
                        <span id="btnExplore3DLabel">Explore in 3D</span>
                    </button>
                    <span id="overlayNote" class="text-xs text-gray-600 mt-2 font-medium">Interactive 360° Studio</span>
                    <a id="overlayClassicLink" href="<?php echo $base_url; ?>custom_order" class="js-classic-link hidden mt-3 text-sm font-semibold text-brand-700 underline hover:text-brand-800">Open the classic view</a>
                </div>

                <!-- Slow / failed 3D: non-blocking way out to the classic customizer -->
                <div id="slow3dBanner" role="status" class="hidden absolute left-3 right-3 bottom-3 z-30 flex items-center justify-between gap-3 bg-white/95 border border-amber-200 shadow-md rounded-xl px-4 py-2.5 text-sm">
                    <span class="text-gray-700"><i class="fa-solid fa-hourglass-half text-amber-500 mr-1"></i> Taking long?
                        <a href="<?php echo $base_url; ?>custom_order" class="js-classic-link font-semibold text-brand-700 underline hover:text-brand-800">Switch to the classic view</a>
                    </span>
                    <button type="button" id="slow3dDismiss" class="text-gray-400 hover:text-gray-600 px-1" aria-label="Dismiss">&times;</button>
                </div>

                <!-- Loading overlay -->
                <div id="viewport-loader" class="hidden absolute inset-0 bg-white/85 z-20 flex flex-col items-center justify-center rounded-2xl transition duration-300">
                    <i class="fa-solid fa-circle-notch fa-spin text-4xl text-brand-500 mb-3"></i>
                    <span class="text-sm font-semibold text-gray-700">Loading 3D Studio...</span>
                    <span class="text-xs text-gray-400 mt-1">Preparing interactive fabric view</span>
                </div>

                <!-- Interaction Hint -->
                <div class="viewport-hint hidden sm:flex opacity-0 transition-opacity duration-300" id="viewportHint">
                    <i class="fa-solid fa-arrows-rotate"></i>
                    <span>Drag to rotate • Drag a design to move it • Scroll to zoom</span>
                </div>

                <!-- Quick views (left = the wearer's left) -->
                <div class="view-chips" role="group" aria-label="Turn the garment">
                    <button type="button" onclick="canvasManager.showView('front')">Front</button>
                    <button type="button" onclick="canvasManager.showView('back')">Back</button>
                    <button type="button" onclick="canvasManager.showView('left')">Left</button>
                    <button type="button" onclick="canvasManager.showView('right')">Right</button>
                </div>

                <!-- Phones: floating bar with the chosen product and colour; tap to change -->
                <div class="vp-rail" id="vpRail" aria-label="Product and colour">
                    <button type="button" class="vp-rail-btn" data-pop="product" aria-expanded="false" aria-controls="vpPop" title="Change product">
                        <i id="railProductIcon" class="fa-solid fa-shirt"></i>
                        <span id="railProductLabel">Shirt</span>
                    </button>
                    <button type="button" class="vp-rail-btn" data-pop="color" aria-expanded="false" aria-controls="vpPop" title="Change colour">
                        <span id="railColorSwatch" class="vp-rail-swatch" style="background:#ffffff"></span>
                        <span>Colour</span>
                    </button>
                </div>
                <div class="vp-pop hidden" id="vpPop" role="dialog" aria-labelledby="vpPopTitle">
                    <div class="vp-pop-head">
                        <span id="vpPopTitle">Choose product</span>
                        <button type="button" id="vpPopClose" aria-label="Close">&times;</button>
                    </div>
                    <div id="vpPopBody"></div>
                </div>

                <!-- Viewport Overlay Quick Action -->
                <div class="vp-actions absolute top-3 right-3 z-10 flex gap-2">
                    <button type="button" onclick="window.apparelViewer && window.apparelViewer.resetCamera()" title="Reset Camera View"
                        class="w-9 h-9 bg-white/90 backdrop-blur-md rounded-full border border-gray-200 shadow-sm flex items-center justify-center text-gray-600 hover:text-brand-600 hover:bg-white transition">
                        <i class="fa-solid fa-crosshairs text-xs"></i>
                    </button>
                    <button type="button" onclick="window.apparelViewer && window.apparelViewer.toggleAutoRotate()" title="Toggle Auto-Rotation"
                        class="w-9 h-9 bg-white/90 backdrop-blur-md rounded-full border border-gray-200 shadow-sm flex items-center justify-center text-gray-600 hover:text-brand-600 hover:bg-white transition">
                        <i class="fa-solid fa-play text-xs"></i>
                    </button>
                </div>
            </div>
        </div>

        <!-- RIGHT: product, colour, sizes and order -->
        <aside class="studio-col studio-right" aria-label="Product and order">
            <div class="studio-right-body">

                <!-- Step 1: Product Selection -->
                <div class="studio-step" id="stepProduct">
                    <h2 class="studio-step-title">1. Choose product</h2>
                    <div class="grid grid-cols-4 gap-2" id="productOptions">
                        <button type="button" onclick="canvasManager.setProduct('tshirt', 'assets/images/products/tshirt.png')"
                            class="product-btn border-2 border-brand-500 bg-brand-50 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-tshirt">
                            <i class="fa-solid fa-shirt text-lg text-brand-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-800 btn-text">Shirt</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('polo', 'assets/images/products/polo.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-polo">
                            <i class="fa-solid fa-user-tie text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Polo</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('hoodie', 'assets/images/products/hoodie.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-hoodie">
                            <i class="fa-solid fa-user-ninja text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Hoodie</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('varsity', 'assets/images/products/varsity_jacket.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-varsity">
                            <i class="fa-solid fa-vest text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Varsity</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('cap', 'assets/images/products/cap.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-cap">
                            <i class="fa-brands fa-redhat text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Cap</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('visor', 'assets/images/products/visor.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-visor">
                            <i class="fa-solid fa-masks-theater text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Visor</span>
                        </button>
                        <button type="button" onclick="canvasManager.setProduct('bag', 'assets/images/products/bag.png')"
                            class="product-btn border-2 border-transparent hover:border-gray-200 bg-gray-50 hover:bg-gray-100 rounded-lg p-2 flex flex-col items-center gap-1.5 transition"
                            id="btn-prod-bag">
                            <i class="fa-solid fa-shopping-bag text-lg text-gray-600 btn-icon"></i>
                            <span class="text-[11px] font-semibold text-gray-600 btn-text">Bag</span>
                        </button>
                    </div>
                </div>

                <!-- Step 2: Base Color -->
                <div class="studio-step" id="stepColor">
                    <h2 class="studio-step-title flex justify-between items-center">
                        2. Garment colour
                        <span class="text-xs font-normal text-gray-500 normal-case tracking-normal" id="currentColorLabel">White</span>
                    </h2>
                    <div class="flex flex-wrap gap-2.5" id="colorOptions">
                        <button type="button" onclick="canvasManager.setProductColor('#ffffff', 'White')" title="White"
                            class="w-8 h-8 rounded-full shadow-sm border border-gray-300 bg-white ring-2 ring-offset-2 ring-brand-500 transition color-btn"></button>
                        <button type="button" onclick="canvasManager.setProductColor('#000000', 'Black')" title="Black"
                            class="w-8 h-8 rounded-full shadow-sm border-2 border-white bg-black hover:scale-110 transition color-btn"></button>
                        <button type="button" onclick="canvasManager.setProductColor('#1e3a8a', 'Navy Blue')" title="Navy Blue"
                            class="w-8 h-8 rounded-full shadow-sm border-2 border-white bg-blue-900 hover:scale-110 transition color-btn"></button>
                        <button type="button" onclick="canvasManager.setProductColor('#991b1b', 'Crimson Red')" title="Crimson Red"
                            class="w-8 h-8 rounded-full shadow-sm border-2 border-white bg-red-800 hover:scale-110 transition color-btn"></button>
                        <button type="button" onclick="canvasManager.setProductColor('#14532d', 'Forest Green')" title="Forest Green"
                            class="w-8 h-8 rounded-full shadow-sm border-2 border-white bg-green-900 hover:scale-110 transition color-btn"></button>
                        <button type="button" onclick="canvasManager.setProductColor('#4b5563', 'Charcoal')" title="Charcoal"
                            class="w-8 h-8 rounded-full shadow-sm border-2 border-white bg-gray-600 hover:scale-110 transition color-btn"></button>

                        <!-- Custom Color picker -->
                        <div class="relative w-8 h-8 rounded-full shadow-sm border border-gray-300 overflow-hidden transition color-btn flex items-center justify-center bg-gradient-to-br from-red-500 via-green-500 to-blue-500 cursor-pointer"
                            title="Custom Color">
                            <input type="color" id="customColorPicker" aria-label="Choose a custom garment colour"
                                class="absolute inset-0 w-[200%] h-[200%] top-[-50%] left-[-50%] cursor-pointer opacity-0"
                                onchange="canvasManager.setCustomColor(this.value)">
                            <i class="fa-solid fa-plus text-white text-xs pointer-events-none drop-shadow-md"></i>
                        </div>
                    </div>
                </div>

<?php if ($studio['mode'] === 'mockup') include __DIR__ . '/studio3d_mockup_panel.php'; ?>
                <!-- Step 3: Quantities -->
                <div class="studio-step">
                    <h2 class="studio-step-title"><?php echo $studio['mode'] === 'mockup' ? '4. Want it made? Sizes &amp; quantities' : '3. Sizes & quantities'; ?></h2>
                    <div class="space-y-2" id="quantityContainer">
                        <!-- Populated dynamically by order-state.js -->
                    </div>
                    <p class="text-[11px] text-gray-500 mt-3 leading-relaxed">* Indicative estimate for initial planning. Final custom quotation is confirmed based on stitch density, artwork specifications, garment blanks, and destination shipping.</p>
                </div>
            </div>

            <!-- Always visible: totals and the order button -->
            <div class="studio-order">
                <div class="flex justify-between items-center text-sm font-semibold text-gray-600">
                    <span>Total quantity</span>
                    <span id="totalQuantityDisplay" class="text-gray-900">0</span>
                </div>
                <div class="flex justify-between items-center text-lg font-bold text-gray-900">
                    <span>Estimate</span>
                    <span id="totalPriceDisplay" class="text-primary">$0.00</span>
                </div>
                <div class="flex justify-between items-start gap-3">
                    <span id="sideSurchargeNote" class="hidden text-xs font-semibold text-brand-700"></span>
                    <span class="text-[11px] text-gray-500 ml-auto text-right">Final quote confirmed by Welzee.</span>
                </div>
                <button type="button" onclick="apiManager.submitEnquiry()" id="submitBtn"
                    class="w-full mt-2 bg-brand-600 text-white py-3 rounded-xl text-base font-bold hover:bg-brand-700 transition shadow-lg shadow-brand-500/30 flex justify-center items-center gap-2">
                    <i class="fa-solid fa-paper-plane"></i>
                    Request Pricing & Order
                </button>
            </div>
        </aside>

    </div>

</div>

<!-- Success Modal -->
<div id="successModal" class="fixed inset-0 bg-gray-900/50 hidden flex items-center justify-center z-50 backdrop-blur-sm">
    <div class="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl transform scale-95 transition-all duration-300 opacity-0 relative"
        id="successModalInner">
        <button type="button" onclick="document.getElementById('successModal').classList.add('hidden')" aria-label="Close" class="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition">
            <i class="fa-solid fa-xmark text-xl"></i>
        </button>
        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i class="fa-solid fa-check text-2xl text-green-600"></i>
        </div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Enquiry Sent!</h2>
        <p class="text-gray-500 mb-6">Thank you for your 3D customization request. We have received your order details and 3D preview. Our production team will contact you shortly.</p>
        <button type="button" onclick="location.reload()"
            class="w-full bg-gray-900 text-white font-medium py-2.5 rounded-lg hover:bg-gray-800 transition">Start New Design</button>
    </div>
</div>

<!-- Contact Form Modal (Triggered before final submit) -->
<div id="contactModal" class="fixed inset-0 bg-gray-900/50 hidden flex items-center justify-center z-50 backdrop-blur-sm">
    <div class="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
        <div class="flex justify-between items-center mb-6">
            <h2 class="text-xl font-bold text-gray-900">Your Contact Details</h2>
            <button type="button" onclick="apiManager.closeContactModal()" aria-label="Close" class="text-gray-400 hover:text-gray-600">
                <i class="fa-solid fa-xmark text-xl"></i>
            </button>
        </div>
        <p class="text-sm text-gray-500 mb-6">Please provide your details so we can send you the quotation for your custom design.</p>

        <form id="contactForm" onsubmit="event.preventDefault(); apiManager.processFinalSubmit();">
            <div class="space-y-4">
                <div>
                    <label for="contactName" class="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input type="text" id="contactName" required
                        class="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
                </div>
                <div>
                    <label for="contactEmail" class="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                    <input type="email" id="contactEmail" required
                        class="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
                </div>
                <div>
                    <label for="contactPhone" class="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input type="tel" id="contactPhone"
                        class="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 outline-none">
                </div>
                <div>
                    <label for="contactNotes" class="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
                    <textarea id="contactNotes" rows="3"
                        class="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-brand-500 outline-none placeholder-gray-400"
                        placeholder="Any specific instructions for your 3D customization?"></textarea>
                </div>
            </div>
            <div class="mt-6">
                <button type="submit" id="finalSubmitBtn"
                    class="w-full bg-brand-600 text-white font-bold py-3 rounded-xl hover:bg-brand-700 transition flex justify-center items-center gap-2">
                    <span>Confirm Request</span><i class="fa-solid fa-arrow-right"></i>
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Scripts -->
<script>window.CSRF_TOKEN = <?php echo json_encode($csrfToken); ?>;</script>
<?php if (!empty($studio['defaults'])): ?><script>window.STUDIO_DEFAULTS = <?php echo json_encode($studio['defaults'], JSON_UNESCAPED_SLASHES); ?>;</script><?php endif; ?>
<!-- Layer A: Immediate OrderState (no Three.js dependency) -->
<script src="assets/js/3d/order-state.js?v=2.4.1"></script>
<!-- 3D API client (logos + placement list) -> api/submit_order_3d.php -->
<script src="assets/js/3d/api-3d.js?v=1.3.0"></script>

<!-- Layer B: Lazy-loaded 3D engine (placement of text and logos runs inside it) -->
<script type="module">
function isWebGLAvailable() {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
        return false;
    }
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

let studioStarted = false;
let viewerInstance = null;
let studioPromise = null;

// Order state asks for the 3D studio when a customer adds text or a logo before 3D runs
window.ensure3D = function () {
    if (!studioPromise) {
        const overlay = document.getElementById('lowSpecOverlay');
        if (overlay) overlay.classList.add('hidden');
        studioPromise = start3DStudio();
    }
    return studioPromise;
};

window.start3DStudio = () => window.ensure3D();

// ---------- Classic-view preference (per browser; storage can be blocked) ----------
const VIEW_PREF_KEY = 'welzee_view_pref';
function getViewPref() { try { return window.localStorage.getItem(VIEW_PREF_KEY); } catch (e) { return null; } }
function setViewPref(v) {
    try { if (v) window.localStorage.setItem(VIEW_PREF_KEY, v); else window.localStorage.removeItem(VIEW_PREF_KEY); } catch (e) { /* ignore */ }
}
document.querySelectorAll('.js-classic-link').forEach((a) => a.addEventListener('click', () => setViewPref('classic')));

// ---------- Slow-load safeguard ----------
const SLOW_3D_MS = 6000;
const slowBanner = document.getElementById('slow3dBanner');
let firstFrameDrawn = false;
function showClassicBanner(reason) {
    if (!slowBanner || firstFrameDrawn && reason === 'slow') return;
    slowBanner.dataset.reason = reason;
    slowBanner.classList.remove('hidden');
}
const slowDismiss = document.getElementById('slow3dDismiss');
if (slowDismiss) slowDismiss.addEventListener('click', () => slowBanner && slowBanner.classList.add('hidden'));
// A model that fails to load falls back to a placeholder shape: offer the classic view
document.getElementById('viewport3d').addEventListener('welzee:3d-error', () => showClassicBanner('error'));

async function start3DStudio() {
    if (studioStarted) return;
    studioStarted = true;

    if (!isWebGLAvailable()) {
        const alertEl = document.getElementById('webglFallbackAlert');
        if (alertEl) alertEl.classList.remove('hidden');
        showClassicBanner('error');
        return;
    }

    // Show loading overlay
    const loader = document.getElementById('viewport-loader');
    if (loader) loader.classList.remove('hidden');

    const watchdog = setTimeout(() => showClassicBanner('slow'), SLOW_3D_MS);

    try {
        // Dynamic import of 3D viewer
        const { ApparelViewer } = await import('<?php echo $base_url; ?>assets/js/3d/viewer.js?v=2.4.1');

        const vpEl = document.getElementById('viewport3d');
        vpEl.addEventListener('welzee:3d-ready', () => {
            firstFrameDrawn = true;
            clearTimeout(watchdog);
            if (slowBanner && slowBanner.dataset.reason === 'slow') slowBanner.classList.add('hidden');

            // First 3D frame rendered: cross-fade poster
            const poster = document.getElementById('posterContainer');
            if (poster) {
                poster.classList.add('opacity-0');
                setTimeout(() => poster.classList.add('hidden'), 500);
            }
            if (loader) {
                loader.classList.add('opacity-0');
                setTimeout(() => loader.classList.add('hidden'), 300);
            }
            const hint = document.getElementById('viewportHint');
            if (hint) {
                hint.classList.remove('opacity-0');
            }

        }, { once: true });

        const viewer = new ApparelViewer('viewport3d', '<?php echo $base_url; ?>assets/js/3d/models.manifest.json?v=1.5.0');
        viewerInstance = viewer;
        window.apparelViewer = viewer;

        if (viewer.initPromise) {
            await viewer.initPromise;
        }

        if (window.canvasManager) {
            window.canvasManager.attachViewer(viewer);
        }

    } catch (err) {
        console.error('Failed to initialize 3D studio:', err);
        clearTimeout(watchdog);
        const alertEl = document.getElementById('webglFallbackAlert');
        if (alertEl) alertEl.classList.remove('hidden');
        if (loader) loader.classList.add('hidden');
        showClassicBanner('error');
    }
}

// ---------- When to start ----------
// Everyone: automatically after window load (poster stays the first paint / LCP).
// Exceptions: Save-Data (tap to start) and visitors who chose the classic view ("Try 3D").
const saveData = !!(navigator.connection && navigator.connection.saveData);
const prefersClassic = getViewPref() === 'classic';
const lowSpecOverlay = document.getElementById('lowSpecOverlay');
const btnExplore = document.getElementById('btnExplore3D');

if (saveData || prefersClassic) {
    if (prefersClassic) {
        const label = document.getElementById('btnExplore3DLabel');
        const note = document.getElementById('overlayNote');
        const classicLink = document.getElementById('overlayClassicLink');
        if (label) label.textContent = 'Try 3D';
        if (note) note.textContent = 'You chose the classic view last time.';
        if (classicLink) classicLink.classList.remove('hidden');
    }
    if (lowSpecOverlay) lowSpecOverlay.classList.remove('hidden');
    if (btnExplore) {
        btnExplore.addEventListener('click', () => {
            if (prefersClassic) setViewPref(null);      // "Try 3D" forgets the classic choice
            if (lowSpecOverlay) lowSpecOverlay.classList.add('hidden');
            window.ensure3D();
        });
    }
    if (saveData && !prefersClassic) {
        // Save-Data: a tap anywhere on the viewport also starts 3D
        const vp = document.getElementById('viewport3d');
        if (vp) {
            vp.addEventListener('click', (ev) => {
                if (studioStarted || (ev.target.closest && ev.target.closest('a'))) return;
                if (lowSpecOverlay) lowSpecOverlay.classList.add('hidden');
                window.ensure3D();
            }, { once: true });
        }
    }
} else {
    const onWindowLoad = () => {
        if ('requestIdleCallback' in window) {
            requestIdleCallback(() => window.ensure3D(), { timeout: 1500 });
        } else {
            setTimeout(() => window.ensure3D(), 100);
        }
    };

    if (document.readyState === 'complete') {
        onWindowLoad();
    } else {
        window.addEventListener('load', onWindowLoad);
    }
}
</script>

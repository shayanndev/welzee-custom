/**
 * assets/js/3d/order-state.js
 *
 * Layer A: OrderState & Bridge Manager for Welzee 3D Customizer.
 * Loads synchronously on DOMContentLoaded. Zero Three.js dependency.
 *
 * Implements the CanvasManager interface used by api-3d.js and the inline onclicks:
 * - Immediate sizes/quantities UI & calculation
 * - Currency integration (CurrencyChanged, CurrencyReady)
 * - Product & color selection state
 * - Free placement: text and logo "layers" anywhere on the 3D garment
 *   (assets/js/3d/placement.js does the 3D work; this file runs the panel UI)
 * - Call queueing to safely handle any early clicks before 3D loads
 */

/* ===================== PRICE ESTIMATE SETTINGS (owner can change) =====================
 * BASE_UNIT_PRICE_USD: indicative price per piece (same $15 benchmark as the 2D customizer).
 * EXTRA_AREA_SURCHARGE_PERCENT: every decorated AREA after the first (front, back, left
 *   sleeve, right sleeve, hood, side ...) adds this percentage of the base unit price, per
 *   piece. Example with 30: front + back + one sleeve = 15 + 2 x 4.50 = $24/pc.
 *   Final price is always confirmed by email.
 * ===================================================================================== */
const BASE_UNIT_PRICE_USD = 15;
const EXTRA_AREA_SURCHARGE_PERCENT = 30;
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

// The design is kept in this browser (localStorage) so a refresh does not lose it.
// Cleared after a successful order or with "Start over". Older than SAVE_DAYS = ignored.
const SAVE_KEY = 'welzee_3d_design_v1';
const SAVE_DAYS = 30;

// Parts that do NOT take the chosen colour (must match fixedMaterialColors in models.manifest.json).
const FIXED_PART_NOTES = {
    varsity: 'body colour · sleeves stay cream'
};

// The four views used for buttons and for the order image (left = wearer's left)
const ORDER_VIEWS = [
    { id: 'front', label: 'Front' },
    { id: 'back', label: 'Back' },
    { id: 'left', label: 'Left side' },
    { id: 'right', label: 'Right side' }
];

class OrderState {
    constructor() {
        this.currentProduct = 'tshirt';
        this.currentColorHex = '#ffffff';
        this.designMethod = 'embroidery';
        this.viewer = null;
        this.queue = [];
        this._layerTimer = null;
        this._pendingLogos = 0;
        this._saveTimer = null;

        this.colorNameMap = {
            '#ffffff': 'White',
            '#000000': 'Black',
            '#1e3a8a': 'Navy Blue',
            '#991b1b': 'Crimson Red',
            '#14532d': 'Forest Green',
            '#4b5563': 'Charcoal'
        };

        this.productImgMap = {
            tshirt: 'assets/images/products/tshirt.png',
            polo: 'assets/images/products/polo.png',
            hoodie: 'assets/images/products/hoodie.png',
            varsity: 'assets/images/products/varsity_jacket.png',
            cap: 'assets/images/products/cap.png',
            visor: 'assets/images/products/visor.png',
            bag: 'assets/images/products/bag.png'
        };

        this.initUrlParams();
        this.initSizes();
        this.bindCurrencyEvents();
        this.bindLogoUpload();
        this.importPendingLogo();
        this.initRail();
        this.renderLayers();
    }

    /* ------------- Phones: floating product / colour bar on the 3D view ------------- */

    /**
     * The bar shows the chosen product and colour. Tapping one opens a small card with the
     * options. The card borrows the real option buttons from the right column (moved in,
     * then moved back on close), so there is only one set of buttons to keep in sync.
     */
    initRail() {
        const rail = document.getElementById('vpRail');
        const pop = document.getElementById('vpPop');
        const body = document.getElementById('vpPopBody');
        const title = document.getElementById('vpPopTitle');
        if (!rail || !pop || !body) return;
        const parts = {
            product: { el: document.getElementById('productOptions'), home: document.getElementById('stepProduct'), title: 'Choose product' },
            color: { el: document.getElementById('colorOptions'), home: document.getElementById('stepColor'), title: 'Garment colour' }
        };
        let open = null;
        const close = () => {
            if (!open) return;
            const p = parts[open];
            if (p.el && p.home) p.home.appendChild(p.el);
            pop.classList.add('hidden');
            rail.querySelectorAll('[data-pop]').forEach(b => b.setAttribute('aria-expanded', 'false'));
            open = null;
        };
        const show = (key) => {
            const p = parts[key];
            if (!p || !p.el) return;
            close();
            body.appendChild(p.el);
            if (title) title.textContent = p.title;
            pop.classList.remove('hidden');
            const btn = rail.querySelector(`[data-pop="${key}"]`);
            if (btn) btn.setAttribute('aria-expanded', 'true');
            open = key;
        };
        rail.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-pop]');
            if (!btn) return;
            const key = btn.getAttribute('data-pop');
            if (open === key) close(); else show(key);
        });
        const closeBtn = document.getElementById('vpPopClose');
        if (closeBtn) closeBtn.addEventListener('click', close);
        // Picking an option closes the card (the bar then shows the new choice)
        body.addEventListener('click', (e) => {
            if (e.target.closest('.product-btn, button.color-btn')) setTimeout(close, 120);
        });
        body.addEventListener('change', (e) => {
            if (e.target && e.target.id === 'customColorPicker') setTimeout(close, 120);
        });
        // Tap outside or Escape closes it; so does growing to tablet / laptop size
        document.addEventListener('pointerdown', (e) => {
            if (open && !pop.contains(e.target) && !rail.contains(e.target)) close();
        });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
        const mq = window.matchMedia ? window.matchMedia('(min-width: 768px)') : null;
        if (mq) {
            const onMq = () => { if (mq.matches) close(); };
            if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
        }
        this.updateRail();
    }

    /** Shows the chosen product (icon + name) and colour on the floating bar. */
    updateRail() {
        const btn = document.getElementById('btn-prod-' + this.currentProduct);
        const icon = document.getElementById('railProductIcon');
        const label = document.getElementById('railProductLabel');
        if (btn && icon) {
            const src = btn.querySelector('.btn-icon');
            if (src) icon.className = Array.from(src.classList).filter(c => /^fa-/.test(c)).join(' ');
        }
        if (btn && label) {
            const t = btn.querySelector('.btn-text');
            if (t) label.textContent = t.textContent.trim();
        }
        const sw = document.getElementById('railColorSwatch');
        if (sw) sw.style.background = this.currentColorHex;
    }

    /** Free-placement engine (null until the 3D view is ready). */
    get placement() {
        return this.viewer?.placement || null;
    }

    /**
     * Parses and strictly validates URL params: ?product=...&color=...
     */
    initUrlParams() {
        try {
            const params = new URLSearchParams(window.location.search);
            // Tool pages set a starting product/colour; ?product= and ?color= in the URL still win
            const d = window.STUDIO_DEFAULTS || {};
            const p = params.get('product') || params.get('category') || d.product;
            const allowed = ['tshirt', 'polo', 'hoodie', 'varsity', 'cap', 'visor', 'bag'];
            if (p && allowed.includes(p.toLowerCase())) {
                this.currentProduct = p.toLowerCase();
            }

            const c = params.get('color') || d.color;
            if (c && /^#[0-9a-fA-F]{6}$/i.test(c)) {
                this.currentColorHex = c;
            }
        } catch (e) {
            // Ignore malformed search strings
        }
    }

    /**
     * Size selection UI & inputs (copied verbatim from customizer.js)
     */
    initSizes() {
        const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
        const container = document.getElementById('quantityContainer');
        if (!container) return;

        container.innerHTML = '';
        sizes.forEach(size => {
            container.innerHTML += `
                <div class="flex items-center justify-between border border-gray-200 rounded-lg p-3 bg-white hover:border-gray-300 transition shadow-sm">
                    <span class="font-bold text-gray-700 w-12 text-center bg-gray-100 py-1 rounded">${size}</span>
                    <div class="flex items-center gap-3">
                        <button type="button" onclick="canvasManager.updateQty('${size}', -1)" class="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition text-gray-600"><i class="fa-solid fa-minus text-xs"></i></button>
                        <input type="number" id="qty_${size}" value="0" min="0" max="999" class="w-12 text-center text-lg font-bold border-none p-0 outline-none qty-input" readonly>
                        <button type="button" onclick="canvasManager.updateQty('${size}', 1)" class="w-8 h-8 rounded-full bg-brand-100 hover:bg-brand-200 flex items-center justify-center transition text-brand-700"><i class="fa-solid fa-plus text-xs"></i></button>
                    </div>
                </div>
            `;
        });
    }

    updateQty(size, change) {
        const input = document.getElementById(`qty_${size}`);
        if (!input) return;
        let val = parseInt(input.value) + change;
        if (isNaN(val) || val < 0) val = 0;
        input.value = val;
        this.calculateTotal();
    }

    calculateTotal() {
        let qty = 0;
        document.querySelectorAll('.qty-input').forEach(input => {
            const v = parseInt(input.value);
            if (!isNaN(v)) qty += v;
        });

        const totalQtyEl = document.getElementById('totalQuantityDisplay');
        if (totalQtyEl) totalQtyEl.innerText = qty;

        // Each decorated area after the first adds EXTRA_AREA_SURCHARGE_PERCENT of the base unit price
        const extraAreas = Math.max(0, this.getDecoratedAreas().length - 1);
        const unitUsd = BASE_UNIT_PRICE_USD * (1 + (extraAreas * EXTRA_AREA_SURCHARGE_PERCENT) / 100);
        const usdTotal = qty * unitUsd;

        const displayEl = document.getElementById('totalPriceDisplay') || document.getElementById('totalPrice');
        if (displayEl) {
            displayEl.innerText = this.formatPrice(usdTotal);
        }

        const noteEl = document.getElementById('sideSurchargeNote');
        if (noteEl) {
            if (extraAreas > 0) {
                const what = extraAreas === 1 ? 'one extra decoration area' : `${extraAreas} extra decoration areas`;
                noteEl.innerText = `Includes ${what} (+${extraAreas * EXTRA_AREA_SURCHARGE_PERCENT}% est.)`;
                noteEl.classList.remove('hidden');
            } else {
                noteEl.classList.add('hidden');
            }
        }
        return qty;
    }

    formatPrice(usdAmount) {
        const store = window.Welzee || window.Eilotu;
        if (store && store.currency === 'PKR') {
            const pkr = Math.round(usdAmount * store.exchangeRate);
            return 'Rs. ' + pkr.toLocaleString();
        }
        return '$' + usdAmount.toFixed(2);
    }

    bindCurrencyEvents() {
        document.addEventListener('CurrencyChanged', () => this.calculateTotal());
        document.addEventListener('CurrencyReady', () => this.calculateTotal());
    }

    /**
     * Product Selection (called from product tabs, URL, or programmatically).
     * Every product keeps its own layers while the page is open.
     */
    setProduct(productId, imgUrl) {
        this.currentProduct = productId;

        // Update UI Button states matching customizer.js exactly
        document.querySelectorAll('.product-btn').forEach(btn => {
            btn.classList.remove('border-brand-500', 'bg-brand-50');
            btn.classList.add('border-transparent', 'bg-gray-50');
            btn.setAttribute('aria-pressed', 'false');
            const icon = btn.querySelector('.btn-icon');
            if (icon) icon.classList.replace('text-brand-600', 'text-gray-600');
            const text = btn.querySelector('.btn-text');
            if (text) text.classList.replace('text-gray-800', 'text-gray-600');
        });

        const activeBtn = document.getElementById('btn-prod-' + productId);
        if (activeBtn) {
            activeBtn.classList.remove('border-transparent', 'bg-gray-50');
            activeBtn.classList.add('border-brand-500', 'bg-brand-50');
            activeBtn.setAttribute('aria-pressed', 'true');
            const activeIcon = activeBtn.querySelector('.btn-icon');
            if (activeIcon) activeIcon.classList.replace('text-gray-600', 'text-brand-600');
            const activeText = activeBtn.querySelector('.btn-text');
            if (activeText) activeText.classList.replace('text-gray-600', 'text-gray-800');
        }

        const badge = document.getElementById('artworkProductBadge');
        if (badge) badge.innerText = productId.toUpperCase();

        // Update static poster immediately
        const poster = document.getElementById('viewportPoster');
        if (poster) {
            const path = imgUrl || this.productImgMap[productId] || `assets/images/products/${productId}.png`;
            poster.src = path;
        }

        this.updateFixedPartsNote();
        this.updateRail();
        this.calculateTotal();

        // Inform 3D viewer if loaded (the placement engine switches to this product's layers)
        const load = () => {
            if (!this.viewer) return;
            Promise.resolve(this.viewer.loadProduct(productId)).then(() => this.renderLayers());
        };
        if (this.viewer) load(); else this.queue.push(load);
        this.renderLayers();
    }

    getProduct() {
        return this.currentProduct;
    }

    /* ---------------------------- Layers (text / logos) ---------------------------- */

    /** Runs fn once the 3D view (and its placement engine) is ready; starts 3D if needed. */
    whenReady(fn) {
        if (this.placement) { fn(); return; }
        this.queue.push(fn);
        if (typeof window.ensure3D === 'function') window.ensure3D();
    }

    /** Adds text from the #textInput box as a new layer in the middle of the view. */
    addText() {
        const input = document.getElementById('textInput');
        const value = input ? input.value.trim() : '';
        if (!value) { if (input) input.focus(); return; }
        this.whenReady(() => {
            if (this.viewer && this.viewer.faceFrontIfSpinning) this.viewer.faceFrontIfSpinning();
            const res = this.placement.addLayer({ kind: 'text', text: value, font: 'Inter', color: this.defaultTextColor() });
            if (typeof res !== 'string' && input && input.value.trim() === value) input.value = '';
            this.afterAdd(res);
        });
    }

    /** Dark text on light garments, white text on dark garments. */
    defaultTextColor() {
        const h = this.currentColorHex.replace('#', '');
        const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) > 140 ? '#111827' : '#ffffff';
    }

    /** Logo upload input (#uploadImage) -> new logo layer. */
    bindLogoUpload() {
        const input = document.getElementById('uploadImage');
        if (!input) return;
        const dropzone = document.getElementById('dropzone');
        input.addEventListener('change', () => {
            const file = input.files && input.files[0];
            input.value = '';
            if (file) this.addLogoFile(file);
        });
        input.addEventListener('dragenter', () => dropzone && dropzone.classList.add('bg-brand-50', 'border-brand-300'));
        input.addEventListener('dragleave', () => dropzone && dropzone.classList.remove('bg-brand-50', 'border-brand-300'));
        input.addEventListener('drop', () => dropzone && dropzone.classList.remove('bg-brand-50', 'border-brand-300'));
    }

    /**
     * Free tools (e.g. the monogram maker) can hand over a PNG design: they save it in
     * localStorage 'welzee_import_logo' and open this page with ?import=1. Used once, then removed.
     */
    importPendingLogo() {
        try {
            if (!/[?&]import=1(&|$)/.test(window.location.search)) return;
            const raw = localStorage.getItem('welzee_import_logo');
            localStorage.removeItem('welzee_import_logo');
            if (!raw) return;
            const item = JSON.parse(raw);
            if (!item || typeof item.data !== 'string' || !/^data:image\/png;base64,/.test(item.data)) return;
            if (Date.now() - (item.t || 0) > 30 * 60 * 1000) return;   // stale hand-over: ignore
            const name = String(item.name || 'design.png').replace(/[^\w.\-]+/g, '-').slice(0, 60);
            fetch(item.data).then((r) => r.blob())
                .then((blob) => {
                    const file = new File([blob], name, { type: 'image/png' });
                    // The 3D view first shows its starting garment, then switches to the requested one:
                    // wait for the right garment so the design lands on it (give up waiting after ~20 s).
                    const add = (tries) => {
                        const pm = this.placement;
                        if ((pm && pm.productId === this.currentProduct) || tries <= 0) { this.addLogoFile(file); return; }
                        setTimeout(() => add(tries - 1), 250);
                    };
                    this.whenReady(() => add(80));
                })
                .catch(() => { /* ignore */ });
        } catch (e) { /* storage blocked or bad data: ignore */ }
    }

    addLogoFile(file) {
        if (!/^image\/(png|jpe?g|svg\+xml|webp|gif)$/i.test(file.type)) {
            alert('Please upload a valid image file (PNG, JPG, SVG).');
            return;
        }
        if (file.size > MAX_LOGO_BYTES) {
            alert('File size exceeds 5MB limit.');
            return;
        }
        const used = (this.placement ? this.placement.logoCount() : 0) + this._pendingLogos;
        if (used >= 6) {
            alert('You can upload up to 6 logos per order.');
            return;
        }
        this._pendingLogos++;
        const reader = new FileReader();
        reader.onerror = () => { this._pendingLogos--; alert('Could not read this file. Please try another image.'); };
        reader.onload = () => {
            const data = reader.result;
            const img = new Image();
            img.onload = () => {
                this.whenReady(() => {
                    this._pendingLogos--;
                    if (this.viewer && this.viewer.faceFrontIfSpinning) this.viewer.faceFrontIfSpinning();
                    const res = this.placement.addLayer({ kind: 'logo', image: img, data, name: file.name });
                    this.afterAdd(res);
                });
            };
            img.onerror = () => { this._pendingLogos--; alert('This image could not be opened. Please try a PNG or JPG file.'); };
            img.src = data;
        };
        reader.readAsDataURL(file);
    }

    /** After adding a layer: show a message on failure, else bring the 3D view into sight. */
    afterAdd(res) {
        if (typeof res === 'string') { alert(res); return; }
        this.renderLayers();
        const vp = document.getElementById('viewport3d');
        if (vp && vp.getBoundingClientRect) {
            const r = vp.getBoundingClientRect();
            if (r.bottom < 80 || r.top > window.innerHeight - 120) vp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    /** Picks a layer from the list and turns the garment so the layer faces the camera. */
    selectLayer(id) {
        const pm = this.placement;
        if (!pm) return;
        pm.select(id);
        const l = pm.getLayer(id);
        if (l && l.anchor && this.viewer && this.viewer.rotateToDirection) this.viewer.rotateToDirection(l.anchor.n);
    }

    /** "Add text" button in the design panel: jump to the text box. */
    focusTextInput() {
        const input = document.getElementById('textInput');
        if (!input) return;
        input.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setTimeout(() => input.focus({ preventScroll: true }), 350);
    }

    /** "Add logo" button in the design panel: open the file chooser. */
    openLogoPicker() {
        const input = document.getElementById('uploadImage');
        if (input) input.click();
    }

    deselect() {
        if (this.placement) this.placement.select(null);
    }

    /** Text colour / font of the selected text layer (#textColor, #fontFamily). */
    updateTextOptions() {
        const l = this.placement?.getSelected();
        if (!l || l.kind !== 'text') return;
        const colorEl = document.getElementById('textColor');
        const fontEl = document.getElementById('fontFamily');
        this.placement.updateLayer(l.id, { color: colorEl ? colorEl.value : undefined, font: fontEl ? fontEl.value : undefined });
    }

    /** Text of the selected text layer (up to 4 lines). */
    updateLayerText(value) {
        const l = this.placement?.getSelected();
        if (l && l.kind === 'text' && value.trim()) this.placement.updateLayer(l.id, { text: value });
    }

    /**
     * Spot picked in the dropdown: move the selected layer there and turn the view to it.
     * '' (detected) only clears the name. If a spot cannot be found, only the name changes.
     */
    setLayerSpot(value) {
        const pm = this.placement, l = pm?.getSelected();
        if (!l) return;
        const anchor = value ? pm.moveToSpot(l.id, value) : null;
        if (!anchor) { pm.updateLayer(l.id, { spot: value || '' }); return; }
        if (this.viewer?.rotateToDirection) this.viewer.rotateToDirection(anchor.n.toArray ? anchor.n.toArray() : anchor.n);
        this.syncEditor();
    }

    undo() {
        if (this.placement && this.placement.undo()) this.renderLayers();
    }

    redo() {
        if (this.placement && this.placement.redo()) this.renderLayers();
    }

    /* ---------------------------- Saved design (this browser) ---------------------------- */

    saveSoon() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => { this._saveTimer = null; this.saveDesign(); }, 800);
    }

    /** Writes every product's layers to localStorage (without logo files if they do not fit). */
    saveDesign() {
        const pm = this.placement;
        if (!pm) return;
        let store;
        try { store = window.localStorage; } catch (e) { return; }
        if (!store) return;
        const products = pm.exportAll();
        if (!Object.keys(products).length) { try { store.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } return; }
        const pack = (list) => JSON.stringify({ v: 1, model: this.viewer?.manifest?.version || '', saved: Date.now(), product: this.currentProduct, products: list });
        try {
            store.setItem(SAVE_KEY, pack(products));
        } catch (e) {
            // Storage full (large logo files): keep at least the text layers
            const textOnly = {};
            for (const pid in products) {
                const t = products[pid].filter((r) => r.kind === 'text');
                if (t.length) textOnly[pid] = t;
            }
            try { store.setItem(SAVE_KEY, pack(textOnly)); } catch (e2) { /* give up quietly */ }
        }
    }

    /** Restores the design saved in this browser (same 3D models, not too old). */
    restoreDesign() {
        const pm = this.placement;
        if (!pm) return;
        let saved = null;
        try { saved = JSON.parse(window.localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { saved = null; }
        if (!saved || saved.v !== 1 || !saved.products || typeof saved.products !== 'object') return;
        const fresh = Date.now() - (saved.saved || 0) < SAVE_DAYS * 86400000;
        if (!fresh || saved.model !== (this.viewer?.manifest?.version || '')) { this.clearSavedDesign(); return; }
        pm.importAll(saved.products).then((count) => {
            if (!count) return;
            const note = document.getElementById('restoreNote');
            if (note) note.classList.remove('hidden');
            this.renderLayers();
        });
    }

    clearSavedDesign() {
        try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    }

    /** "Start over": removes every text and logo on every product and the saved copy. */
    startOver() {
        if (typeof window !== 'undefined' && window.confirm && !confirm('Start a new design? All text and logos on every product will be removed.')) return;
        if (this.placement) this.placement.clearAll();
        this.clearSavedDesign();
        const note = document.getElementById('restoreNote');
        if (note) note.classList.add('hidden');
        this.renderLayers();
    }

    /** Live size change from the slider or while typing. Ignores half-typed values (empty, "0", "1"). */
    setLayerSize(cm) {
        const l = this.placement?.getSelected(), v = parseFloat(cm);
        if (!l || !Number.isFinite(v) || v < 1.5) return;
        this.placement.updateLayer(l.id, { widthCm: v });
    }

    /** Typed size confirmed (Enter or leaving the box): apply within the allowed range and show the final value. */
    commitLayerSize(cm) {
        const l = this.placement?.getSelected(), v = parseFloat(cm);
        if (!l) return;
        if (Number.isFinite(v)) this.placement.updateLayer(l.id, { widthCm: v });
        const input = document.getElementById('layerSizeInput');
        if (input) input.value = this.placement.sizeCm(l).w.toFixed(1);
        this.syncEditor();
    }

    setLayerRotation(deg) {
        const l = this.placement?.getSelected();
        if (l) this.placement.updateLayer(l.id, { rotation: parseFloat(deg) });
    }

    duplicateSelected() {
        const l = this.placement?.getSelected();
        if (!l) return;
        if (l.kind === 'logo' && this.placement.logoCount() >= 6) { alert('You can upload up to 6 logos per order.'); return; }
        const res = this.placement.duplicate(l.id);
        if (typeof res === 'string') alert(res);
    }

    deleteSelected() {
        const l = this.placement?.getSelected();
        if (l) this.placement.removeLayer(l.id);
    }

    /** Removes every text and logo from the current product (with confirmation). */
    clearCanvas(skipConfirm = false) {
        if (!this.placement || !this.placement.getLayers().length) return;
        if (skipConfirm || typeof window === 'undefined' || !window.confirm ||
            confirm('Remove all text and logos from this product?')) {
            this.placement.clear();
        }
    }

    /** Turns the 3D garment to a named view ('front', 'back', 'left', 'right'). */
    showView(view) {
        const go = () => this.viewer && this.viewer.rotateToSide && this.viewer.rotateToSide(view);
        if (this.viewer) go(); else this.queue.push(go);
    }

    /** Placement engine event -> panel refresh (batched) + price. */
    onLayersChanged(type) {
        if (type !== 'select' && type !== 'product') this.saveSoon();
        if (type === 'history') { this.updateHistoryButtons(); return; }
        if (type === 'move' || type === 'change') {
            this.updateHistoryButtons();
            this.updateLayerRows();
            this.syncEditor();
            if (type === 'move') this.calculateTotal();
            return;
        }
        if (this._layerTimer) return;
        this._layerTimer = setTimeout(() => {
            this._layerTimer = null;
            this.renderLayers();
        }, 0);
    }

    /** Builds the layer list and the editor for the selected layer. */
    renderLayers() {
        const list = document.getElementById('layerList');
        const empty = document.getElementById('layerEmpty');
        const layers = this.placement ? this.placement.getLayers() : [];
        if (list) {
            list.innerHTML = '';
            layers.forEach((l, i) => {
                const li = document.createElement('li');
                li.className = 'layer-row';
                li.dataset.id = l.id;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'layer-pick';
                btn.addEventListener('click', () => this.selectLayer(l.id));
                const icon = document.createElement('i');
                icon.className = 'fa-solid ' + (l.kind === 'text' ? 'fa-font' : 'fa-image') + ' layer-icon';
                const main = document.createElement('span');
                main.className = 'layer-main';
                const title = document.createElement('span');
                title.className = 'layer-title';
                title.textContent = l.kind === 'text' ? `“${l.text.replace(/\n/g, ' / ')}”` : (l.name || `Logo ${i + 1}`);
                const meta = document.createElement('span');
                meta.className = 'layer-meta';
                main.append(title, meta);
                btn.append(icon, main);
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'layer-del';
                del.setAttribute('aria-label', 'Remove');
                del.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                del.addEventListener('click', () => this.placement && this.placement.removeLayer(l.id));
                li.append(btn, del);
                list.appendChild(li);
            });
        }
        if (empty) empty.classList.toggle('hidden', layers.length > 0);
        const clearBtn = document.getElementById('layerClearBtn');
        if (clearBtn) clearBtn.disabled = layers.length === 0;
        this.updateHistoryButtons();
        this.updateLayerRows();
        this.syncEditor();
        this.calculateTotal();
    }

    updateHistoryButtons() {
        const pm = this.placement;
        const u = document.getElementById('undoBtn'), r = document.getElementById('redoBtn');
        if (u) u.disabled = !(pm && pm.canUndo());
        if (r) r.disabled = !(pm && pm.canRedo());
    }

    /** Spot name and size text on each row (cheap; runs while dragging). */
    updateLayerRows() {
        const pm = this.placement;
        if (!pm) return;
        const selected = pm.getSelected();
        document.querySelectorAll('#layerList .layer-row').forEach((li) => {
            const l = pm.getLayer(li.dataset.id);
            if (!l) return;
            li.classList.toggle('is-selected', !!selected && selected.id === l.id);
            const meta = li.querySelector('.layer-meta');
            if (meta && l.anchor) {
                const s = pm.spotOf(l), size = pm.sizeCm(l);
                meta.textContent = `${s.label} · ${size.w.toFixed(1)} × ${size.h.toFixed(1)} cm`;
            }
            const title = li.querySelector('.layer-title');
            if (title && l.kind === 'text') title.textContent = `“${l.text.replace(/\n/g, ' / ')}”`;
        });
    }

    /** Shows the selected layer's controls (size, rotation, text, font, colour). */
    syncEditor() {
        const editor = document.getElementById('layerEditor');
        if (!editor) return;
        const pm = this.placement, l = pm ? pm.getSelected() : null;
        editor.classList.toggle('hidden', !l);
        if (!l) return;
        const size = pm.sizeCm(l), spot = pm.spotOf(l);
        const set = (id, prop, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el[prop] = v; };
        set('layerEditorTitle', 'textContent', l.kind === 'text' ? 'Selected text' : 'Selected logo');
        set('layerEditorSpot', 'textContent', spot.label);
        const sizeEl = document.getElementById('layerSize');
        const sliderMax = pm.maxWidthCm(), customMax = pm.customMaxWidthCm();
        if (sizeEl) { sizeEl.min = 1.5; sizeEl.max = sliderMax; }
        const sizeInput = document.getElementById('layerSizeInput');
        if (sizeInput) sizeInput.max = customMax;
        set('layerSize', 'value', size.w.toFixed(1));
        set('layerSizeInput', 'value', size.w.toFixed(1));
        set('layerSizeVal', 'textContent', `× ${size.h.toFixed(1)} cm`);
        set('layerSizeHint', 'textContent', `Slider goes up to ${sliderMax} cm. For a bigger print, type the width (up to ${customMax} cm).`);
        set('layerRotate', 'value', String(Math.round(l.rotation)));
        set('layerRotateVal', 'textContent', `${Math.round(l.rotation)}°`);
        const spotSel = document.getElementById('layerSpot');
        if (spotSel) {
            const opts = pm.spotOptions();
            const key = pm.productId + '|' + opts.join('|');
            if (spotSel.dataset.key !== key) {
                spotSel.dataset.key = key;
                spotSel.innerHTML = '';
                const auto = document.createElement('option');
                auto.value = '';
                spotSel.appendChild(auto);
                for (const o of opts) { const e = document.createElement('option'); e.value = o; e.textContent = o; spotSel.appendChild(e); }
            }
            const first = spotSel.options ? spotSel.options[0] : spotSel.children[0];
            if (first) first.textContent = `Detected: ${pm.spotAt(l.anchor.p, l.anchor.n).label}`;
            if (document.activeElement !== spotSel) spotSel.value = l.spot || '';
        }
        const textRow = document.getElementById('layerTextRow');
        if (textRow) textRow.classList.toggle('hidden', l.kind !== 'text');
        if (l.kind === 'text') {
            set('layerTextInput', 'value', l.text);
            set('textColor', 'value', l.color);
            set('fontFamily', 'value', l.font);
        }
    }

    /** Price areas with at least one layer (front, back, sleeve ...). */
    getDecoratedAreas() {
        return this.placement ? this.placement.decoratedAreas() : [];
    }

    /** Old interface (api-3d.js): decorated print sides front / back / rear. */
    getDecoratedSides() {
        const pm = this.placement;
        if (!pm) return [];
        const order = ['front', 'back', 'rear'];
        const set = new Set(pm.getLayers().filter((l) => l.anchor).map((l) => pm.legacySide(l)));
        return order.filter((s) => set.has(s));
    }

    /** Old interface: nothing to save any more (layers live in the placement engine). */
    saveActiveSide() {}

    /** Every layer with spot name, size in cm, rotation and text / file name (for the order). */
    getPlacements() {
        return this.placement ? this.placement.describe() : [];
    }

    updateArtworkGuideAspect() {}

    /**
     * Color Selection (called from preset swatches)
     */
    setProductColor(hex, name) {
        if (!/^#[0-9a-fA-F]{6}$/i.test(hex)) return;
        this.currentColorHex = hex;

        const label = document.getElementById('currentColorLabel');
        if (label) {
            label.innerText = name || this.colorNameMap[hex.toLowerCase()] || hex;
        }
        this.updateFixedPartsNote();

        // Update active swatch ring
        document.querySelectorAll('.color-btn').forEach(swatch => {
            swatch.classList.remove('ring-2', 'ring-offset-2', 'ring-brand-500');
        });

        // Reset custom color picker container style if standard color chosen
        const customPicker = document.getElementById('customColorPicker');
        if (customPicker && customPicker.parentElement) {
            customPicker.parentElement.style.backgroundColor = '';
            customPicker.parentElement.style.backgroundImage = '';
        }

        const activeSwatch = document.querySelector(`[onclick*="${hex}"]`);
        if (activeSwatch) {
            activeSwatch.classList.add('ring-2', 'ring-offset-2', 'ring-brand-500');
        }

        // Update poster color overlay
        const posterTint = document.getElementById('posterColorOverlay');
        if (posterTint) {
            posterTint.style.backgroundColor = hex;
        }

        if (this.viewer) {
            this.viewer.setProductColor(hex);
        } else {
            this.queue.push(() => this.viewer && this.viewer.setProductColor(hex));
        }
        this.updateRail();
    }

    /** Small note after the colour name for products with fixed-colour parts (varsity sleeves). */
    updateFixedPartsNote() {
        const label = document.getElementById('currentColorLabel');
        if (!label) return;
        // Lives inside the label (the heading is a two-item flex row); setting the colour
        // name via innerText removes it, so it is re-added here each time.
        let note = label.querySelector('#fixedPartsNote');
        const text = FIXED_PART_NOTES[this.currentProduct] || '';
        if (!text) {
            if (note) note.remove();
            return;
        }
        if (!note) {
            note = document.createElement('span');
            note.id = 'fixedPartsNote';
            note.style.cssText = 'margin-left:4px;color:#9ca3af;';
            label.appendChild(note);
        }
        note.textContent = '(' + text + ')';
    }

    /**
     * Custom Color Selection (called from color input picker)
     */
    setCustomColor(hex) {
        if (!/^#[0-9a-fA-F]{6}$/i.test(hex)) return;
        this.currentColorHex = hex;

        const label = document.getElementById('currentColorLabel');
        if (label) {
            label.innerText = 'Custom (' + hex + ')';
        }
        this.updateFixedPartsNote();

        // Update ring state for custom picker
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.classList.remove('ring-2', 'ring-offset-2', 'ring-brand-500');
        });

        const picker = document.getElementById('customColorPicker');
        if (picker && picker.parentElement) {
            picker.parentElement.classList.add('ring-2', 'ring-offset-2', 'ring-brand-500');
            picker.parentElement.style.backgroundColor = hex;
            picker.parentElement.style.backgroundImage = 'none';
        }

        const posterTint = document.getElementById('posterColorOverlay');
        if (posterTint) {
            posterTint.style.backgroundColor = hex;
        }

        if (this.viewer) {
            this.viewer.setProductColor(hex);
        } else {
            this.queue.push(() => this.viewer && this.viewer.setProductColor(hex));
        }
        this.updateRail();
    }

    setDesignMethod(method) {
        this.designMethod = method;
        if (this.viewer) {
            this.viewer.setDesignMethod(method);
        } else {
            this.queue.push(() => this.viewer && this.viewer.setDesignMethod(method));
        }
    }

    getDesignMethod() {
        return this.designMethod;
    }

    downloadDesign() {
        const snap = this.getDesignData();
        if (!snap) return;
        const a = document.createElement('a');
        a.href = snap;
        a.download = `welzee_3d_${this.currentProduct}_design.jpg`;
        a.click();
    }

    /**
     * Mockup PNG for the tool pages: one view (1600 x 1800) or all four views on one sheet.
     * background: a CSS colour or 'transparent'. Returns false while the 3D view is not ready.
     */
    downloadMockup(view = 'front', background = '#ffffff') {
        if (!(this.viewer && this.viewer.firstFrameRendered && this.viewer.getSideSnapshots)) {
            if (window.ensure3D) window.ensure3D();
            return false;
        }
        const bg = background === 'transparent' ? null : background;
        const all = view === 'all';
        const ids = all ? ORDER_VIEWS.map(v => v.id) : [view];
        const W = all ? 1000 : 1600, H = all ? 1125 : 1800;
        const shoot = () => this.viewer.getSideSnapshots(ids, W, H, { background: bg });
        const shots = this.placement ? this.placement.withoutSelection(shoot) : shoot();
        const out = document.createElement('canvas');
        out.width = all ? W * 2 : W;
        out.height = all ? H * 2 : H;
        const ctx = out.getContext('2d');
        if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, out.width, out.height); }
        ids.forEach((id, i) => {
            const x = all ? (i % 2) * W : 0, y = all ? Math.floor(i / 2) * H : 0;
            if (shots[id]) ctx.drawImage(shots[id], x, y);
        });
        ctx.font = '500 22px Inter, Arial, sans-serif';
        ctx.fillStyle = 'rgba(107, 114, 128, 0.85)';
        ctx.textAlign = 'right';
        ctx.fillText('Made with welzee.com', out.width - 24, out.height - 22);
        const name = `welzee-${this.currentProduct}-mockup-${view}.png`;
        out.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        }, 'image/png');
        try { if (typeof window.gtag === 'function') window.gtag('event', 'mockup_download', { product: this.currentProduct, view, background }); } catch (e) { /* ignore */ }
        return true;
    }

    /**
     * ONE JPEG for the order: front, back, left and right views in a 2 x 2 grid on the
     * light grey studio background, labelled, kept under ~1.2 MB. No selection frames.
     */
    getDesignData() {
        if (this.viewer && this.viewer.firstFrameRendered && this.viewer.getSideSnapshots) {
            try {
                const PW = 600, PH = 700;
                const ids = ORDER_VIEWS.map(v => v.id);
                const shoot = () => this.viewer.getSideSnapshots(ids, PW, PH);
                const shots = this.placement ? this.placement.withoutSelection(shoot) : shoot();
                const out = document.createElement('canvas');
                out.width = PW * 2;
                out.height = PH * 2;
                const ctx = out.getContext('2d');
                ctx.fillStyle = '#f3f4f6';
                ctx.fillRect(0, 0, out.width, out.height);
                ORDER_VIEWS.forEach((v, i) => {
                    const x = (i % 2) * PW, y = Math.floor(i / 2) * PH;
                    if (shots[v.id]) ctx.drawImage(shots[v.id], x, y);
                    ctx.fillStyle = '#6b7280';
                    ctx.font = '600 24px Inter, Arial, sans-serif';
                    ctx.fillText(v.label.toUpperCase(), x + 24, y + 42);
                });
                ctx.fillStyle = '#e5e7eb';
                ctx.fillRect(PW - 1, 30, 2, out.height - 60);
                ctx.fillRect(30, PH - 1, out.width - 60, 2);
                return this.encodeJpegUnder(out, 1200 * 1000);
            } catch (e) {
                console.warn('[Welzee OrderState] View snapshots failed, using single view', e);
                return this.viewer.getDesignSnapshot({ quality: 0.85 });
            }
        }

        // Fallback (3D not available): the product photo
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 960;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(0, 0, 1200, 960);

        const posterEl = document.getElementById('viewportPoster');
        if (posterEl && posterEl.complete && posterEl.naturalWidth > 0) {
            const aspect = posterEl.naturalWidth / posterEl.naturalHeight;
            const h = 700;
            const w = h * aspect;
            ctx.drawImage(posterEl, (1200 - w) / 2, (960 - h) / 2, w, h);
        }
        return this.encodeJpegUnder(canvas, 1000 * 1000);
    }

    /** JPEG at quality 0.85, stepping down only if the file would exceed maxBytes. */
    encodeJpegUnder(canvas, maxBytes) {
        let url = '';
        for (const q of [0.85, 0.78, 0.7, 0.6, 0.5]) {
            url = canvas.toDataURL('image/jpeg', q);
            const bytes = Math.floor((url.length - url.indexOf(',') - 1) * 3 / 4);
            if (bytes <= maxBytes) break;
        }
        return url;
    }

    /**
     * Original logo files of the current product: [{ side, name, data, placement }].
     * side = front / back / rear (accepted by the current order endpoint);
     * placement = layer number in getPlacements().
     */
    getExtractedLogos() {
        const pm = this.placement;
        if (!pm) return [];
        const out = [];
        pm.getLayers().forEach((l, i) => {
            if (l.kind === 'logo' && l.data && l.anchor) {
                out.push({ side: pm.legacySide(l), name: l.name || 'logo.png', data: l.data, placement: i + 1 });
            }
        });
        return out;
    }

    getQuantities() {
        const q = {};
        const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
        sizes.forEach(size => {
            const input = document.getElementById(`qty_${size}`);
            if (input) {
                const val = parseInt(input.value);
                if (!isNaN(val) && val > 0) q[size] = val;
            }
        });
        return q;
    }

    /**
     * Attaches the Three.js ApparelViewer when ready and replays queued commands.
     */
    attachViewer(viewer) {
        this.viewer = viewer;
        if (viewer.placement) viewer.placement.on((type) => this.onLayersChanged(type));
        // Replay any early actions
        this.restoreDesign();
        while (this.queue.length > 0) {
            const action = this.queue.shift();
            try { action(); } catch (e) { console.error('Error replaying 3D action', e); }
        }
        this.renderLayers();
    }
}

// Global exposure immediately on load
let canvasManager;
document.addEventListener('DOMContentLoaded', () => {
    canvasManager = new OrderState();
    window.canvasManager = canvasManager;

    // Apply URL preselection if specified
    if (canvasManager.currentProduct !== 'tshirt') {
        canvasManager.setProduct(canvasManager.currentProduct);
    }
    if (canvasManager.currentColorHex !== '#ffffff') {
        canvasManager.setProductColor(canvasManager.currentColorHex);
    }

    // Enter in the text box adds the text
    const textInput = document.getElementById('textInput');
    if (textInput) {
        textInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); canvasManager.addText(); }
        });
    }

    // Startup self-check: verify all inline canvasManager handler calls exist
    try {
        const inlineElements = document.querySelectorAll('*');
        const checkedMethods = new Set();
        const missingMethods = [];
        const handlerAttrs = ['onclick', 'onchange', 'oninput'];

        inlineElements.forEach(el => {
            handlerAttrs.forEach(attr => {
                const val = el.getAttribute(attr);
                if (val && val.includes('canvasManager.')) {
                    const matches = val.matchAll(/canvasManager\.([a-zA-Z0-9_]+)\s*\(/g);
                    for (const match of matches) {
                        const method = match[1];
                        if (!checkedMethods.has(method)) {
                            checkedMethods.add(method);
                            if (typeof canvasManager[method] !== 'function') {
                                missingMethods.push(method);
                            }
                        }
                    }
                }
            });
        });

        if (missingMethods.length > 0) {
            console.error('[Welzee OrderState] Missing required canvasManager method(s):', missingMethods);
        }
    } catch (checkErr) {
        // Non-blocking self-check
    }
});

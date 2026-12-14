// assets/js/3d/api-3d.js
// Copy of the ApiManager from assets/js/api.js for the 3D customizer.
// Differences: posts to api/submit_order_3d.php and sends every logo with its print
// side (front / back / rear, for the current endpoint), the list of decorated sides and
// "placements": every text / logo layer with its spot name, size in cm and rotation.
// Same element IDs, modals, success animation and CSRF handling as the original.

// Must match MAX_REQUEST_BYTES in api/submit_order_3d.php
const API3D_MAX_REQUEST_BYTES = 30 * 1024 * 1024;
const API3D_MAX_LOGOS = 6;
// Give up waiting for the server after this long (slow mobile networks) instead of spinning forever
const API3D_TIMEOUT_MS = 120 * 1000;

class ApiManager {
    constructor() {
        this.submitBtn = document.getElementById('submitBtn');
        this.contactModal = document.getElementById('contactModal');
        this.successModal = document.getElementById('successModal');
        this.contactForm = document.getElementById('contactForm');
    }

    submitEnquiry() {
        // Validation Checks
        const quantities = canvasManager.getQuantities();
        if (Object.keys(quantities).length === 0) {
            alert('Please select at least one quantity for any size to proceed.');
            return;
        }

        // Show Contact Modal
        this.contactModal.classList.remove('hidden');
    }

    closeContactModal() {
        this.contactModal.classList.add('hidden');
    }

    async processFinalSubmit() {
        const finalBtn = document.getElementById('finalSubmitBtn');
        finalBtn.disabled = true;
        // Shows which step is running, so a stuck step is easy to report
        const step = (text) => { finalBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + text; };
        // Lets the browser paint the new label before the next heavy step
        const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        let stage = 'prepare';
        step('Preparing...');

        try {
            // Retrieve all data
            const productType = canvasManager.currentProduct;
            const baseColor = canvasManager.currentColorHex;
            const designMethod = canvasManager.getDesignMethod();
            const quantities = canvasManager.getQuantities();
            const totalQuantity = canvasManager.calculateTotal();

            // Persist the side being edited, then collect every side's logos
            if (typeof canvasManager.saveActiveSide === 'function') canvasManager.saveActiveSide();
            const uploadedLogos = canvasManager.getExtractedLogos();   // [{side, name, data}]
            const printSides = typeof canvasManager.getDecoratedSides === 'function'
                ? canvasManager.getDecoratedSides()
                : [];
            const placements = typeof canvasManager.getPlacements === 'function'
                ? canvasManager.getPlacements()
                : [];

            if (uploadedLogos.length > API3D_MAX_LOGOS) {
                alert(`Please use at most ${API3D_MAX_LOGOS} logos per order. You currently have ${uploadedLogos.length}.`);
                return;
            }

            // Get Image Data (Heavy Process): one JPEG with front, back, left and right views
            stage = 'preview';
            step('Preparing preview...');
            await paint();
            const designImage = canvasManager.getDesignData();

            // Get Form Data
            const contactData = {
                name: document.getElementById('contactName').value,
                email: document.getElementById('contactEmail').value,
                phone: document.getElementById('contactPhone').value,
                notes: document.getElementById('contactNotes').value,
            };

            // Prepare Payload
            const payload = {
                product: productType,
                color: baseColor,
                designMethod: designMethod,
                quantities: quantities,
                total: totalQuantity,
                contact: contactData,
                designBase64: designImage,
                logos: uploadedLogos,
                printSides: printSides,
                placements: placements
            };

            const body = JSON.stringify(payload);
            if (body.length > API3D_MAX_REQUEST_BYTES) {
                const mb = (body.length / (1024 * 1024)).toFixed(1);
                const maxMb = Math.round(API3D_MAX_REQUEST_BYTES / (1024 * 1024));
                alert(`Your logo files are too large together (${mb} MB). The total upload must stay under ${maxMb} MB. Please use smaller logo files (for example PNG under 2 MB each) and try again.`);
                return;
            }

            // Send via Fetch API to save in database first
            stage = 'send';
            step('Sending...');
            await paint();
            const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), API3D_TIMEOUT_MS) : null;
            let response;
            try {
                response = await fetch('api/submit_order_3d.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-Token': window.CSRF_TOKEN || ''
                    },
                    body: body,
                    signal: ctrl ? ctrl.signal : undefined
                });
            } finally {
                if (timer) clearTimeout(timer);
            }
            stage = 'reply';

            let result = null;
            try {
                result = await response.json();
            } catch (parseError) {
                result = null;
            }

            if (response.status === 413 && !(result && result.message)) {
                alert('Your upload is too large. Please use smaller logo files and try again.');
                return;
            }
            if (!response.ok && !(result && result.message)) {
                throw new Error("HTTP Status " + response.status);
            }
            if (!result) {
                throw new Error("Invalid server response");
            }

            if (result.status === 'success') {
                if (typeof canvasManager.clearSavedDesign === 'function') canvasManager.clearSavedDesign();
                this.closeContactModal();
                this.successModal.classList.remove('hidden');

                // Trigger success animation
                requestAnimationFrame(() => {
                    document.getElementById('successModalInner').classList.remove('scale-95', 'opacity-0');
                    document.getElementById('successModalInner').classList.add('scale-100', 'opacity-100');
                });

            } else {
                alert('Error submitting enquiry: ' + (result.message || 'Unknown error occurred.'));
            }

        } catch (error) {
            console.error('Submission Error (' + stage + '):', error);
            if (error && error.name === 'AbortError') {
                alert('Sending is taking too long. Please check your internet connection and try again. Your design is kept on this page.');
            } else if (stage === 'preview' || stage === 'prepare') {
                alert('We could not prepare the preview picture on this device (' + ((error && error.message) || 'unknown error') + '). Please try again, or send the order from a computer.');
            } else {
                alert('A network error occurred while submitting your order. Please try again. (' + ((error && error.message) || 'unknown error') + ')');
            }
        } finally {
            finalBtn.disabled = false;
            finalBtn.innerHTML = '<span>Confirm Request</span><i class="fa-solid fa-arrow-right"></i>';
        }
    }
}

// Global exposure
let apiManager;
document.addEventListener('DOMContentLoaded', () => {
    apiManager = new ApiManager();
});

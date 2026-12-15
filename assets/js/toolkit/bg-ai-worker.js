/* assets/js/toolkit/bg-ai-worker.js
 * Background removal AI, run in a Web Worker so the page never freezes.
 * Model: U^2-Net-p (Apache-2.0), engine: onnxruntime-web (MIT). Everything runs on the visitor's device.
 * In:  { id, model: <model URL>, pixels: Uint8ClampedArray (320 x 320 RGBA) }  or  { warm: true, model } to pre-load
 * Out: { type: 'progress', p } while the model downloads, then { type: 'done', id, mask: Float32Array(320*320) 0..1 }
 */
'use strict';
const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const SIZE = 320;
let sessionPromise = null;

async function download(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Model download failed (' + res.status + ')');
    const total = +res.headers.get('content-length') || 4574861;
    if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
    const reader = res.body.getReader(), chunks = [];
    let got = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        postMessage({ type: 'progress', p: Math.min(1, got / total) });
    }
    const buf = new Uint8Array(got);
    let o = 0;
    for (const c of chunks) { buf.set(c, o); o += c.length; }
    return buf;
}

function load(modelUrl) {
    if (!sessionPromise) {
        sessionPromise = (async () => {
            importScripts(ORT_BASE + 'ort.wasm.min.js');
            self.ort.env.wasm.wasmPaths = ORT_BASE;
            // Multi-threaded only when the page is cross-origin isolated (see background-remover.php), else 1 core.
            const cores = self.navigator.hardwareConcurrency || 2;
            self.ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, cores)) : 1;
            const bytes = await download(modelUrl);
            return self.ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
        })();
        sessionPromise.catch(() => { sessionPromise = null; });   // allow a retry after a network error
    }
    return sessionPromise;
}

self.onmessage = async (e) => {
    const { id, model, pixels, warm } = e.data;
    if (warm) {   // pre-load engine + model while the visitor is still choosing a photo
        load(model).then(() => postMessage({ type: 'ready' }), () => { /* the real run retries */ });
        return;
    }
    try {
        const s = await load(model);
        postMessage({ type: 'running' });
        const n = SIZE * SIZE, input = new Float32Array(3 * n);
        let max = 1;
        for (let i = 0; i < n * 4; i += 4) { if (pixels[i] > max) max = pixels[i]; if (pixels[i + 1] > max) max = pixels[i + 1]; if (pixels[i + 2] > max) max = pixels[i + 2]; }
        const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
        for (let i = 0; i < n; i++) {
            for (let c = 0; c < 3; c++) input[c * n + i] = (pixels[i * 4 + c] / max - mean[c]) / std[c];
        }
        const feeds = {};
        feeds[s.inputNames[0]] = new self.ort.Tensor('float32', input, [1, 3, SIZE, SIZE]);
        const out = await s.run(feeds);
        const d = out[s.outputNames[0]].data;
        let mn = Infinity, mx = -Infinity;
        for (let i = 0; i < n; i++) { if (d[i] < mn) mn = d[i]; if (d[i] > mx) mx = d[i]; }
        const r = (mx - mn) || 1, mask = new Float32Array(n);
        for (let i = 0; i < n; i++) mask[i] = (d[i] - mn) / r;
        postMessage({ type: 'done', id, mask }, [mask.buffer]);
    } catch (err) {
        postMessage({ type: 'error', id, message: String((err && err.message) || err) });
    }
};

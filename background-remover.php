<?php
// background-remover.php: free browser tool page (texts in includes/utility_tools.php)
// Cross-origin isolation for this page only: lets the AI use every CPU core (multi-threaded WebAssembly).
// "credentialless" keeps third-party scripts, fonts and images working (loaded without cookies).
// Browsers that do not support it (older Safari) simply fall back to one core.
if (!headers_sent()) {
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Embedder-Policy: credentialless');
}
$toolSlug = 'background-remover';
include __DIR__ . '/includes/utility_page.php';

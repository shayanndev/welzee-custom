<?php
// custom_order_3d.php
// 3D Apparel Customizer for Welzee (Three.js r162; text and logos placed anywhere on the garment).
// Standalone alternative to custom_order.php; existing 2D page remains untouched.

require_once __DIR__ . '/config/bootstrap.php';
$csrfToken = csrf_token();

$pageTitle = 'Design in 3D: Custom Apparel Studio | Welzee';
$pageDescription = 'Experience Welzee\'s interactive 3D apparel studio. Rotate garments in real-time, customize fabrics, and place custom embroidery or prints with instant 3D preview.';

$extraHead = '
    <link rel="stylesheet" href="' . app_base_url() . 'assets/css/3d.css?v=1.5.2">
    <!-- Native ES Module Import Map for Self-Hosted Three.js r162 (Minified) -->
    <script type="importmap">
    {
      "imports": {
        "three": "' . app_base_url() . 'assets/js/3d/lib/three-r162/three.module.min.js",
        "three/addons/": "' . app_base_url() . 'assets/js/3d/lib/three-r162/addons/"
      }
    }
    </script>
';
include __DIR__ . '/includes/header.php';
?>

<?php include __DIR__ . '/includes/studio3d.php'; ?>

<?php
include __DIR__ . '/includes/footer.php';
?>


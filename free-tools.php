<?php
// free-tools.php: hub page listing Welzee's free design tools.
require_once __DIR__ . '/config/bootstrap.php';
$__tools = require __DIR__ . '/includes/tool_pages.php';
$__base = app_base_url();

$pageTitle = 'Free Apparel Design Tools & 3D Mockup Generators | Welzee';
$pageDescription = 'Free online tools from Welzee: 3D mockup generators for T-shirts, hoodies, polos, caps, tote bags and varsity jackets, plus a 3D apparel customizer.';

$__items = [];
$__pos = 1;
foreach ($__tools as $slug => $t) {
    $__items[] = ['@type' => 'ListItem', 'position' => $__pos++, 'name' => $t['appName'], 'url' => 'https://welzee.com/' . $slug];
}
$pageJsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => [
        [
            '@type' => 'CollectionPage',
            '@id' => 'https://welzee.com/free-tools#page',
            'name' => 'Free apparel design tools',
            'url' => 'https://welzee.com/free-tools',
            'description' => $pageDescription,
            'publisher' => ['@id' => 'https://welzee.com/#organization'],
            'mainEntity' => ['@type' => 'ItemList', 'itemListElement' => $__items],
        ],
        [
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => 'https://welzee.com/'],
                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Free tools', 'item' => 'https://welzee.com/free-tools'],
            ],
        ],
    ],
];
include __DIR__ . '/includes/header.php';
?>

<section class="bg-secondary text-white">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
        <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">Free Apparel Design Tools</h1>
        <p class="text-gray-300 max-w-2xl mx-auto text-lg">Design in real 3D, download high-resolution mockups and plan your custom clothing. Free, in your browser, no sign-up.</p>
    </div>
</section>

<section class="bg-gray-50">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 class="text-2xl font-bold text-secondary mb-6">3D mockup generators</h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <?php foreach ($__tools as $slug => $t): ?>
            <a href="<?php echo $__base . $slug; ?>" class="group bg-white rounded-2xl border border-gray-200 p-5 hover:border-primary hover:shadow-lg transition flex flex-col">
                <div class="h-40 flex items-center justify-center bg-gray-50 rounded-xl mb-4">
                    <img src="<?php echo $__base; ?>assets/images/products/<?php echo e($t['poster']); ?>" alt="<?php echo e($t['appName']); ?>" width="160" height="160" loading="lazy" class="max-h-36 w-auto object-contain group-hover:scale-105 transition">
                </div>
                <h3 class="font-bold text-secondary text-lg mb-1"><?php echo e($t['appName']); ?></h3>
                <p class="text-sm text-gray-600 leading-relaxed flex-grow"><?php echo e($t['description']); ?></p>
                <span class="mt-4 text-sm font-bold text-primary inline-flex items-center gap-1">Open the tool <i class="fa-solid fa-arrow-right text-xs"></i></span>
            </a>
            <?php endforeach; ?>
        </div>

        <h2 class="text-2xl font-bold text-secondary mt-14 mb-6">Design and order</h2>
        <div class="grid sm:grid-cols-2 gap-5">
            <a href="<?php echo $__base; ?>custom_order_3d" class="bg-white rounded-2xl border border-gray-200 p-6 hover:border-primary hover:shadow-lg transition">
                <h3 class="font-bold text-secondary text-lg mb-1"><i class="fa-solid fa-cube text-primary mr-2"></i>3D Apparel Customizer</h3>
                <p class="text-sm text-gray-600 leading-relaxed">Design your garment in 3D, choose sizes and quantities, and request a quote from Welzee.</p>
            </a>
            <a href="<?php echo $__base; ?>custom_order" class="bg-white rounded-2xl border border-gray-200 p-6 hover:border-primary hover:shadow-lg transition">
                <h3 class="font-bold text-secondary text-lg mb-1"><i class="fa-solid fa-wand-magic-sparkles text-primary mr-2"></i>Classic 2D Designer</h3>
                <p class="text-sm text-gray-600 leading-relaxed">The simple flat designer: add your text and logo and send your order request.</p>
            </a>
        </div>
    </div>
</section>

<?php include __DIR__ . '/includes/footer.php'; ?>

<?php
// includes/tool_page.php
// Renders one free tool page (3D mockup generators). The page file sets $toolSlug and includes this.
// Page texts live in includes/tool_pages.php.
require_once __DIR__ . '/../config/bootstrap.php';

$__tools = require __DIR__ . '/tool_pages.php';
if (!isset($toolSlug, $__tools[$toolSlug])) {
    http_response_code(404);
    include __DIR__ . '/../404.php';
    exit;
}
$tool = $__tools[$toolSlug];
$csrfToken = csrf_token();
$__base = app_base_url();
$__url = 'https://welzee.com/' . $toolSlug;

$pageTitle = $tool['title'];
$pageDescription = $tool['description'];

$__faq = [];
foreach ($tool['faq'] as $qa) {
    $__faq[] = ['@type' => 'Question', 'name' => $qa[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $qa[1]]];
}
$pageJsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => [
        [
            '@type' => 'WebApplication',
            '@id' => $__url . '#app',
            'name' => $tool['appName'],
            'url' => $__url,
            'description' => $tool['description'],
            'applicationCategory' => 'DesignApplication',
            'operatingSystem' => 'Any (web browser)',
            'browserRequirements' => 'Requires WebGL',
            'isAccessibleForFree' => true,
            'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'USD'],
            'publisher' => ['@id' => 'https://welzee.com/#organization'],
        ],
        [
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => 'https://welzee.com/'],
                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Free tools', 'item' => 'https://welzee.com/free-tools'],
                ['@type' => 'ListItem', 'position' => 3, 'name' => $tool['appName'], 'item' => $__url],
            ],
        ],
        ['@type' => 'FAQPage', 'mainEntity' => $__faq],
    ],
];

$extraHead = '
    <link rel="stylesheet" href="' . $__base . 'assets/css/3d.css?v=1.5.2">
    <script type="importmap">
    {
      "imports": {
        "three": "' . $__base . 'assets/js/3d/lib/three-r162/three.module.min.js",
        "three/addons/": "' . $__base . 'assets/js/3d/lib/three-r162/addons/"
      }
    }
    </script>
';
include __DIR__ . '/header.php';

$studio = [
    'h1' => $tool['h1'],
    'badge' => 'Free 3D mockup tool',
    'mode' => 'mockup',
    'posterFile' => $tool['poster'],
    'defaults' => ['product' => $tool['product'], 'color' => $tool['color']],
];
include __DIR__ . '/studio3d.php';
?>

<!-- About this tool -->
<section class="bg-white border-t border-gray-100">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <nav class="text-xs text-gray-500 mb-6" aria-label="Breadcrumb">
            <a href="<?php echo $__base; ?>" class="hover:underline">Home</a> /
            <a href="<?php echo $__base; ?>free-tools" class="hover:underline">Free tools</a> /
            <span class="text-gray-700"><?php echo e($tool['appName']); ?></span>
        </nav>

        <h2 class="text-2xl md:text-3xl font-extrabold text-secondary tracking-tight mb-4"><?php echo e($tool['introTitle']); ?></h2>
        <?php foreach ($tool['intro'] as $p): ?>
        <p class="text-gray-700 leading-relaxed mb-4"><?php echo $p; ?></p>
        <?php endforeach; ?>

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-10 mb-4">How to make your <?php echo e($tool['noun']); ?> mockup</h2>
        <ol class="space-y-3">
            <?php foreach ($tool['steps'] as $i => $step): ?>
            <li class="flex gap-3">
                <span class="flex-shrink-0 w-7 h-7 rounded-full bg-secondary text-white text-sm font-bold flex items-center justify-center"><?php echo $i + 1; ?></span>
                <span class="text-gray-700 leading-relaxed pt-0.5"><?php echo $step; ?></span>
            </li>
            <?php endforeach; ?>
        </ol>

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-10 mb-4"><?php echo e($tool['tipsTitle']); ?></h2>
        <ul class="list-disc pl-5 space-y-2 text-gray-700 leading-relaxed">
            <?php foreach ($tool['tips'] as $tip): ?>
            <li><?php echo $tip; ?></li>
            <?php endforeach; ?>
        </ul>

        <div class="mt-10 p-6 rounded-2xl bg-gray-50 border border-gray-200">
            <h2 class="text-lg font-bold text-secondary mb-2">Want it made for real?</h2>
            <p class="text-gray-700 text-sm leading-relaxed mb-4">Welzee embroiders and prints <?php echo e($tool['nounPlural']); ?> in our Karachi workshop and ships across Pakistan and to the USA. Usually 10 pieces minimum per design, production in 5&ndash;7 business days after you approve the proof.</p>
            <a href="#submitBtn" class="inline-flex items-center gap-2 bg-primary text-white font-bold py-2.5 px-5 rounded-xl hover:bg-primary-dark transition text-sm">
                <i class="fa-solid fa-paper-plane"></i> Choose sizes and request a quote
            </a>
        </div>

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-12 mb-4">Frequently asked questions</h2>
        <div class="divide-y divide-gray-200 border-y border-gray-200">
            <?php foreach ($tool['faq'] as $qa): ?>
            <details class="group py-4">
                <summary class="cursor-pointer font-semibold text-secondary flex justify-between items-center gap-4">
                    <?php echo e($qa[0]); ?>
                    <i class="fa-solid fa-chevron-down text-xs text-gray-500 group-open:rotate-180 transition"></i>
                </summary>
                <p class="mt-2 text-gray-700 leading-relaxed text-sm"><?php echo e($qa[1]); ?></p>
            </details>
            <?php endforeach; ?>
        </div>

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-12 mb-4">More free mockup tools</h2>
        <div class="grid sm:grid-cols-2 gap-3">
            <?php foreach ($__tools as $slug => $t): if ($slug === $toolSlug) continue; ?>
            <a href="<?php echo $__base . $slug; ?>" class="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-primary hover:bg-gray-50 transition">
                <img src="<?php echo $__base; ?>assets/images/products/<?php echo e($t['poster']); ?>" alt="<?php echo e($t['appName']); ?> preview" width="48" height="48" loading="lazy" class="w-12 h-12 object-contain">
                <span class="font-semibold text-secondary text-sm"><?php echo e($t['appName']); ?></span>
            </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<?php include __DIR__ . '/footer.php'; ?>

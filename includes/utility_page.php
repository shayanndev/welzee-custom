<?php
// includes/utility_page.php
// Renders one free browser tool page (image, logo and embroidery tools). The page file sets $toolSlug
// and includes this. Texts: includes/utility_tools.php. Tool UI: includes/toolkit/<slug>.php.
// Tool script: assets/js/toolkit/<slug>.js. Everything runs in the visitor's browser.
require_once __DIR__ . '/../config/bootstrap.php';

$__utools = require __DIR__ . '/utility_tools.php';
if (!isset($toolSlug, $__utools[$toolSlug])) {
    http_response_code(404);
    include __DIR__ . '/../404.php';
    exit;
}
$tool = $__utools[$toolSlug];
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
            'applicationCategory' => $tool['appCategory'] ?? 'MultimediaApplication',
            'operatingSystem' => 'Any (web browser)',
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
    <link rel="stylesheet" href="' . $__base . 'assets/css/toolkit.css?v=' . @filemtime(__DIR__ . '/../assets/css/toolkit.css') . '">' . ($tool['extraHead'] ?? '');
include __DIR__ . '/header.php';

// Related tools: the other browser tools first, then the 3D mockup generators
$__related = [];
foreach ($__utools as $slug => $t) {
    if ($slug !== $toolSlug) $__related[$slug] = ['name' => $t['appName'], 'icon' => $t['icon']];
}
$__mock = require __DIR__ . '/tool_pages.php';
foreach (['3d-mockup-generator', 't-shirt-mockup-generator', 'hoodie-mockup-generator'] as $slug) {
    if (isset($__mock[$slug])) $__related[$slug] = ['name' => $__mock[$slug]['appName'], 'icon' => 'fa-cube'];
}
?>

<section class="bg-secondary text-white">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 text-center">
        <nav class="text-xs text-gray-400 mb-4" aria-label="Breadcrumb">
            <a href="<?php echo $__base; ?>" class="hover:text-white">Home</a> /
            <a href="<?php echo $__base; ?>free-tools" class="hover:text-white">Free tools</a> /
            <span class="text-gray-300"><?php echo e($tool['appName']); ?></span>
        </nav>
        <h1 class="text-3xl md:text-4xl font-extrabold tracking-tight mb-3"><?php echo e($tool['h1']); ?></h1>
        <p class="text-gray-300 max-w-2xl mx-auto"><?php echo e($tool['lead']); ?></p>
        <p class="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-gray-300">
            <span><i class="fa-solid fa-check text-primary mr-1"></i> Free</span>
            <span><i class="fa-solid fa-lock text-primary mr-1"></i> Your files stay on your device</span>
            <span><i class="fa-solid fa-user-slash text-primary mr-1"></i> No sign-up</span>
        </p>
    </div>
</section>

<section class="bg-gray-50">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 pb-4">
        <div class="tk-card p-4 sm:p-6" id="toolApp">
            <?php include __DIR__ . '/toolkit/' . $toolSlug . '.php'; ?>
        </div>
    </div>
</section>

<section class="bg-gray-50">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 class="text-2xl md:text-3xl font-extrabold text-secondary tracking-tight mb-4"><?php echo e($tool['introTitle']); ?></h2>
        <?php foreach ($tool['intro'] as $p): ?>
        <p class="text-gray-700 leading-relaxed mb-4"><?php echo $p; ?></p>
        <?php endforeach; ?>

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-10 mb-4"><?php echo e($tool['stepsTitle']); ?></h2>
        <ol class="space-y-3">
            <?php foreach ($tool['steps'] as $i => $step): ?>
            <li class="flex gap-3">
                <span class="flex-shrink-0 w-7 h-7 rounded-full bg-secondary text-white text-sm font-bold flex items-center justify-center"><?php echo $i + 1; ?></span>
                <span class="text-gray-700 leading-relaxed pt-0.5"><?php echo $step; ?></span>
            </li>
            <?php endforeach; ?>
        </ol>

        <?php if (!empty($tool['tips'])): ?>
        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-10 mb-4"><?php echo e($tool['tipsTitle']); ?></h2>
        <ul class="list-disc pl-5 space-y-2 text-gray-700 leading-relaxed">
            <?php foreach ($tool['tips'] as $tip): ?>
            <li><?php echo $tip; ?></li>
            <?php endforeach; ?>
        </ul>
        <?php endif; ?>

        <div class="mt-10 p-6 rounded-2xl bg-white border border-gray-200">
            <h2 class="text-lg font-bold text-secondary mb-2"><?php echo e($tool['ctaTitle'] ?? 'Need it on real clothing?'); ?></h2>
            <p class="text-gray-700 text-sm leading-relaxed mb-4"><?php echo $tool['ctaText'] ?? 'Welzee embroiders and prints T-shirts, polos, hoodies, caps and bags in Karachi and ships across Pakistan and to the USA. Design your garment in 3D and request a quote.'; ?></p>
            <a href="<?php echo $__base; ?>custom_order_3d" class="inline-flex items-center gap-2 bg-primary text-white font-bold py-2.5 px-5 rounded-xl hover:bg-primary-dark transition text-sm">
                <i class="fa-solid fa-cube"></i> Open the 3D customizer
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

        <h2 class="text-xl md:text-2xl font-bold text-secondary mt-12 mb-4">More free tools</h2>
        <div class="grid sm:grid-cols-2 gap-3">
            <?php foreach ($__related as $slug => $r): ?>
            <a href="<?php echo $__base . $slug; ?>" class="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white hover:border-primary transition">
                <span class="w-9 h-9 rounded-lg bg-gray-100 text-secondary flex items-center justify-center flex-shrink-0"><i class="fa-solid <?php echo e($r['icon']); ?>"></i></span>
                <span class="font-semibold text-secondary text-sm"><?php echo e($r['name']); ?></span>
            </a>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<script src="<?php echo $__base; ?>assets/js/toolkit/common.js?v=<?php echo @filemtime(__DIR__ . '/../assets/js/toolkit/common.js'); ?>"></script>
<script src="<?php echo $__base; ?>assets/js/toolkit/<?php echo e($toolSlug); ?>.js?v=<?php echo @filemtime(__DIR__ . '/../assets/js/toolkit/' . $toolSlug . '.js'); ?>"></script>

<?php include __DIR__ . '/footer.php'; ?>

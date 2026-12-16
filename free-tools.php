<?php
// free-tools.php: hub page listing Welzee's free design tools.
require_once __DIR__ . '/config/bootstrap.php';
$__tools = require __DIR__ . '/includes/tool_pages.php';
$__utools = require __DIR__ . '/includes/utility_tools.php';
$__groups = [
    'embroidery' => ['title' => 'Embroidery & logo tools', 'text' => 'Plan stitches, sizes and thread colours before you order.', 'tone' => 'bg-emerald-50 text-emerald-700'],
    'print' => ['title' => 'Print size & resolution', 'text' => 'Make sure your artwork prints sharp at the size you need.', 'tone' => 'bg-sky-50 text-sky-700'],
    'image' => ['title' => 'Image tools', 'text' => 'Prepare logos and photos: background, size, format and weight.', 'tone' => 'bg-violet-50 text-violet-700'],
];
$__badges = ['background-remover' => 'AI', 'monogram-maker' => '3D preview', 'embroidery-stitch-count-calculator' => 'Popular'];
$__count = count($__tools) + count($__utools);
$__groupCount = [];
foreach ($__utools as $t) { $__groupCount[$t['group']] = ($__groupCount[$t['group']] ?? 0) + 1; }
$__base = app_base_url();

$pageTitle = 'Free Apparel Design, Embroidery & Image Tools | Welzee';
$pageDescription = 'Free online tools from Welzee: 3D mockup generators, AI background remover, embroidery stitch calculator, monogram maker, DPI checker, image tools and more.';

$__items = [];
$__pos = 1;
foreach ($__tools as $slug => $t) {
    $__items[] = ['@type' => 'ListItem', 'position' => $__pos++, 'name' => $t['appName'], 'url' => 'https://welzee.com/' . $slug];
}
foreach ($__utools as $slug => $t) {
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
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 text-center">
        <p class="text-xs font-bold tracking-widest uppercase text-primary mb-3">Free tools &middot; No sign-up</p>
        <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">Free Apparel Design Tools</h1>
        <p class="text-gray-300 max-w-2xl mx-auto md:text-lg">3D mockups, embroidery planning and logo preparation, made by a real embroidery and print workshop. Everything runs in your browser.</p>
        <div class="max-w-xl mx-auto mt-7 relative">
            <i class="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true"></i>
            <input id="toolSearch" type="search" placeholder="Search tools, e.g. stitch, background, resize" aria-label="Search tools"
                class="w-full rounded-xl bg-white text-secondary placeholder-gray-500 pl-11 pr-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
        </div>
        <ul class="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-gray-300">
            <li><i class="fa-solid fa-toolbox text-primary mr-1.5" aria-hidden="true"></i><?php echo $__count; ?> free tools</li>
            <li><i class="fa-solid fa-lock text-primary mr-1.5" aria-hidden="true"></i>Files stay on your device</li>
            <li><i class="fa-solid fa-ban text-primary mr-1.5" aria-hidden="true"></i>No watermark, no account</li>
        </ul>
    </div>
</section>

<nav class="sticky top-20 z-30 bg-white/95 backdrop-blur border-b border-gray-200" aria-label="Tool categories">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 overflow-x-auto py-3 text-sm">
        <a href="#mockups" class="flex-shrink-0 px-3.5 py-1.5 rounded-full border border-gray-200 text-secondary font-semibold hover:border-primary hover:text-primary transition">3D mockups <span class="text-gray-500 font-normal"><?php echo count($__tools); ?></span></a>
        <?php foreach ($__groups as $gKey => $g): ?>
        <a href="#<?php echo $gKey; ?>" class="flex-shrink-0 px-3.5 py-1.5 rounded-full border border-gray-200 text-secondary font-semibold hover:border-primary hover:text-primary transition"><?php echo e($g['title']); ?> <span class="text-gray-500 font-normal"><?php echo $__groupCount[$gKey] ?? 0; ?></span></a>
        <?php endforeach; ?>
    </div>
</nav>

<section class="bg-gray-50">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p id="toolEmpty" class="hidden text-center text-gray-600 py-10">No tool matches your search. Try another word, or <a href="<?php echo $__base; ?>contact" class="text-primary font-semibold underline">tell us what you need</a>.</p>

        <div class="tool-group scroll-mt-36" id="mockups">
            <div class="flex items-end justify-between gap-4 mb-5">
                <div>
                    <h2 class="text-2xl font-bold text-secondary">3D mockup generators</h2>
                    <p class="text-sm text-gray-600 mt-1">Put your logo on a real 3D garment and download a high-resolution PNG.</p>
                </div>
            </div>
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <?php foreach ($__tools as $slug => $t): ?>
                <a href="<?php echo $__base . $slug; ?>" data-search="<?php echo e(strtolower($t['appName'] . ' mockup 3d ' . $t['description'])); ?>" class="tool-card group bg-white rounded-2xl border border-gray-200 p-4 hover:border-primary hover:shadow-md transition flex flex-col">
                    <div class="h-28 sm:h-32 flex items-center justify-center bg-gray-50 rounded-xl mb-3">
                        <img src="<?php echo $__base; ?>assets/images/products/<?php echo e($t['poster']); ?>" alt="<?php echo e($t['appName']); ?> preview" width="128" height="128" loading="lazy" class="max-h-24 sm:max-h-28 w-auto object-contain group-hover:scale-105 transition">
                    </div>
                    <h3 class="font-bold text-secondary text-sm sm:text-base leading-snug"><?php echo e($t['appName']); ?></h3>
                    <p class="hidden sm:block text-xs text-gray-600 leading-relaxed mt-1"><span class="line-clamp-2"><?php echo e($t['description']); ?></span></p>
                </a>
                <?php endforeach; ?>
            </div>
        </div>

        <?php foreach ($__groups as $gKey => $g): ?>
        <div class="tool-group scroll-mt-36 mt-14" id="<?php echo $gKey; ?>">
            <h2 class="text-2xl font-bold text-secondary"><?php echo e($g['title']); ?></h2>
            <p class="text-sm text-gray-600 mt-1 mb-5"><?php echo e($g['text']); ?></p>
            <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <?php foreach ($__utools as $slug => $t): if (($t['group'] ?? '') !== $gKey) continue; ?>
                <a href="<?php echo $__base . $slug; ?>" data-search="<?php echo e(strtolower($t['appName'] . ' ' . $t['description'])); ?>" class="tool-card group bg-white rounded-2xl border border-gray-200 p-5 hover:border-primary hover:shadow-md transition flex gap-4">
                    <span class="w-11 h-11 rounded-xl <?php echo $g['tone']; ?> flex items-center justify-center flex-shrink-0"><i class="fa-solid <?php echo e($t['icon']); ?>" aria-hidden="true"></i></span>
                    <span class="min-w-0 flex-1">
                        <span class="flex items-center gap-2 flex-wrap">
                            <span class="font-bold text-secondary leading-snug"><?php echo e($t['appName']); ?></span>
                            <?php if (isset($__badges[$slug])): ?><span class="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-secondary text-white"><?php echo e($__badges[$slug]); ?></span><?php endif; ?>
                        </span>
                        <span class="text-sm text-gray-600 leading-relaxed mt-1 line-clamp-2"><?php echo e($t['lead']); ?></span>
                        <span class="inline-flex items-center gap-1 mt-2 text-xs font-bold text-primary">Open tool <i class="fa-solid fa-arrow-right text-[10px] group-hover:translate-x-0.5 transition" aria-hidden="true"></i></span>
                    </span>
                </a>
                <?php endforeach; ?>
            </div>
        </div>
        <?php endforeach; ?>

        <div class="grid md:grid-cols-3 gap-4 mt-16">
            <div class="bg-white rounded-2xl border border-gray-200 p-5">
                <i class="fa-solid fa-shield-halved text-primary text-lg" aria-hidden="true"></i>
                <h3 class="font-bold text-secondary mt-2">Private by design</h3>
                <p class="text-sm text-gray-600 mt-1 leading-relaxed">The tools run inside your browser. Your logos and photos are not uploaded to any server.</p>
            </div>
            <div class="bg-white rounded-2xl border border-gray-200 p-5">
                <i class="fa-solid fa-gift text-primary text-lg" aria-hidden="true"></i>
                <h3 class="font-bold text-secondary mt-2">Free, really</h3>
                <p class="text-sm text-gray-600 mt-1 leading-relaxed">No account, no watermark and no download limit. Use them as often as you like.</p>
            </div>
            <div class="bg-white rounded-2xl border border-gray-200 p-5">
                <i class="fa-solid fa-industry text-primary text-lg" aria-hidden="true"></i>
                <h3 class="font-bold text-secondary mt-2">Made by a workshop</h3>
                <p class="text-sm text-gray-600 mt-1 leading-relaxed">Built by Welzee, an embroidery and print workshop in Karachi, from what our customers ask us every day.</p>
            </div>
        </div>

        <div class="mt-6 rounded-2xl bg-secondary text-white p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5 justify-between">
            <div>
                <h2 class="text-xl md:text-2xl font-bold">Ready to make it real?</h2>
                <p class="text-gray-300 text-sm mt-1">Design your garment and request a quote. Embroidery and print, delivered across Pakistan and to the USA.</p>
            </div>
            <div class="flex flex-wrap gap-3 flex-shrink-0">
                <a href="<?php echo $__base; ?>custom_order_3d" class="inline-flex items-center gap-2 bg-primary text-white font-bold py-2.5 px-5 rounded-xl hover:bg-primary-dark transition text-sm"><i class="fa-solid fa-cube" aria-hidden="true"></i> 3D customizer</a>
                <a href="<?php echo $__base; ?>custom_order" class="inline-flex items-center gap-2 bg-white/10 text-white font-bold py-2.5 px-5 rounded-xl hover:bg-white/20 transition text-sm"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Classic designer</a>
            </div>
        </div>
    </div>
</section>

<script>
(function () {
    var input = document.getElementById('toolSearch');
    if (!input) return;
    var cards = [].slice.call(document.querySelectorAll('.tool-card'));
    var groups = [].slice.call(document.querySelectorAll('.tool-group'));
    input.addEventListener('input', function () {
        var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
        cards.forEach(function (c) {
            var text = c.getAttribute('data-search') || '';
            c.classList.toggle('hidden', !words.every(function (w) { return text.indexOf(w) !== -1; }));
        });
        var any = false;
        groups.forEach(function (g) {
            var visible = g.querySelectorAll('.tool-card:not(.hidden)').length > 0;
            g.classList.toggle('hidden', !visible);
            if (visible) any = true;
        });
        document.getElementById('toolEmpty').classList.toggle('hidden', any);
    });
})();
</script>

<?php include __DIR__ . '/includes/footer.php'; ?>

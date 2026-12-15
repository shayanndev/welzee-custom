<?php
// includes/header.php
// Shared head/navigation. Base URL, error handling, timezone etc. come from config/bootstrap.php
require_once __DIR__ . '/../config/bootstrap.php';
$base_url = app_base_url();

// Active-tab helper (extensionless)
$currentPage = basename($_SERVER['PHP_SELF'], '.php');
if ($currentPage == 'index') $currentPage = '';

// Canonical URL (real pages only; never for error responses)
if (!isset($canonicalUrl) || empty($canonicalUrl)) {
    $canonicalUrl = '';
    if (http_response_code() === 200) {
        $__path = (string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        $__basePath = (string)parse_url($base_url, PHP_URL_PATH);
        if ($__basePath !== '' && strpos($__path, $__basePath) === 0) {
            $__path = substr($__path, strlen($__basePath));
        }
        $__path = preg_replace('#(^|/)index(\.php)?$#', '$1', ltrim($__path, '/'));
        $__path = preg_replace('#\.php$#', '', $__path);
        $canonicalUrl = $base_url . $__path;
    }
}
?>
<?php
// Resolve title, description, and social metadata
$defaultTitle = 'Custom Embroidery & Printing Services | Welzee';
$defaultDescription = 'Welzee offers custom embroidery, garment printing, and personalized apparel for customers in Pakistan and the USA. Customize T-shirts, polos, hoodies, and caps.';
$defaultOgImage = $base_url . 'assets/images/og-image.jpg';

$resolvedTitle = $pageTitle ?? $defaultTitle;
if (isset($extraHead) && preg_match('#<title>(.*?)</title>#i', $extraHead, $matches)) {
    $resolvedTitle = $matches[1];
}

$resolvedDescription = $pageDescription ?? $defaultDescription;
if (isset($extraHead) && preg_match('#<meta\s+name=["\']description["\']\s+content=["\'](.*?)["\']#i', $extraHead, $matches)) {
    $resolvedDescription = $matches[1];
}

$resolvedOgType = $pageOgType ?? 'website';
$resolvedOgImage = $pageOgImage ?? $defaultOgImage;
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo e($resolvedTitle); ?></title>
    <meta name="description" content="<?php echo e($resolvedDescription); ?>">
    <?php if ($canonicalUrl !== ''): ?>
    <link rel="canonical" href="<?php echo e($canonicalUrl); ?>">
    <?php endif; ?>

    <!-- Open Graph / Social Media -->
    <meta property="og:site_name" content="Welzee">
    <meta property="og:type" content="<?php echo e($resolvedOgType); ?>">
    <meta property="og:title" content="<?php echo e($resolvedTitle); ?>">
    <meta property="og:description" content="<?php echo e($resolvedDescription); ?>">
    <?php if ($canonicalUrl !== ''): ?>
    <meta property="og:url" content="<?php echo e($canonicalUrl); ?>">
    <?php endif; ?>
    <meta property="og:image" content="<?php echo e($resolvedOgImage); ?>">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:locale" content="en_US">

    <!-- Twitter Cards -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?php echo e($resolvedTitle); ?>">
    <meta name="twitter:description" content="<?php echo e($resolvedDescription); ?>">
    <meta name="twitter:image" content="<?php echo e($resolvedOgImage); ?>">

    <!-- Multi-size Favicons & Touch Icons -->
    <link rel="icon" type="image/x-icon" href="<?php echo $base_url; ?>favicon.ico">
    <link rel="icon" type="image/png" sizes="32x32" href="<?php echo $base_url; ?>assets/images/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="<?php echo $base_url; ?>assets/images/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="<?php echo $base_url; ?>apple-touch-icon.png">

    <?php
    // Google Analytics 4 (live site only). Consent mode: EEA/UK/CH visitors are not measured until they
    // accept; elsewhere measurement is on unless the visitor declines. Ad storage stays off everywhere.
    $__gaId = 'G-2H6VZFQW8W';
    $__gaOn = in_array(strtolower($_SERVER['HTTP_HOST'] ?? ''), ['welzee.com', 'www.welzee.com'], true);
    ?>
    <?php if ($__gaOn): ?>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
        gtag('consent', 'default', { analytics_storage: 'denied', region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'] });
        try { var __c = localStorage.getItem('welzee_consent'); if (__c === 'granted' || __c === 'denied') gtag('consent', 'update', { analytics_storage: __c }); } catch (e) {}
        gtag('js', new Date());
        gtag('config', '<?php echo $__gaId; ?>');
    </script>
    <script async src="https://www.googletagmanager.com/gtag/js?id=<?php echo $__gaId; ?>"></script>
    <?php endif; ?>

    <!-- Schema.org JSON-LD Structured Data -->
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": "https://welzee.com/#organization",
          "name": "Welzee",
          "alternateName": "Welzee Embroidery & Print",
          "description": "Custom embroidery, garment printing and logo digitizing for T-shirts, polo shirts, hoodies, caps and more. Made in Karachi, Pakistan; shipped across Pakistan and to the United States.",
          "url": "https://welzee.com/",
          "sameAs": [
            "https://www.facebook.com/welzeeleather",
            "https://www.instagram.com/welzeeleather.pk",
            "https://www.pinterest.com/welzeeleather"
          ],
          "knowsAbout": ["Custom embroidery", "Embroidery digitizing", "DTG printing", "DTF printing", "Screen printing", "Custom apparel", "Corporate uniforms"],
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "customer service",
            "email": "info@welzee.com",
            "telephone": "+92 320 5993161",
            "availableLanguage": ["English", "Urdu"],
            "areaServed": ["PK", "US"]
          },
          "logo": {
            "@type": "ImageObject",
            "@id": "https://welzee.com/#logo",
            "url": "https://welzee.com/assets/images/favicon.png",
            "caption": "Welzee"
          },
          "email": "info@welzee.com",
          "telephone": "+92 320 5993161",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Karachi",
            "addressCountry": "PK"
          },
          "areaServed": [
            { "@type": "Country", "name": "Pakistan" },
            { "@type": "Country", "name": "United States" }
          ]
        },
        {
          "@type": "WebSite",
          "@id": "https://welzee.com/#website",
          "url": "https://welzee.com/",
          "name": "Welzee",
          "description": "Custom embroidery and garment printing in Pakistan and USA",
          "publisher": { "@id": "https://welzee.com/#organization" },
          "inLanguage": "en"
        }
      ]
    }
    </script>
    <?php if (isset($pageJsonLd) && !empty($pageJsonLd)): ?>
    <script type="application/ld+json">
    <?php echo is_string($pageJsonLd) ? $pageJsonLd : json_encode($pageJsonLd, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT); ?>
    </script>
    <?php endif; ?>

    <?php
    // Tailwind: prebuilt file (tools/tailwind, `npm run build`). On localhost only, ?tw=cdn loads the
    // old CDN script so the two can be compared side by side.
    $__twCdn = (($_GET['tw'] ?? '') === 'cdn') && in_array($_SERVER['HTTP_HOST'] ?? '', ['localhost', '127.0.0.1'], true);
    $__twFile = __DIR__ . '/../assets/css/tailwind.css';
    ?>
    <?php if ($__twCdn): ?>
    <script src="https://cdn.tailwindcss.com/3.4.17"></script>
    <?php endif; ?>
    <!-- Google Fonts + FontAwesome: loaded without blocking the first paint -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" media="print" onload="this.media='all'">
    <!-- Keep icon space reserved until the icon font arrives (no layout jump) -->
    <style id="faReserve">i.fa-solid,i.fa-regular,i.fa-brands,i.fas,i.far,i.fab{display:inline-block;width:1em;height:1em}</style>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" media="print" onload="this.media='all';var r=document.getElementById('faReserve');if(r)r.remove();">
    <noscript>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    </noscript>
    
    <!-- Custom Theme CSS -->
    <link rel="stylesheet" href="<?php echo $base_url; ?>assets/css/style.css">
    
    <!-- CSS Theme Variables & Fallbacks -->
    <style>
        :root {
            --color-primary: #22c55e;
            --color-primary-dark: #16a34a;
            --color-primary-light: #dcfce7;
            --color-secondary: #0f172a;
            --color-secondary-light: #1e293b;
            --color-secondary-dark: #090d16;
            --bg-body: #f8fafc;
            --bg-white: #ffffff;
        }
        body {
            background-color: var(--bg-body);
        }
    </style>

    <?php if ($__twCdn): ?>
    <!-- Dynamic Tailwind config based on CSS Variables with fallbacks -->
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: { sans: ['Inter', 'sans-serif'] },
                    colors: {
                        primary: 'var(--color-primary, #22c55e)',
                        'primary-dark': 'var(--color-primary-dark, #16a34a)',
                        'primary-light': 'var(--color-primary-light, #dcfce7)',
                        secondary: 'var(--color-secondary, #0f172a)',
                        'secondary-light': 'var(--color-secondary-light, #1e293b)',
                        'secondary-dark': 'var(--color-secondary-dark, #090d16)',
                        brand: {
                            50: 'var(--color-primary-light, #dcfce7)',
                            100: 'var(--color-primary-light, #dcfce7)',
                            500: 'var(--color-primary, #22c55e)',
                            600: 'var(--color-primary-dark, #16a34a)',
                            700: 'var(--color-primary-dark, #16a34a)'
                        }
                    }
                }
            }
        }
    </script>
    <?php endif; ?>
    
    <!-- Extra head elements explicitly passed from the invoking page -->
    <?php if (isset($extraHead)) echo $extraHead; ?>

    <?php if (!$__twCdn): ?>
    <!-- Tailwind CSS (prebuilt; placed last in the styles, like the old CDN script) -->
    <link rel="stylesheet" href="<?php echo $base_url; ?>assets/css/tailwind.css?v=<?php echo is_file($__twFile) ? filemtime($__twFile) : '1'; ?>">
    <?php endif; ?>

    <!-- Global Currency State & Locater -->
    <script>
        window.Welzee = window.Welzee || {};
        window.Eilotu = window.Welzee; // Compatibility alias
        
        function initializeCurrency() {
            // 1. Check explicit URL parameter (?currency=PKR or ?currency=USD) - essential for GMC landing pages
            const urlParams = new URLSearchParams(window.location.search);
            const queryCur = (urlParams.get('currency') || urlParams.get('cur') || '').toUpperCase();
            
            let selectedCurrency = null;
            if (queryCur === 'PKR' || queryCur === 'USD') {
                selectedCurrency = queryCur;
                try { localStorage.setItem('welzee_currency', selectedCurrency); } catch(e){}
            }
            
            // 2. Check saved user preference
            if (!selectedCurrency) {
                try { selectedCurrency = localStorage.getItem('welzee_currency'); } catch(e){}
            }
            
            // 3. Fallback based on timezone (instant, offline, reliable)
            if (!selectedCurrency || (selectedCurrency !== 'PKR' && selectedCurrency !== 'USD')) {
                try {
                    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
                    selectedCurrency = (tz.includes('Karachi') || tz.includes('Pakistan')) ? 'PKR' : 'USD';
                } catch (e) {
                    selectedCurrency = 'PKR';
                }
                try { localStorage.setItem('welzee_currency', selectedCurrency); } catch(e){}
            }
            
            // Set global state
            window.Welzee.currency = selectedCurrency;
            window.Welzee.exchangeRate = 280; // Configurable indicative rate: 1 USD ~ 280 PKR
            
            // Update UI selector if present
            const selector = document.getElementById('currencySelector');
            if (selector) selector.value = selectedCurrency;

            document.dispatchEvent(new Event('CurrencyReady'));
        }

        function changeCurrency(newCurrency) {
            try { localStorage.setItem('welzee_currency', newCurrency); } catch(e){}
            window.Welzee.currency = newCurrency;
            document.dispatchEvent(new Event('CurrencyChanged'));
        }

        // Initialize immediately
        initializeCurrency();
    </script>
</head>
<body class="text-gray-800 antialiased min-h-screen flex flex-col bg-gray-50">

    <!-- Topbar (Contact / Info Strip) -->
    <div class="bg-secondary text-gray-300 text-xs py-2 px-4 sm:px-6 lg:px-8 flex justify-between items-center border-b border-white/10 z-50 relative">
        <div class="flex items-center gap-4">
            <span class="hidden sm:inline-block"><i class="fa-solid fa-location-dot text-primary mr-1"></i> Dispatched from Pakistan &bull; Nationwide & USA Delivery</span>
            <span class="inline-block sm:hidden"><i class="fa-solid fa-location-dot text-primary mr-1"></i> Dispatched from Pakistan</span>
        </div>
        <div class="flex items-center gap-4 font-medium">
            <!-- Currency Switcher -->
            <div class="flex items-center border-r border-gray-600 pr-4">
                <i class="fa-solid fa-earth-americas text-primary mr-2"></i>
                <select id="currencySelector" aria-label="Currency" onchange="changeCurrency(this.value)" class="bg-transparent text-gray-300 font-bold focus:outline-none cursor-pointer hover:text-white transition">
                    <option value="PKR" class="text-secondary">PKR (Rs)</option>
                    <option value="USD" class="text-secondary">USD ($)</option>
                </select>
            </div>
            <a href="tel:+923205993161" class="hover:text-primary transition"><i class="fa-solid fa-phone mr-1"></i> +92 320 5993161</a>
        </div>
    </div>

    <!-- Main Header / Navbar -->
    <header class="bg-white shadow-sm sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            
            <!-- Logo area -->
            <a href="<?php echo $base_url; ?>" class="flex items-center gap-3 group w-1/4">
                <div class="w-12 h-12 bg-primary text-white flex justify-center items-center rounded-xl shadow-lg shadow-primary/30 group-hover:bg-primary-dark transition duration-300">
                    <i class="fa-solid fa-shirt text-2xl"></i>
                </div>
                <div class="flex flex-col">
                    <span class="font-extrabold text-3xl tracking-tighter text-secondary leading-none">Welzee</span>
                    <span class="text-[10px] text-gray-500 font-bold tracking-widest uppercase mt-1">Embroidery & Print</span>
                </div>
            </a>
            
            <!-- Desktop Navigation (Centered) -->
            <nav class="hidden lg:flex flex-grow justify-center items-center gap-5 xl:gap-8 whitespace-nowrap text-[14px] xl:text-[15px] font-semibold text-secondary relative h-full">
                <a href="<?php echo $base_url; ?>" class="hover:text-primary transition flex items-center h-full <?php echo ($currentPage == '') ? 'text-primary border-b-2 border-primary' : ''; ?>">Home</a>
                <a href="<?php echo $base_url; ?>services" class="hover:text-primary transition flex items-center h-full <?php echo ($currentPage == 'services') ? 'text-primary border-b-2 border-primary' : ''; ?>">Services</a>
                <a href="<?php echo $base_url; ?>about" class="hover:text-primary transition flex items-center h-full <?php echo ($currentPage == 'about') ? 'text-primary border-b-2 border-primary' : ''; ?>">About Us</a>
                <?php
                // "Free Tools" menu: top tools + link to the hub. Active on the hub and on every tool page.
                $__navToolsActive = ($currentPage === 'free-tools') || isset($toolSlug);
                $__navTools = [
                    ['background-remover', 'fa-wand-magic-sparkles', 'Background Remover', 'AI cut-out, transparent PNG'],
                    ['3d-mockup-generator', 'fa-cube', '3D Mockup Generator', 'Your logo on a 3D garment'],
                    ['monogram-maker', 'fa-font', 'Monogram Maker', 'Initials ready for embroidery'],
                    ['embroidery-stitch-count-calculator', 'fa-calculator', 'Stitch Count Calculator', 'Estimate stitches and price'],
                    ['image-dpi-checker', 'fa-magnifying-glass', 'Image DPI Checker', 'Is your file sharp enough to print?'],
                ];
                ?>
                <div class="relative group h-full flex items-center">
                    <a href="<?php echo $base_url; ?>free-tools" class="hover:text-primary transition flex items-center gap-1.5 h-full <?php echo $__navToolsActive ? 'text-primary border-b-2 border-primary' : ''; ?>">Free Tools <i class="fa-solid fa-chevron-down text-[10px] opacity-60 transition group-hover:rotate-180"></i></a>
                    <div class="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-80 invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition duration-150 z-50">
                        <div class="bg-white rounded-xl shadow-xl border border-gray-100 p-2 text-left">
                            <?php foreach ($__navTools as $__t): ?>
                            <a href="<?php echo $base_url, $__t[0]; ?>" class="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-gray-50 transition">
                                <span class="w-9 h-9 shrink-0 rounded-lg bg-primary-light text-primary-dark flex items-center justify-center"><i class="fa-solid <?php echo $__t[1]; ?>"></i></span>
                                <span class="flex flex-col leading-tight">
                                    <span class="text-sm font-semibold text-secondary"><?php echo e($__t[2]); ?></span>
                                    <span class="text-xs font-normal text-gray-500 mt-0.5"><?php echo e($__t[3]); ?></span>
                                </span>
                            </a>
                            <?php endforeach; ?>
                            <a href="<?php echo $base_url; ?>free-tools" class="mt-1 flex items-center justify-between rounded-lg px-3 py-2.5 bg-gray-50 hover:bg-primary-light text-sm font-semibold text-secondary transition">
                                All free tools <i class="fa-solid fa-arrow-right text-xs text-primary-dark"></i>
                            </a>
                        </div>
                    </div>
                </div>
                <a href="<?php echo $base_url; ?>blog" class="hover:text-primary transition flex items-center h-full <?php echo ($currentPage == 'blog') ? 'text-primary border-b-2 border-primary' : ''; ?>">Blog</a>
                <a href="<?php echo $base_url; ?>contact" class="hover:text-primary transition flex items-center h-full <?php echo ($currentPage == 'contact') ? 'text-primary border-b-2 border-primary' : ''; ?>">Contact</a>
            </nav>

            <!-- Call to Action Container -->
            <div class="hidden lg:flex items-center justify-end w-1/4">
                <a href="<?php echo $base_url, welzee_customizer_href(); ?>" class="bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-full transition shadow-lg shadow-primary/30 flex items-center gap-2 transform hover:-translate-y-0.5">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> 
                    <span>Customizer</span>
                </a>
            </div>
            
            <!-- Mobile Menu Button -->
            <div class="flex items-center gap-4 lg:hidden">
                <a href="<?php echo $base_url, welzee_customizer_href(); ?>" class="bg-primary text-white px-3 py-1.5 rounded text-sm font-semibold shadow-md">
                    Design
                </a>
                <button class="text-secondary hover:text-primary transition text-2xl focus:outline-none" id="mobileMenuBtn" aria-label="Open menu" aria-controls="mobileMenu" aria-expanded="false">
                    <i class="fa-solid fa-bars"></i>
                </button>
            </div>
            
        </div>

        <!-- Mobile Navigation Menu (Hidden by default) -->
        <div class="lg:hidden hidden bg-white border-t border-gray-100 absolute w-full shadow-lg" id="mobileMenu">
            <div class="flex flex-col px-4 pt-2 pb-6 space-y-1">
                <a href="<?php echo $base_url; ?>" class="block px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">Home</a>
                <a href="<?php echo $base_url; ?>services" class="block px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">Services</a>
                <a href="<?php echo $base_url; ?>about" class="block px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">About Us</a>
                <a href="<?php echo $base_url; ?>free-tools" class="flex items-center justify-between px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">Free Tools <span class="text-[10px] font-bold uppercase tracking-wider bg-primary-light text-primary-dark rounded-full px-2 py-0.5">Free</span></a>
                <div class="grid grid-cols-2 gap-1 pl-3 pb-1">
                    <?php foreach (array_slice($__navTools, 0, 4) as $__t): ?>
                    <a href="<?php echo $base_url, $__t[0]; ?>" class="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-gray-50 hover:text-primary"><i class="fa-solid <?php echo $__t[1]; ?> text-primary text-xs w-4 text-center"></i><?php echo e($__t[2]); ?></a>
                    <?php endforeach; ?>
                </div>
                <a href="<?php echo $base_url; ?>blog" class="block px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">Blog</a>
                <a href="<?php echo $base_url; ?>contact" class="block px-3 py-3 rounded-md text-base font-medium text-secondary hover:bg-gray-50 hover:text-primary">Contact</a>
            </div>
        </div>
    </header>

    <script>
        // Simple Mobile Menu Toggle
        document.getElementById('mobileMenuBtn').addEventListener('click', function() {
            var menu = document.getElementById('mobileMenu');
            var open = menu.classList.toggle('hidden') === false;
            this.setAttribute('aria-expanded', open ? 'true' : 'false');
            this.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });
    </script>

    <!-- Main content begins after header (flex-grow pushes footer to bottom) -->
    <main class="flex-grow w-full">

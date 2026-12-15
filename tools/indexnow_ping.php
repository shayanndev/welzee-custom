<?php
// tools/indexnow_ping.php
// Tell IndexNow search engines (Bing, Yandex, Seznam, Naver...) that pages changed.
// Run AFTER a deploy, from the project folder:
//   php tools/indexnow_ping.php            -> sends every URL in the live sitemap
//   php tools/indexnow_ping.php URL [URL]  -> sends only these URLs
// The key file (<key>.txt) must be live in the site root first.
// This folder is not deployed.

$host = 'welzee.com';
$key  = 'f051603fa472406c0d761b3b6e2f35eb';
$keyLocation = "https://$host/$key.txt";

$urls = array_slice($argv, 1);
if (!$urls) {
    $xml = @file_get_contents("https://$host/sitemap.xml");
    if ($xml === false) { fwrite(STDERR, "Could not read the live sitemap.\n"); exit(1); }
    preg_match_all('#<loc>\s*([^<\s]+)\s*</loc>#', $xml, $m);
    $urls = $m[1];
}
$urls = array_values(array_filter($urls, fn($u) => parse_url($u, PHP_URL_HOST) === $host));
if (!$urls) { fwrite(STDERR, "No welzee.com URLs to send.\n"); exit(1); }

$body = json_encode(['host' => $host, 'key' => $key, 'keyLocation' => $keyLocation, 'urlList' => $urls], JSON_UNESCAPED_SLASHES);
$ctx = stream_context_create(['http' => [
    'method' => 'POST',
    'header' => "Content-Type: application/json; charset=utf-8\r\n",
    'content' => $body,
    'timeout' => 30,
    'ignore_errors' => true,
]]);
$res = @file_get_contents('https://api.indexnow.org/indexnow', false, $ctx);
$status = $http_response_header[0] ?? 'no response';
echo "Sent " . count($urls) . " URL(s). Reply: $status\n";
// 200 or 202 = accepted. 403 = key file not found live yet. 422 = URL/host mismatch.
if ($res) echo $res . "\n";

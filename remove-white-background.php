<?php
// remove-white-background.php: old address of the background remover (Dec 2026). Permanent redirect, keep it.
require_once __DIR__ . '/config/bootstrap.php';
header('Location: ' . app_base_url() . 'background-remover', true, 301);
exit;

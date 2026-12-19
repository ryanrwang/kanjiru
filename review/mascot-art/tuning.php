<?php
/*
 * Dev-only: loads and saves the drawn Daruma's tuning in tuning.json, beside
 * this file, from the editor on review/mascot.html ("Tune").
 *
 * Runs only under PHP's built-in server (php -S), never on the live site,
 * and deploy.yml leaves the whole review/ folder out as well.
 *
 * GET  → the saved tuning (or an empty one)
 * POST → { "<part>": { x, y, s, r, z, over? }, ... }
 */
if (PHP_SAPI !== 'cli-server') {
    http_response_code(404);
    exit;
}

$file = __DIR__ . '/tuning.json';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo is_file($file) ? file_get_contents($file) : '{}';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo '{"error":"GET or POST only"}';
    exit;
}

$body = file_get_contents('php://input');
if (strlen($body) > 200000) {
    http_response_code(413);
    echo '{"error":"Too big"}';
    exit;
}

$data = json_decode($body, true);
if (!is_array($data)) {
    http_response_code(400);
    echo '{"error":"Expected an object"}';
    exit;
}

// Keep only part names and numbers, so a bad request can't write junk.
$out = [];
foreach ($data as $key => $t) {
    if (!is_string($key) || !preg_match('/^[a-z]+(\.[a-z]+){0,2}$/', $key) || !is_array($t)) {
        continue;
    }
    $clean = [];
    foreach (['x', 'y', 's', 'r', 'z'] as $k) {
        if (isset($t[$k]) && is_numeric($t[$k])) {
            $clean[$k] = round((float) $t[$k], 2);
        }
    }
    if (isset($t['over']) && is_bool($t['over'])) {
        $clean['over'] = $t['over'];
    }
    if ($clean) {
        $out[$key] = $clean;
    }
}
ksort($out);

if (file_put_contents($file, json_encode((object) $out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n") === false) {
    http_response_code(500);
    echo '{"error":"Could not write tuning.json"}';
    exit;
}
echo json_encode(['saved' => count($out)]);

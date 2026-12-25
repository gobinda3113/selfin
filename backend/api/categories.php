<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();
ensure_default_categories($pdo, $uid);

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $stmt = $pdo->prepare('SELECT id, name, type, color FROM categories WHERE user_id = ? ORDER BY type, name');
    $stmt->execute([$uid]);
    $rows = array_map(function ($r) {
      $r['id'] = (int)$r['id'];
      return $r;
    }, $stmt->fetchAll());
    json_out(['success' => true, 'categories' => $rows]);

  case 'POST':
  case 'DELETE':
    json_out(['success' => false, 'message' => 'Only built-in categories are supported. Custom category creation is disabled.'], 403);
}

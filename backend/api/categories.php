<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();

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
    $b = json_body();
    $name = trim($b['name'] ?? '');
    $type = ($b['type'] ?? '') === 'income' ? 'income' : 'expense';
    $color = preg_match('/^#[0-9a-fA-F]{6}$/', $b['color'] ?? '') ? $b['color'] : '#6366f1';
    if ($name === '' || mb_strlen($name) > 100) {
      json_out(['success' => false, 'message' => 'Valid category name (1-100 chars) required'], 422);
    }
    $stmt = $pdo->prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)');
    $stmt->execute([$uid, $name, $type, $color]);
    json_out(['success' => true, 'id' => (int)$pdo->lastInsertId()]);

  case 'DELETE':
    $id = (int)($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $uid]);
    json_out(['success' => true]);
}

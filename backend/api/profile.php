<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();

switch ($_SERVER['REQUEST_METHOD']) {
  case 'GET':
    $user = get_user_profile_data($pdo, $uid);
    json_out(['success' => true, 'user' => $user]);

  case 'POST':
  case 'PUT':
    json_out(['success' => false, 'message' => 'Profile is read-only. Editing profile details is disabled.'], 403);

  default:
    json_out(['success' => false, 'message' => 'Method not allowed'], 405);
}

<?php
require_once __DIR__ . '/../config/bootstrap.php';
$uid = require_login();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  json_out(['success' => false, 'message' => 'POST required'], 405);
}
if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
  json_out(['success' => false, 'message' => 'No CSV file uploaded'], 422);
}
$file = $_FILES['file'];
if ($file['size'] > 2 * 1024 * 1024) {
  json_out(['success' => false, 'message' => 'CSV exceeds 2 MB limit'], 422);
}
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if ($ext !== 'csv') {
  json_out(['success' => false, 'message' => 'Only CSV files allowed'], 422);
}
// Custom default date for rows without date (user may pick)
$customDefaultDate = trim($_POST['default_date'] ?? '');
if ($customDefaultDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $customDefaultDate)) {
  $fallbackDate = $customDefaultDate;
} else if ($customDefaultDate !== '') {
  $ts = strtotime($customDefaultDate);
  $fallbackDate = $ts ? date('Y-m-d', $ts) : date('Y-m-d');
} else {
  $fallbackDate = date('Y-m-d');
}

// Load accounts and categories for mapping
$stmt = $pdo->prepare('SELECT id, name FROM accounts WHERE user_id = ?');
$stmt->execute([$uid]);
$accMap = [];
foreach ($stmt->fetchAll() as $r) {
  $accMap[strtolower(trim($r['name']))] = (int)$r['id'];
}
$accIds = array_values($accMap);
$defaultAcc = $accIds[0] ?? null;
if (!$defaultAcc) {
  json_out(['success' => false, 'message' => 'No account found. Create an account first.'], 422);
}

$stmt = $pdo->prepare('SELECT id, name, type FROM categories WHERE user_id = ?');
$stmt->execute([$uid]);
$catMap = [];
foreach ($stmt->fetchAll() as $r) {
  $key = strtolower(trim($r['name'])) . '|' . $r['type'];
  $catMap[$key] = (int)$r['id'];
  // also map by name alone as fallback
  if (!isset($catMap[strtolower(trim($r['name']))])) {
    $catMap[strtolower(trim($r['name']))] = (int)$r['id'];
  }
}

$handle = fopen($file['tmp_name'], 'r');
if (!$handle) {
  json_out(['success' => false, 'message' => 'Could not read CSV'], 500);
}
// Strip BOM if present
$first = fgets($handle);
if ($first === false) {
  fclose($handle);
  json_out(['success' => false, 'message' => 'Empty CSV'], 422);
}
if (substr($first, 0, 3) === "\xEF\xBB\xBF") {
  $first = substr($first, 3);
}
$header = str_getcsv($first);
$header = array_map(function($h){ return strtolower(trim($h)); }, $header);
// Normalize header: remove "(Rs)" etc
$header = array_map(function($h){
  $h = preg_replace('/\s*\(.*\)/', '', $h);
  $h = trim($h);
  return $h;
}, $header);

// Map column indices
$cols = ['date'=>-1, 'type'=>-1, 'category'=>-1, 'account'=>-1, 'amount'=>-1, 'description'=>-1];
foreach ($header as $i => $h) {
  if (in_array($h, ['date','transaction_date','transaction date'])) $cols['date'] = $i;
  else if (in_array($h, ['type'])) $cols['type'] = $i;
  else if (in_array($h, ['category','category_name'])) $cols['category'] = $i;
  else if (in_array($h, ['account','account_name'])) $cols['account'] = $i;
  else if (in_array($h, ['amount','amount (rs)','amount rs','total'])) $cols['amount'] = $i;
  else if (in_array($h, ['description','desc','note','merchant','details'])) $cols['description'] = $i;
}
// If header doesn't look like header, treat first row as data
$hasHeader = ($cols['date'] !== -1 || $cols['amount'] !== -1);
$rows = [];
if (!$hasHeader) {
  // No header, assume order: Date, Type, Category, Account, Amount, Description (export order)
  $cols = ['date'=>0, 'type'=>1, 'category'=>2, 'account'=>3, 'amount'=>4, 'description'=>5];
  $rows[] = str_getcsv($first);
} else {
  // check required cols
  if ($cols['amount'] === -1) {
    fclose($handle);
    json_out(['success' => false, 'message' => 'CSV missing Amount column'], 422);
  }
}
// Read remaining
while (($data = fgetcsv($handle)) !== false) {
  // skip empty lines
  if (count($data) === 1 && trim($data[0]) === '') continue;
  $rows[] = $data;
}
fclose($handle);

$imported = 0;
$skipped = 0;
$errors = [];

foreach ($rows as $idx => $row) {
  $line = $idx + ($hasHeader ? 2 : 1);
  // helper to get col
  $get = function($key) use ($row, $cols) {
    $i = $cols[$key];
    if ($i === -1 || $i >= count($row)) return '';
    return trim($row[$i]);
  };
  $dateRaw = $get('date');
  $typeRaw = strtolower(trim($get('type')));
  $catRaw = trim($get('category'));
  $accRaw = trim($get('account'));
  $amountRaw = trim($get('amount'));
  $descRaw = trim($get('description'));

  // Defaults - use custom fallback if row has no date
  if ($dateRaw === '') $dateRaw = $fallbackDate;
  // Normalize date
  $date = '';
  if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateRaw)) {
    $date = $dateRaw;
  } else if (preg_match('/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/', $dateRaw, $m)) {
    $date = $m[3] . '-' . $m[2] . '-' . $m[1];
  } else if (preg_match('/^(\d{4})[\/\-](\d{2})[\/\-](\d{2})$/', $dateRaw, $m)) {
    $date = $m[1] . '-' . $m[2] . '-' . $m[3];
  } else {
    $ts = strtotime($dateRaw);
    if ($ts) $date = date('Y-m-d', $ts);
  }
  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $errors[] = "Line $line: invalid date '$dateRaw'";
    $skipped++; continue;
  }

  $type = in_array($typeRaw, ['income','expense'], true) ? $typeRaw : 'expense';
  // If amount negative, treat as expense? Keep as is
  $amountRaw = str_replace([',','Rs','NPR','₹',' '], '', $amountRaw);
  if (!is_numeric($amountRaw)) {
    $errors[] = "Line $line: invalid amount '$amountRaw'";
    $skipped++; continue;
  }
  $amount = round((float)$amountRaw, 2);
  if ($amount <= 0) {
    $errors[] = "Line $line: amount must be >0";
    $skipped++; continue;
  }

  // Account mapping
  $accountId = $defaultAcc;
  if ($accRaw !== '' && isset($accMap[strtolower($accRaw)])) {
    $accountId = $accMap[strtolower($accRaw)];
  } else if ($accRaw !== '' && $accRaw !== '-') {
    // create account if not exists and name looks valid
    if (mb_strlen($accRaw) >= 2 && mb_strlen($accRaw) <= 100) {
      $stmt = $pdo->prepare('INSERT INTO accounts (user_id, name, type, opening_balance) VALUES (?,?,?,0)');
      $stmt->execute([$uid, $accRaw, 'cash']);
      $accountId = (int)$pdo->lastInsertId();
      $accMap[strtolower($accRaw)] = $accountId;
    }
  }

  // Category mapping
  $categoryId = null;
  if ($catRaw !== '' && $catRaw !== '-' && strtolower($catRaw) !== 'uncategorized') {
    $key = strtolower($catRaw) . '|' . $type;
    if (isset($catMap[$key])) {
      $categoryId = $catMap[$key];
    } else if (isset($catMap[strtolower($catRaw)])) {
      $categoryId = $catMap[strtolower($catRaw)];
    } else {
      // create category
      $stmt = $pdo->prepare('INSERT INTO categories (user_id, name, type, color) VALUES (?,?,?,?)');
      $color = $type === 'income' ? '#22c55e' : '#6366f1';
      $stmt->execute([$uid, $catRaw, $type, $color]);
      $categoryId = (int)$pdo->lastInsertId();
      $catMap[$key] = $categoryId;
      $catMap[strtolower($catRaw)] = $categoryId;
    }
  }

  try {
    $stmt = $pdo->prepare('INSERT INTO transactions (user_id, account_id, category_id, type, amount, description, transaction_date) VALUES (?,?,?,?,?,?,?)');
    $stmt->execute([$uid, $accountId, $categoryId, $type, $amount, $descRaw, $date]);
    $imported++;
  } catch (Exception $e) {
    $errors[] = "Line $line: " . $e->getMessage();
    $skipped++;
  }
}

json_out(['success' => true, 'imported' => $imported, 'skipped' => $skipped, 'errors' => array_slice($errors, 0, 10)]);

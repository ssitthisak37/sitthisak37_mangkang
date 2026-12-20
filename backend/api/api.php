<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$pdo = null;

try {
    require_once __DIR__ . '/config.php';

    $action = (string)($_GET['action'] ?? '');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($action === 'load') {
        if ($method !== 'GET') {
            sendJson(['ok' => false, 'error' => 'Method not allowed'], 405);
        }

        $storeRow = $pdo->query('SELECT name, tax_id, address, phone, owner FROM store_settings ORDER BY id ASC LIMIT 1')->fetch();
        $store = [
            'name' => $storeRow ? (string)$storeRow['name'] : 'บริษัท เจริญทรัพย์ มั่งคั่ง จำกัด (ภูเก็ต)',
            'shortName' => 'เจริญทรัพย์ มั่งคั่ง',
            'taxId' => $storeRow ? (string)$storeRow['tax_id'] : '',
            'address' => $storeRow ? (string)$storeRow['address'] : '',
            'phone' => $storeRow ? (string)$storeRow['phone'] : '',
            'owner' => $storeRow ? (string)$storeRow['owner'] : '',
        ];

        $userRows = $pdo->query('SELECT id, username, full_name, role_id, active FROM users ORDER BY id ASC')->fetchAll();
        $users = array_map(static function (array $r): array {
            return [
                'id' => (int)$r['id'],
                'username' => (string)$r['username'],
                'fullName' => (string)$r['full_name'],
                'roleId' => (string)$r['role_id'],
                'active' => (bool)$r['active'],
            ];
        }, $userRows);

        $categories = [
            'กระดาษและสมุด',
            'ปากกาและเครื่องเขียน',
            'แฟ้มและอุปกรณ์จัดเก็บ',
            'อุปกรณ์สำนักงานอื่นๆ',
        ];

        $productRows = $pdo->query('SELECT id, sku, name, category, unit, price, stock, min_stock FROM products ORDER BY id ASC')->fetchAll();
        $products = array_map(static function (array $r): array {
            return [
                'id' => (int)$r['id'],
                'sku' => (string)$r['sku'],
                'name' => (string)$r['name'],
                'category' => (string)$r['category'],
                'unit' => (string)$r['unit'],
                'price' => (float)$r['price'],
                'stock' => (int)$r['stock'],
                'minStock' => (int)$r['min_stock'],
            ];
        }, $productRows);

        foreach ($products as $prod) {
            $cat = trim((string)($prod['category'] ?? ''));
            if ($cat !== '' && !in_array($cat, $categories, true)) {
                $categories[] = $cat;
            }
        }

        $customerRows = $pdo->query('SELECT id, code, name, tax_id, phone, address FROM customers ORDER BY id ASC')->fetchAll();
        $customers = array_map(static function (array $r): array {
            return [
                'id' => (int)$r['id'],
                'code' => (string)$r['code'],
                'name' => (string)$r['name'],
                'taxId' => (string)$r['tax_id'],
                'phone' => (string)$r['phone'],
                'address' => (string)$r['address'],
            ];
        }, $customerRows);

        $itemRows = $pdo->query('SELECT document_id, product_id, sku, name, qty, delivered_qty, price FROM document_items ORDER BY id ASC')->fetchAll();
        $itemsByDoc = [];
        foreach ($itemRows as $r) {
            $docId = (int)$r['document_id'];
            $itemsByDoc[$docId][] = [
                'productId' => (int)$r['product_id'],
                'sku' => (string)$r['sku'],
                'name' => (string)$r['name'],
                'qty' => (int)$r['qty'],
                'deliveredQty' => (int)$r['delivered_qty'],
                'price' => (float)$r['price'],
            ];
        }

        $docRows = $pdo->query('SELECT id, doc_no, type, date, customer_id, vat_type, installments, status, delivery_status, subtotal, vat_amount, grand_total, note, is_converted FROM documents ORDER BY id ASC')->fetchAll();
        $documents = array_map(static function (array $r) use ($itemsByDoc): array {
            $id = (int)$r['id'];
            return [
                'id' => $id,
                'docNo' => (string)$r['doc_no'],
                'type' => (string)$r['type'],
                'date' => (string)$r['date'],
                'customerId' => (int)$r['customer_id'],
                'vatType' => (string)$r['vat_type'],
                'installments' => (int)$r['installments'],
                'status' => (string)$r['status'],
                'deliveryStatus' => (string)$r['delivery_status'],
                'items' => $itemsByDoc[$id] ?? [],
                'subtotal' => (float)$r['subtotal'],
                'vatAmount' => (float)$r['vat_amount'],
                'grandTotal' => (float)$r['grand_total'],
                'note' => (string)($r['note'] ?? ''),
                'isConverted' => (bool)$r['is_converted'],
            ];
        }, $docRows);

        $moveRows = $pdo->query('SELECT id, date, sku, product_name, type, qty, ref, note FROM stock_movements ORDER BY id ASC')->fetchAll();
        $stockMovements = array_map(static function (array $r): array {
            return [
                'id' => (int)$r['id'],
                'date' => (string)$r['date'],
                'sku' => (string)$r['sku'],
                'productName' => (string)$r['product_name'],
                'type' => (string)$r['type'],
                'qty' => (int)$r['qty'],
                'ref' => (string)$r['ref'],
                'note' => (string)($r['note'] ?? ''),
            ];
        }, $moveRows);

        $claimRows = $pdo->query('SELECT id, claim_no, date, doc_no, customer_name, sku, product_name, qty, reason, action_type FROM claims ORDER BY id ASC')->fetchAll();
        $claims = array_map(static function (array $r): array {
            return [
                'id' => (int)$r['id'],
                'claimNo' => (string)$r['claim_no'],
                'date' => (string)$r['date'],
                'docNo' => (string)$r['doc_no'],
                'customerName' => (string)$r['customer_name'],
                'sku' => (string)$r['sku'],
                'productName' => (string)$r['product_name'],
                'qty' => (int)$r['qty'],
                'reason' => (string)$r['reason'],
                'actionType' => (string)$r['action_type'],
                'status' => 'approved',
            ];
        }, $claimRows);

        $statRows = $pdo->query('SELECT month, sales_2026, cost_2026, sales_2025 FROM monthly_stats ORDER BY id ASC')->fetchAll();
        $monthlyStats = array_map(static function (array $r): array {
            return [
                'month' => (string)$r['month'],
                'sales2026' => (float)$r['sales_2026'],
                'cost2026' => (float)$r['cost_2026'],
                'sales2025' => (float)$r['sales_2025'],
            ];
        }, $statRows);

        sendJson([
            'currentRole' => 'admin',
            'store' => $store,
            'users' => $users,
            'categories' => $categories,
            'products' => $products,
            'customers' => $customers,
            'documents' => $documents,
            'stockMovements' => $stockMovements,
            'claims' => $claims,
            'monthlyStats' => $monthlyStats,
        ]);
    }

    if ($action === 'save') {
        if ($method !== 'POST') {
            sendJson(['ok' => false, 'error' => 'Method not allowed'], 405);
        }

        $raw = file_get_contents('php://input');
        $data = json_decode($raw ?: '', true);
        if (
            !is_array($data) ||
            !isset($data['store']) || !is_array($data['store']) ||
            !isset($data['users']) || !is_array($data['users']) ||
            !isset($data['products']) || !is_array($data['products']) ||
            !isset($data['customers']) || !is_array($data['customers']) ||
            !isset($data['documents']) || !is_array($data['documents']) ||
            !isset($data['stockMovements']) || !is_array($data['stockMovements']) ||
            !isset($data['claims']) || !is_array($data['claims']) ||
            !isset($data['monthlyStats']) || !is_array($data['monthlyStats'])
        ) {
            sendJson(['ok' => false, 'error' => 'Invalid payload structure'], 400);
        }

        $existingPasswords = [];
        foreach ($pdo->query('SELECT id, password FROM users')->fetchAll() as $uRow) {
            $existingPasswords[(int)$uRow['id']] = (string)$uRow['password'];
        }

        $allowedRoles = ['admin', 'sales', 'finance', 'warehouse', 'delivery'];
        $allowedDocTypes = ['QT', 'INV', 'BN', 'DO', 'REC'];
        $allowedVatTypes = ['none', 'inclusive', 'exclusive'];
        $allowedStatuses = ['draft', 'pending', 'completed', 'void'];
        $allowedDeliveryStatuses = ['none', 'partial', 'delivered'];
        $allowedMovementTypes = ['IN', 'OUT', 'VOID_RETURN', 'CLAIM_DEFECT', 'ADJUST'];
        $allowedClaimActions = ['return', 'defect'];

        $pdo->beginTransaction();
        try {
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 0');

            $pdo->exec('DELETE FROM document_items');
            $pdo->exec('DELETE FROM claims');
            $pdo->exec('DELETE FROM stock_movements');
            $pdo->exec('DELETE FROM documents');
            $pdo->exec('DELETE FROM products');
            $pdo->exec('DELETE FROM customers');
            $pdo->exec('DELETE FROM users');
            $pdo->exec('DELETE FROM monthly_stats');
            $pdo->exec('DELETE FROM store_settings');

            $store = $data['store'];
            $stmtStore = $pdo->prepare('INSERT INTO store_settings (id, name, tax_id, address, phone, owner) VALUES (1, ?, ?, ?, ?, ?)');
            $stmtStore->execute([
                (string)($store['name'] ?? ''),
                (string)($store['taxId'] ?? ''),
                (string)($store['address'] ?? ''),
                (string)($store['phone'] ?? ''),
                (string)($store['owner'] ?? ''),
            ]);

            $stmtUser = $pdo->prepare('INSERT INTO users (id, username, password, full_name, role_id, active) VALUES (?, ?, ?, ?, ?, ?)');
            foreach ($data['users'] as $u) {
                $uid = (int)($u['id'] ?? 0);
                $pw = isset($u['password']) && (string)$u['password'] !== ''
                    ? (string)$u['password']
                    : ($existingPasswords[$uid] ?? '1234');
                $roleId = (string)($u['roleId'] ?? 'sales');
                if (!in_array($roleId, $allowedRoles, true)) {
                    $roleId = 'sales';
                }
                $active = array_key_exists('active', $u) ? ($u['active'] ? 1 : 0) : 1;
                $stmtUser->execute([
                    $uid,
                    (string)($u['username'] ?? ''),
                    $pw,
                    (string)($u['fullName'] ?? ''),
                    $roleId,
                    $active,
                ]);
            }

            $stmtProd = $pdo->prepare('INSERT INTO products (id, sku, name, category, unit, price, stock, min_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            foreach ($data['products'] as $p) {
                $stmtProd->execute([
                    (int)($p['id'] ?? 0),
                    (string)($p['sku'] ?? ''),
                    (string)($p['name'] ?? ''),
                    (string)($p['category'] ?? ''),
                    (string)($p['unit'] ?? 'แพ็ค'),
                    (float)($p['price'] ?? 0),
                    (int)($p['stock'] ?? 0),
                    (int)($p['minStock'] ?? 20),
                ]);
            }

            $stmtCust = $pdo->prepare('INSERT INTO customers (id, code, name, tax_id, phone, address) VALUES (?, ?, ?, ?, ?, ?)');
            foreach ($data['customers'] as $c) {
                $stmtCust->execute([
                    (int)($c['id'] ?? 0),
                    (string)($c['code'] ?? ''),
                    (string)($c['name'] ?? ''),
                    (string)($c['taxId'] ?? ''),
                    (string)($c['phone'] ?? ''),
                    (string)($c['address'] ?? ''),
                ]);
            }

            $stmtDoc = $pdo->prepare('INSERT INTO documents (id, doc_no, type, date, customer_id, vat_type, installments, status, delivery_status, subtotal, vat_amount, grand_total, note, is_converted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmtItem = $pdo->prepare('INSERT INTO document_items (document_id, product_id, sku, name, qty, delivered_qty, price) VALUES (?, ?, ?, ?, ?, ?, ?)');
            foreach ($data['documents'] as $d) {
                $docId = (int)($d['id'] ?? 0);
                $docType = (string)($d['type'] ?? 'QT');
                if (!in_array($docType, $allowedDocTypes, true)) {
                    $docType = 'QT';
                }
                $vatType = (string)($d['vatType'] ?? 'exclusive');
                if (!in_array($vatType, $allowedVatTypes, true)) {
                    $vatType = 'exclusive';
                }
                $status = (string)($d['status'] ?? 'draft');
                if (!in_array($status, $allowedStatuses, true)) {
                    $status = 'draft';
                }
                $deliveryStatus = (string)($d['deliveryStatus'] ?? 'none');
                if (!in_array($deliveryStatus, $allowedDeliveryStatuses, true)) {
                    $deliveryStatus = 'none';
                }

                $stmtDoc->execute([
                    $docId,
                    (string)($d['docNo'] ?? ''),
                    $docType,
                    (string)($d['date'] ?? date('Y-m-d')),
                    (int)($d['customerId'] ?? 0),
                    $vatType,
                    max(1, (int)($d['installments'] ?? 1)),
                    $status,
                    $deliveryStatus,
                    (float)($d['subtotal'] ?? 0),
                    (float)($d['vatAmount'] ?? 0),
                    (float)($d['grandTotal'] ?? 0),
                    (string)($d['note'] ?? ''),
                    !empty($d['isConverted']) ? 1 : 0,
                ]);

                if (isset($d['items']) && is_array($d['items'])) {
                    foreach ($d['items'] as $it) {
                        $stmtItem->execute([
                            $docId,
                            (int)($it['productId'] ?? 0),
                            (string)($it['sku'] ?? ''),
                            (string)($it['name'] ?? ''),
                            (int)($it['qty'] ?? 0),
                            (int)($it['deliveredQty'] ?? 0),
                            (float)($it['price'] ?? 0),
                        ]);
                    }
                }
            }

            $stmtMove = $pdo->prepare('INSERT INTO stock_movements (id, date, sku, product_name, type, qty, ref, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $usedMoveIds = [];
            $nextMoveId = 1;
            foreach ($data['stockMovements'] as $m) {
                $mid = (int)($m['id'] ?? 0);
                if ($mid <= 0 || isset($usedMoveIds[$mid])) {
                    while (isset($usedMoveIds[$nextMoveId])) {
                        $nextMoveId++;
                    }
                    $mid = $nextMoveId;
                }
                $usedMoveIds[$mid] = true;
                if ($mid >= $nextMoveId) {
                    $nextMoveId = $mid + 1;
                }
                $mType = (string)($m['type'] ?? 'ADJUST');
                if (!in_array($mType, $allowedMovementTypes, true)) {
                    $mType = 'ADJUST';
                }
                $stmtMove->execute([
                    $mid,
                    (string)($m['date'] ?? date('Y-m-d')),
                    (string)($m['sku'] ?? ''),
                    (string)($m['productName'] ?? ''),
                    $mType,
                    (int)($m['qty'] ?? 0),
                    (string)($m['ref'] ?? ''),
                    (string)($m['note'] ?? ''),
                ]);
            }

            $stmtClaim = $pdo->prepare('INSERT INTO claims (id, claim_no, date, doc_no, customer_name, sku, product_name, qty, reason, action_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $usedClaimIds = [];
            $nextClaimId = 1;
            foreach ($data['claims'] as $cl) {
                $cid = (int)($cl['id'] ?? 0);
                if ($cid <= 0 || isset($usedClaimIds[$cid])) {
                    while (isset($usedClaimIds[$nextClaimId])) {
                        $nextClaimId++;
                    }
                    $cid = $nextClaimId;
                }
                $usedClaimIds[$cid] = true;
                if ($cid >= $nextClaimId) {
                    $nextClaimId = $cid + 1;
                }
                $actionType = (string)($cl['actionType'] ?? 'defect');
                if (!in_array($actionType, $allowedClaimActions, true)) {
                    $actionType = 'defect';
                }
                $stmtClaim->execute([
                    $cid,
                    (string)($cl['claimNo'] ?? ''),
                    (string)($cl['date'] ?? date('Y-m-d')),
                    (string)($cl['docNo'] ?? ''),
                    (string)($cl['customerName'] ?? ''),
                    (string)($cl['sku'] ?? ''),
                    (string)($cl['productName'] ?? ''),
                    (int)($cl['qty'] ?? 0),
                    (string)($cl['reason'] ?? ''),
                    $actionType,
                ]);
            }

            $stmtStat = $pdo->prepare('INSERT INTO monthly_stats (id, month, sales_2026, cost_2026, sales_2025) VALUES (?, ?, ?, ?, ?)');
            foreach ($data['monthlyStats'] as $idx => $ms) {
                $stmtStat->execute([
                    $idx + 1,
                    (string)($ms['month'] ?? ''),
                    (float)($ms['sales2026'] ?? 0),
                    (float)($ms['cost2026'] ?? 0),
                    (float)($ms['sales2025'] ?? 0),
                ]);
            }

            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            $pdo->commit();
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
            throw $txErr;
        }

        sendJson(['ok' => true]);
    }

    if ($action === 'login') {
        if ($method !== 'POST') {
            sendJson(['ok' => false, 'error' => 'Method not allowed'], 405);
        }

        $raw = file_get_contents('php://input');
        $body = json_decode($raw ?: '', true);
        if (!is_array($body)) {
            $body = $_POST;
        }

        $rawInput = trim((string)($body['username'] ?? ''));
        $passwordInput = (string)($body['password'] ?? '');

        if ($rawInput === '') {
            sendJson(['ok' => false, 'error' => 'กรุณากรอกชื่อผู้ใช้งาน'], 400);
        }

        $lowerRaw = function_exists('mb_strtolower') ? mb_strtolower($rawInput, 'UTF-8') : strtolower($rawInput);
        $normalizedInput = preg_replace('/\s+/u', '_', $lowerRaw);

        $stmt = $pdo->prepare(
            'SELECT id, username, password, full_name, role_id, active
             FROM users
             WHERE LOWER(username) = ? OR LOWER(username) = ? OR LOWER(role_id) = ?
             ORDER BY CASE WHEN LOWER(username) = ? OR LOWER(username) = ? THEN 0 ELSE 1 END, id ASC
             LIMIT 1'
        );
        $stmt->execute([$lowerRaw, $normalizedInput, $normalizedInput, $lowerRaw, $normalizedInput]);
        $user = $stmt->fetch();

        if (!$user) {
            sendJson([
                'ok' => false,
                'code' => 'NOT_FOUND',
                'error' => 'ไม่พบชื่อผู้ใช้งาน "' . $rawInput . '" ในระบบ',
            ], 401);
        }

        if (!(bool)$user['active']) {
            sendJson([
                'ok' => false,
                'code' => 'INACTIVE',
                'error' => 'บัญชีผู้ใช้งานนี้ถูกระงับชั่วคราว กรุณาติดต่อผู้บริหาร',
            ], 403);
        }

        $expectedPassword = ($user['password'] !== '' && $user['password'] !== null) ? (string)$user['password'] : '1234';
        if ($passwordInput !== $expectedPassword) {
            sendJson([
                'ok' => false,
                'code' => 'INVALID_PASSWORD',
                'error' => 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
            ], 401);
        }

        sendJson([
            'ok' => true,
            'user' => [
                'id' => (int)$user['id'],
                'username' => (string)$user['username'],
                'fullName' => (string)$user['full_name'],
                'roleId' => (string)$user['role_id'],
                'active' => true,
            ],
        ]);
    }

    sendJson(['ok' => false, 'error' => 'Invalid action'], 400);
} catch (Throwable $e) {
    if ($pdo instanceof PDO) {
        try {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
        } catch (Throwable $ignored) {
        }
    }
    sendJson(['ok' => false, 'error' => $e->getMessage()], 500);
}

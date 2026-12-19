-- ============================================================================
-- ฐานข้อมูล MySQL สำหรับ XAMPP (phpMyAdmin)
-- ระบบ: Mangkang Flow — Charoensup Wealth Manager
-- อ้างอิงเฉพาะฟิลด์ที่ใช้งานจริงจากไฟล์ใน mangkang-flow-standalone.zip
-- จำนวน: 9 ตารางที่จำเป็นเท่านั้น (ตัดตาราง/คอลัมน์ที่เว็บไม่ได้ใช้ออกทั้งหมด)
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- สร้างฐานข้อมูล (รองรับภาษาไทยสมบูรณ์)
CREATE DATABASE IF NOT EXISTS `mangkang_flow`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `mangkang_flow`;

-- ----------------------------------------------------------------------------
-- 1. ตารางข้อมูลร้านค้า (ใช้หัวเอกสาร PDF ใน documents.html, settings.html, login.html, index.html)
--    *ตัด short_name และ cloud_last_backup ออกเพราะไม่มีหน้าไหนเรียกใช้
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `store_settings`;
CREATE TABLE `store_settings` (
  `id` TINYINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสแถว (มี 1 แถวสำหรับข้อมูลร้าน)',
  `name` VARCHAR(255) NOT NULL COMMENT 'ชื่อบริษัท / ร้านค้า',
  `tax_id` VARCHAR(20) NOT NULL COMMENT 'เลขประจำตัวผู้เสียภาษี 13 หลัก',
  `address` TEXT NOT NULL COMMENT 'ที่อยู่ออกเอกสาร',
  `phone` VARCHAR(30) NOT NULL COMMENT 'เบอร์โทรศัพท์สำนักงาน (แสดงใน Modal ลืมรหัสผ่านและ PDF)',
  `owner` VARCHAR(120) NOT NULL COMMENT 'ชื่อเจ้าของกิจการ',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. ตารางผู้ใช้งานระบบ (ใช้ใน login.html และ settings.html)
--    *ไม่สร้างตาราง roles แยก เพราะล็อกตายตัว 5 บทบาทด้วย ENUM (กำหนด 1 คน : 1 บทบาท)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสผู้ใช้งาน',
  `username` VARCHAR(60) NOT NULL COMMENT 'ชื่อเข้าสู่ระบบ (ห้ามซ้ำ)',
  `password` VARCHAR(255) NOT NULL DEFAULT '1234' COMMENT 'รหัสผ่านเข้าสู่ระบบ',
  `full_name` VARCHAR(120) NOT NULL COMMENT 'ชื่อ-นามสกุลพนักงาน',
  `role_id` ENUM('admin', 'sales', 'finance', 'warehouse', 'delivery') NOT NULL COMMENT 'บทบาทที่ล็อกตายตัว 5 ตำแหน่ง',
  `active` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'สถานะบัญชี (1=ใช้งานอยู่, 0=ระงับชั่วคราว)',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. ตารางสินค้าคงคลังหน่วยแพ็ค (ใช้ใน inventory.html, documents.html, analytics.html, index.html)
--    *ไม่สร้างตาราง categories แยก และตัดคอลัมน์ cost ออกเพราะไม่มีหน้าไหนแสดงผล
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงสินค้า',
  `sku` VARCHAR(30) NOT NULL COMMENT 'รหัสสินค้าอัตโนมัติ เช่น STN-001',
  `name` VARCHAR(255) NOT NULL COMMENT 'ชื่อสินค้า',
  `category` VARCHAR(100) NOT NULL COMMENT 'หมวดหมู่ (4 หมวดหลัก)',
  `unit` VARCHAR(20) NOT NULL DEFAULT 'แพ็ค' COMMENT 'หน่วยนับ (ล็อกเป็น แพ็ค)',
  `price` DECIMAL(12, 2) NOT NULL COMMENT 'ราคาขายส่งต่อแพ็ค (บาท)',
  `stock` INT NOT NULL DEFAULT 0 COMMENT 'จำนวนคงเหลือปัจจุบัน (แพ็ค)',
  `min_stock` INT NOT NULL DEFAULT 20 COMMENT 'จุดแจ้งเตือนสินค้าใกล้หมด (แพ็ค)',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_products_sku` (`sku`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. ตารางฐานข้อมูลลูกค้าขายส่ง (ใช้ใน customers.html, documents.html, claims.html)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `customers`;
CREATE TABLE `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงลูกค้า',
  `code` VARCHAR(30) NOT NULL COMMENT 'รหัสลูกค้าอัตโนมัติ เช่น CUS-001',
  `name` VARCHAR(255) NOT NULL COMMENT 'ชื่อร้าน / บริษัท / สถานศึกษา',
  `tax_id` VARCHAR(20) NOT NULL COMMENT 'เลขประจำตัวผู้เสียภาษี 13 หลัก',
  `phone` VARCHAR(30) NOT NULL COMMENT 'เบอร์โทรศัพท์',
  `address` TEXT NOT NULL COMMENT 'ที่อยู่ออกเอกสาร',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_customers_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. ตารางเอกสารขายและใบวางบิล (ใช้ใน documents.html, index.html, customers.html, claims.html)
--    *ไม่สร้างตาราง document_installments แยก เพราะเก็บเฉพาะจำนวนงวด (1-3)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `documents`;
CREATE TABLE `documents` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงเอกสาร',
  `doc_no` VARCHAR(40) NOT NULL COMMENT 'เลขที่เอกสารอัตโนมัติ เช่น BN-2026-001',
  `type` ENUM('QT', 'INV', 'BN', 'DO', 'REC') NOT NULL COMMENT 'QT=เสนอราคา, INV=แจ้งหนี้, BN=ใบวางบิล, DO=ส่งของ, REC=ใบเสร็จ',
  `date` DATE NOT NULL COMMENT 'วันที่ออกเอกสาร',
  `customer_id` INT UNSIGNED NOT NULL COMMENT 'รหัสลูกค้า (อ้างอิง customers.id)',
  `vat_type` ENUM('none', 'inclusive', 'exclusive') NOT NULL DEFAULT 'exclusive' COMMENT 'รูปแบบ VAT 7% (3 แบบ)',
  `installments` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'จำนวนงวดแบ่งชำระ (1-3 งวด)',
  `status` ENUM('draft', 'pending', 'completed', 'void') NOT NULL DEFAULT 'draft' COMMENT 'สถานะเอกสาร',
  `delivery_status` ENUM('none', 'partial', 'delivered') NOT NULL DEFAULT 'none' COMMENT 'สถานะจัดส่ง (รองรับส่งบางส่วน)',
  `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'มูลค่าก่อนภาษี',
  `vat_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'ยอดภาษีมูลค่าเพิ่ม 7%',
  `grand_total` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'ยอดสุทธิรวม',
  `note` TEXT DEFAULT NULL COMMENT 'หมายเหตุเอกสาร',
  `is_converted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1=ถูกแปลงเป็นเอกสารขั้นถัดไปแล้ว (กันนับยอดซ้ำ/กัน Void ซ้ำ)',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_documents_no` (`doc_no`),
  KEY `idx_documents_customer` (`customer_id`),
  CONSTRAINT `fk_documents_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. ตารางรายการสินค้าในแต่ละเอกสาร (ใช้ใน documents.html และ claims.html)
--    *ตัด line_total ออก เพราะคำนวณจาก qty * price ได้ทันที
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `document_items`;
CREATE TABLE `document_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสรายการบรรทัด',
  `document_id` INT UNSIGNED NOT NULL COMMENT 'อ้างอิง documents.id',
  `product_id` INT UNSIGNED NOT NULL COMMENT 'อ้างอิง products.id',
  `sku` VARCHAR(30) NOT NULL COMMENT 'รหัสสินค้า ณ วันออกเอกสาร',
  `name` VARCHAR(255) NOT NULL COMMENT 'ชื่อสินค้า ณ วันออกเอกสาร',
  `qty` INT NOT NULL COMMENT 'จำนวนที่สั่งซื้อ (แพ็ค)',
  `delivered_qty` INT NOT NULL DEFAULT 0 COMMENT 'จำนวนที่จัดส่งแล้วจริง (แพ็ค — ใช้คุม Partial Delivery)',
  `price` DECIMAL(12, 2) NOT NULL COMMENT 'ราคาต่อแพ็ค ณ วันออกเอกสาร (ปรับราคาได้ เช่น ใบวางบิล 2,000 บ.)',
  PRIMARY KEY (`id`),
  KEY `idx_doc_items_doc` (`document_id`),
  KEY `idx_doc_items_prod` (`product_id`),
  CONSTRAINT `fk_doc_items_doc` FOREIGN KEY (`document_id`) REFERENCES `documents` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_doc_items_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. ตารางประวัติความเคลื่อนไหวสต็อก (ใช้คำนวณสต็อกย้อนหลังใน inventory.html และ Stock Card 5 คอลัมน์ใน analytics.html)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `stock_movements`;
CREATE TABLE `stock_movements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสประวัติสต็อก',
  `date` DATE NOT NULL COMMENT 'วันที่ทำรายการ',
  `sku` VARCHAR(30) NOT NULL COMMENT 'รหัสสินค้า (อ้างอิง products.sku)',
  `product_name` VARCHAR(255) NOT NULL COMMENT 'ชื่อสินค้า',
  `type` ENUM('IN', 'OUT', 'VOID_RETURN', 'CLAIM_DEFECT', 'ADJUST') NOT NULL COMMENT 'ประเภทเข้า/ออก/คืนจากการ Void/เคลมชำรุด/ปรับปรุงสต็อก',
  `qty` INT NOT NULL COMMENT 'จำนวนที่เปลี่ยนแปลง (+รับเข้า/คืน, -ตัดออก, 0=ชำรุดไม่คืนสต็อก)',
  `ref` VARCHAR(50) NOT NULL COMMENT 'เลขที่เอกสารอ้างอิง เช่น PO-2026-021, BN-2026-001',
  `note` VARCHAR(255) DEFAULT NULL COMMENT 'หมายเหตุการเคลื่อนไหวสต็อก',
  PRIMARY KEY (`id`),
  KEY `idx_sm_date_sku` (`date`, `sku`),
  CONSTRAINT `fk_sm_product_sku` FOREIGN KEY (`sku`) REFERENCES `products` (`sku`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. ตารางบันทึกเคลมสินค้าตีกลับ/ชำรุด (ใช้ใน claims.html)
--    *ตัด status ออกเพราะหน้าเว็บไม่ได้แสดงผลคอลัมน์นี้
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `claims`;
CREATE TABLE `claims` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสใบเคลม',
  `claim_no` VARCHAR(40) NOT NULL COMMENT 'เลขที่ใบเคลมอัตโนมัติ เช่น CLM-2026-001',
  `date` DATE NOT NULL COMMENT 'วันที่บันทึกเคลม',
  `doc_no` VARCHAR(40) NOT NULL COMMENT 'เลขที่เอกสารขายอ้างอิง (อ้างอิง documents.doc_no)',
  `customer_name` VARCHAR(255) NOT NULL COMMENT 'ชื่อลูกค้า',
  `sku` VARCHAR(30) NOT NULL COMMENT 'รหัสสินค้า (อ้างอิง products.sku)',
  `product_name` VARCHAR(255) NOT NULL COMMENT 'ชื่อสินค้า',
  `qty` INT NOT NULL COMMENT 'จำนวนที่เคลม (แพ็ค)',
  `reason` VARCHAR(255) NOT NULL COMMENT 'สาเหตุการเคลม/ตีกลับ',
  `action_type` ENUM('return', 'defect') NOT NULL COMMENT 'return=คืนสต็อกพร้อมขาย (+สต็อก), defect=ชำรุดไม่บวกกลับ',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_claims_no` (`claim_no`),
  CONSTRAINT `fk_claims_doc_no` FOREIGN KEY (`doc_no`) REFERENCES `documents` (`doc_no`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_claims_sku` FOREIGN KEY (`sku`) REFERENCES `products` (`sku`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. ตารางสรุปยอดขายรายเดือน (ใช้ใน analytics.html แท็บที่ 1 รายงานยอดขายประจำเดือน)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `monthly_stats`;
CREATE TABLE `monthly_stats` (
  `id` TINYINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ลำดับเดือน (1-12)',
  `month` VARCHAR(10) NOT NULL COMMENT 'ชื่อย่อเดือน เช่น ม.ค., ก.พ.',
  `sales_2026` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'ยอดขายปี 2026',
  `cost_2026` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'ต้นทุนปี 2026',
  `sales_2025` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'ยอดขายปี 2025 (เทียบ YoY)',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- ข้อมูลเริ่มต้น (SEED DATA) — ตรงกับ DEFAULT_DB ใน js/data.js ทุกแถว
-- ============================================================================

INSERT INTO `store_settings` (`id`, `name`, `tax_id`, `address`, `phone`, `owner`) VALUES
(1, 'บริษัท เจริญทรัพย์ มั่งคั่ง จำกัด (ภูเก็ต)', '0835564001289', '88/12 ถนนเทพกระษัตรี ตำบลตลาดใหญ่ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000', '076-214-889', 'สิทธิศักดิ์');

INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `role_id`, `active`) VALUES
(1, 'sittisak', '1234', 'สิทธิศักดิ์ (เจ้าของกิจการ)', 'admin', 1),
(2, 'somchai_sales', '1234', 'สมชาย ใจดี', 'sales', 1),
(3, 'sudarat_fin', '1234', 'สุดารัตน์ บัญชีมั่นคง', 'finance', 1),
(4, 'kittipong_wh', '1234', 'กิตติพงษ์ คุมคลัง', 'warehouse', 1),
(5, 'wichai_delv', '1234', 'วิชัย ขนส่งไว', 'delivery', 1);

INSERT INTO `products` (`id`, `sku`, `name`, `category`, `unit`, `price`, `stock`, `min_stock`) VALUES
(1, 'STN-001', 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', 'กระดาษและสมุด', 'แพ็ค', 620.00, 145, 30),
(2, 'STN-002', 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', 'ปากกาและเครื่องเขียน', 'แพ็ค', 240.00, 18, 25),
(3, 'STN-003', 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', 'แฟ้มและอุปกรณ์จัดเก็บ', 'แพ็ค', 780.00, 64, 15),
(4, 'STN-004', 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', 'กระดาษและสมุด', 'แพ็ค', 310.00, 92, 20),
(5, 'STN-005', 'ดินสอไม้ 2B เหลาพร้อมใช้ (แพ็ค 12 กล่อง)', 'ปากกาและเครื่องเขียน', 'แพ็ค', 450.00, 11, 20),
(6, 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 'อุปกรณ์สำนักงานอื่นๆ', 'แพ็ค', 200.00, 110, 25),
(7, 'STN-007', 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ค 24 กล่องเล็ก)', 'อุปกรณ์สำนักงานอื่นๆ', 'แพ็ค', 260.00, 9, 15),
(8, 'STN-008', 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', 'แฟ้มและอุปกรณ์จัดเก็บ', 'แพ็ค', 340.00, 75, 20);

INSERT INTO `customers` (`id`, `code`, `name`, `tax_id`, `phone`, `address`) VALUES
(1, 'CUS-001', 'ร้านภูเก็ตเครื่องเขียน สาขาเมือง', '0835558004512', '076-223-104', '45 ถ.รัษฎา ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000'),
(2, 'CUS-002', 'โรงเรียนสตรีอันดามันวิทยา', '0994000182931', '076-248-900', '112 ถ.ดำรง ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000'),
(3, 'CUS-003', 'บริษัท อันดามัน ซัพพลาย แอนด์ โฮเทล จำกัด', '0835561009943', '076-341-772', '209 ถ.ทวีวงศ์ ต.ป่าตอง อ.กะทู้ จ.ภูเก็ต 83150'),
(4, 'CUS-004', 'หจก. กะทู้ บุ๊คเซ็นเตอร์', '0833552001120', '076-321-455', '77/5 ถ.วิชิตสงคราม ต.กะทู้ อ.กะทู้ จ.ภูเก็ต 83120');

INSERT INTO `documents` (`id`, `doc_no`, `type`, `date`, `customer_id`, `vat_type`, `installments`, `status`, `delivery_status`, `subtotal`, `vat_amount`, `grand_total`, `note`, `is_converted`) VALUES
(1, 'REC-2026-001', 'REC', '2026-12-02', 1, 'exclusive', 1, 'completed', 'delivered', 23400.00, 1638.00, 25038.00, 'ชำระโอนเรียบร้อย', 0),
(2, 'BN-2026-001', 'BN', '2026-12-03', 4, 'none', 1, 'pending', 'delivered', 2000.00, 0.00, 2000.00, 'ใบวางบิลยอดรวม 2,000 บาท นัดรับเช็คภายใน 15 วัน', 0),
(3, 'INV-2026-002', 'INV', '2026-12-04', 3, 'inclusive', 2, 'pending', 'partial', 25700.93, 1799.07, 27500.00, 'แบ่งชำระ 2 งวด / รอส่งแฟ้มเพิ่มอีก 10 แพ็ค', 0),
(4, 'QT-2026-003', 'QT', '2026-12-05', 2, 'none', 1, 'draft', 'none', 20000.00, 0.00, 20000.00, 'ยืนราคา 15 วัน (ไม่คิด VAT)', 0),
(5, 'DO-2026-004', 'DO', '2026-12-06', 4, 'exclusive', 3, 'pending', 'delivered', 5100.00, 357.00, 5457.00, 'พนักงานส่งของส่งมอบครบแล้ว แบ่งชำระ 3 งวด', 0);

INSERT INTO `document_items` (`id`, `document_id`, `product_id`, `sku`, `name`, `qty`, `delivered_qty`, `price`) VALUES
(1, 1, 1, 'STN-001', 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', 30, 30, 620.00),
(2, 1, 2, 'STN-002', 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', 20, 20, 240.00),
(3, 2, 6, 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 10, 10, 200.00),
(4, 3, 3, 'STN-003', 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', 25, 15, 780.00),
(5, 3, 6, 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 40, 40, 200.00),
(6, 4, 4, 'STN-004', 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', 50, 0, 310.00),
(7, 4, 5, 'STN-005', 'ดินสอไม้ 2B เหลาพร้อมใช้ (แพ็ค 12 กล่อง)', 10, 0, 450.00),
(8, 5, 8, 'STN-008', 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', 15, 15, 340.00);

INSERT INTO `stock_movements` (`id`, `date`, `sku`, `product_name`, `type`, `qty`, `ref`, `note`) VALUES
(1, '2026-12-01', 'STN-001', 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', 'IN', 80, 'PO-2026-021', 'รับเข้าสต็อกต้นเดือน ธ.ค.'),
(2, '2026-12-01', 'STN-002', 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', 'IN', 15, 'PO-2026-022', 'เติมสต็อกหน้าร้าน'),
(3, '2026-12-02', 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 'IN', 60, 'PO-2026-023', 'รับเข้าสต็อกเทปใส'),
(4, '2026-12-02', 'STN-001', 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', 'OUT', -30, 'REC-2026-001', 'ตัดสต็อกขายอัตโนมัติ'),
(5, '2026-12-02', 'STN-002', 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', 'OUT', -20, 'REC-2026-001', 'ตัดสต็อกขายอัตโนมัติ'),
(6, '2026-12-03', 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 'OUT', -10, 'BN-2026-001', 'ตัดสต็อกจากใบวางบิล 2,000 บาท'),
(7, '2026-12-04', 'STN-003', 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', 'OUT', -15, 'INV-2026-002', 'จัดส่งบางส่วน (Partial Delivery)'),
(8, '2026-12-04', 'STN-006', 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', 'OUT', -40, 'INV-2026-002', 'ตัดสต็อกขายอัตโนมัติ'),
(9, '2026-12-05', 'STN-004', 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', 'IN', 30, 'PO-2026-024', 'รับเข้าสมุดปกอ่อน'),
(10, '2026-12-06', 'STN-008', 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', 'OUT', -15, 'DO-2026-004', 'ตัดสต็อกใบส่งสินค้า');

INSERT INTO `claims` (`id`, `claim_no`, `date`, `doc_no`, `customer_name`, `sku`, `product_name`, `qty`, `reason`, `action_type`) VALUES
(1, 'CLM-2026-001', '2026-12-05', 'REC-2026-001', 'ร้านภูเก็ตเครื่องเขียน สาขาเมือง', 'STN-002', 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', 2, 'หมึกซึม/กล่องบุบจากการขนส่ง', 'defect');

INSERT INTO `monthly_stats` (`id`, `month`, `sales_2026`, `cost_2026`, `sales_2025`) VALUES
(1, 'ม.ค.', 185000.00, 132000.00, 152000.00),
(2, 'ก.พ.', 215000.00, 158000.00, 179000.00),
(3, 'มี.ค.', 162000.00, 118000.00, 168000.00),
(4, 'เม.ย.', 248000.00, 175000.00, 194000.00),
(5, 'พ.ค.', 295000.00, 205000.00, 230000.00),
(6, 'มิ.ย.', 224000.00, 164000.00, 210000.00),
(7, 'ก.ค.', 268000.00, 189000.00, 225000.00),
(8, 'ส.ค.', 240000.00, 172000.00, 215000.00),
(9, 'ก.ย.', 312000.00, 228000.00, 265000.00),
(10, 'ต.ค.', 278000.00, 195000.00, 248000.00),
(11, 'พ.ย.', 356000.00, 242000.00, 292000.00),
(12, 'ธ.ค.', 318000.00, 219000.00, 275000.00);

SET FOREIGN_KEY_CHECKS = 1;

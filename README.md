# Mangkang Flow — Charoensup Wealth Manager

ระบบบริหารจัดการคลังสินค้า เอกสารขาย ใบวางบิล และรายงานระบบ สำหรับธุรกิจค้าส่งเครื่องเขียนและอุปกรณ์สำนักงาน (**บริษัท เจริญทรัพย์ มั่งคั่ง จำกัด (ภูเก็ต)**) จัดโครงสร้างแยกเป็น 3 ส่วนชัดเจน (**Mockup**, **Frontend**, **Backend**) พร้อมรองรับการทำงานทั้งแบบ Standalone (`localStorage`), **XAMPP** และ **Docker Compose + Nginx Reverse Proxy**

---

## โครงสร้างโฟลเดอร์โปรเจกต์

```text
mangkang-flow-standalone/
├── mockup/                       # เวอร์ชันต้นแบบ Standalone (localStorage ไม่ต้องต่อฐานข้อมูล)
│   ├── *.html                    # หน้าเว็บทั้งหมด 8 หน้า
│   ├── css/style.css
│   └── js/                       # data.js (ใช้ localStorage อย่างเดียว) + layout.js
├── frontend/                     # หน้าเว็บจริงที่เชื่อมต่อกับ Backend API
│   ├── *.html                    # หน้าเว็บทั้งหมด 8 หน้า
│   ├── css/style.css
│   └── js/                       # data.js (เรียก API อัตโนมัติทั้ง XAMPP & Docker) + layout.js
├── backend/                      # ฝั่งหลังบ้านและสคริปต์ฐานข้อมูล
│   ├── api/
│   │   ├── config.php            # เชื่อมต่อ MySQL/MariaDB ด้วย PDO (รองรับ Env + XAMPP)
│   │   └── api.php               # REST API (action=load, save, login)
│   └── mangkang_flow_xampp_v2.sql # สคริปต์สร้างฐานข้อมูลและข้อมูลเริ่มต้น 9 ตาราง
├── Dockerfile                    # Image php:8.2-apache (COPY frontend/ -> /, backend/api/ -> /api/)
├── docker-compose.yml            # 4 services: app-db, app-web, phpmyadmin, reverse_proxy
├── nginx_default.conf            # ตั้งค่า Nginx Reverse Proxy (พอร์ต 9000)
├── proxy_params.conf             # Header สำหรับ Nginx Reverse Proxy
├── .env                          # ค่าตัวแปรฐานข้อมูลสำหรับ Docker Compose
├── .dockerignore
├── .gitignore
└── README.md
```

---

## ฟีเจอร์หลักของระบบ

- **ภาพรวม (Dashboard — `index.html`)**: สรุปยอดขายจากเอกสาร, ภาษีมูลค่าเพิ่ม (VAT 7%), จำนวนสต็อกคงเหลือ (แพ็ค), เอกสารล่าสุด, รายการสินค้าใกล้หมด และมูลค่าคลังแยกตามหมวดหมู่
- **คลังสินค้าหน่วยแพ็ค (`inventory.html`)**:
  - เพิ่ม/แก้ไขสินค้าพร้อมสร้างรหัส **Auto SKU** อัตโนมัติ (`STN-xxx`)
  - รับสินค้าเข้าคลัง (Restock) และแจ้งเตือนสินค้าใกล้หมดต่ำกว่าจุดขั้นต่ำ
  - ตรวจสอบสต็อกย้อนหลัง ณ วันที่เลือก และดูประวัติความเคลื่อนไหวสต็อก (`IN`, `OUT`, `VOID_RETURN`, `CLAIM_DEFECT`, `ADJUST`)
- **เอกสารขาย & ใบวางบิล (`documents.html`)**:
  - รองรับ Flow เอกสารครบวงจร: ใบเสนอราคา (`QT`) → ใบแจ้งหนี้ (`INV`) → ใบวางบิล (`BN`) → ใบส่งสินค้า (`DO`) → ใบเสร็จรับเงิน (`REC`) พร้อมรันเลขที่เอกสารอัตโนมัติแยกตามประเภทและปี
  - รองรับ VAT 3 รูปแบบ (`exclusive`, `inclusive`, `none`) และการแบ่งงวดชำระ (1–3 งวด)
  - ตัดสต็อกอัตโนมัติเมื่อออกเอกสารขายจริง รองรับการจัดส่งบางส่วน (Partial Delivery), การยกเลิกเอกสาร (**Void** พร้อมบังคับระบุสาเหตุและคืนสต็อกอัตโนมัติ) และพรีวิวพิมพ์/บันทึก PDF
- **ฐานข้อมูลลูกค้า (`customers.html`)**: ค้นหา เพิ่ม/แก้ไขลูกค้าขายส่ง พร้อมรหัส `CUS-xxx` อัตโนมัติและสรุปยอดซื้อสะสม
- **รายงานระบบ 3 รูปแบบ (`analytics.html`)**:
  1. รายงานยอดขายประจำเดือน (ยอดขาย 2025 vs 2026, ต้นทุน, กำไรขั้นต้น, อัตราเติบโต YoY)
  2. รายงานสต็อกปัจจุบัน & แจ้งเตือนสินค้าใกล้หมด
  3. รายงาน **Stock Card Movement (5 คอลัมน์)** แยกรายเดือน
  - รองรับ **Export CSV** ทั้ง 3 รายงาน
- **ส่งแบ่งรอบ & เคลมสินค้า (`claims.html`)**: ยืนยันส่งส่วนที่ค้างจาก Partial Delivery และบันทึกใบเคลม (`CLM-xxx`) ทั้งกรณีคืนสินค้าดีเข้าสต็อก (`return`) หรือสินค้าชำรุด (`defect`)
- **ตั้งค่าร้าน & กำหนดสิทธิ์ผู้ใช้ (`settings.html`)**: แก้ไขข้อมูลร้านค้าสำหรับหัวเอกสาร PDF, เพิ่มพนักงานใหม่ และกำหนดบทบาทผู้ใช้งาน (ล็อก 5 บทบาท, 1 คน : 1 บทบาท)

---

## บัญชีผู้ใช้งานทดสอบ (5 บทบาท)

ระบบกำหนดสิทธิ์ตายตัว 5 บทบาทใน `ROLES` (`js/data.js`) และตาราง `users` โดยมีบัญชีเริ่มต้นดังนี้ (รหัสผ่านทุกบัญชีคือ **`1234`**):

| บทบาท (`role_id`) | Username | ชื่อ-นามสกุล | สิทธิ์การใช้งานหลัก |
| :--- | :--- | :--- | :--- |
| `admin` | `sittisak` | สิทธิศักดิ์ (เจ้าของกิจการ) | เข้าถึงได้ทุกโมดูล, Void เอกสารคืนสต็อก, ตั้งค่าร้านและกำหนดบทบาทผู้ใช้ |
| `sales` | `somchai_sales` | สมชาย ใจดี | Dashboard, ดูคลังสินค้า, สร้าง/แก้ไขเอกสารขาย (`QT`, `INV`, `DO`) และจัดการลูกค้า |
| `finance` | `sudarat_fin` | สุดารัตน์ บัญชีมั่นคง | Dashboard, เอกสารขาย, ออกใบวางบิล (`BN`) / ใบเสร็จรับเงิน (`REC`), ลูกค้า และรายงานระบบ |
| `warehouse` | `kittipong_wh` | กิตติพงษ์ คุมคลัง | Dashboard, จัดการคลังสินค้า/รับเข้าสต็อก, รายงานระบบ และส่งแบ่งรอบ/เคลม |
| `delivery` | `wichai_delv` | วิชัย ขนส่งไว | Dashboard, ตรวจสอบเอกสารจัดส่ง (`documents`) และยืนยันส่งแบ่งรอบ/บันทึกเคลมหน้างาน |

> **หมายเหตุ:** หน้า `login.html` รองรับการกรอกทั้ง `Username` (เช่น `sittisak`) หรือชื่อบทบาท (`admin`, `sales`, `finance`, `warehouse`, `delivery`)

---

## โครงสร้างฐานข้อมูล (9 ตาราง)

ไฟล์สคริปต์ฐานข้อมูล: `backend/mangkang_flow_xampp_v2.sql` (Database: `mangkang_flow`, Charset: `utf8mb4`)

1. `store_settings` — ข้อมูลร้านค้าและเลขประจำตัวผู้เสียภาษีสำหรับหัวเอกสาร
2. `users` — บัญชีผู้ใช้งาน, รหัสผ่าน, บทบาท (`role_id`) และสถานะใช้งาน (`active`)
3. `products` — ข้อมูลสินค้าหน่วยแพ็ค, รหัส SKU, ราคา, คงเหลือ และจุดแจ้งเตือนขั้นต่ำ
4. `customers` — ฐานข้อมูลลูกค้าขายส่งและที่อยู่ออกเอกสาร
5. `documents` — หัวเอกสารขาย (`QT`, `INV`, `BN`, `DO`, `REC`), รูปแบบ VAT, งวดชำระ, สถานะจัดส่ง และ `is_converted`
6. `document_items` — รายการสินค้าในแต่ละเอกสาร (`qty`, `delivered_qty`, `price`)
7. `stock_movements` — ประวัติการเคลื่อนไหวสต็อก (`IN`, `OUT`, `VOID_RETURN`, `CLAIM_DEFECT`, `ADJUST`)
8. `claims` — รายการเคลมสินค้าและสินค้าตีกลับ (`return`, `defect`)
9. `monthly_stats` — ข้อมูลสถิติยอดขายและต้นทุนรายเดือนสำหรับรายงานประจำปี

---

## วิธีเปิดใช้งานระบบ

### 1. เวอร์ชันต้นแบบ Standalone (`mockup/`)
เปิดไฟล์ `mockup/login.html` ด้วยเบราว์เซอร์ได้ทันที (แบบ `file://`) หรือเปิดผ่านเซิร์ฟเวอร์ที่ `http://localhost/mangkang-flow-standalone/mockup/login.html` — ทำงานด้วย `localStorage` (`mangkang_flow_mockup_db_v3`) โดยไม่ต้องเชื่อมต่อฐานข้อมูล

### 2. รันผ่าน XAMPP (Apache + MySQL)
1. วางโฟลเดอร์ `mangkang-flow-standalone` ไว้ใน `C:\xampp\htdocs\`
2. เปิด **XAMPP Control Panel** แล้วกด Start **Apache** และ **MySQL**
3. เปิด phpMyAdmin (`http://localhost/phpmyadmin`) และนำเข้าไฟล์ `backend/mangkang_flow_xampp_v2.sql` เพื่อสร้างฐานข้อมูล `mangkang_flow` พร้อมข้อมูลเริ่มต้นทั้ง 9 ตาราง
4. ไฟล์ `backend/api/config.php` จะใช้ค่าเริ่มต้นของ XAMPP อัตโนมัติ (`DB_HOST=127.0.0.1`, `DB_NAME=mangkang_flow`, `DB_USER=root`, `DB_PASSWORD=""`) และ `frontend/js/data.js` จะชี้ไปที่ `../backend/api/api.php` อัตโนมัติเมื่อเปิดผ่านพาธ `/frontend/`
5. เปิดเบราว์เซอร์เข้าใช้งานที่:
   - หน้าเข้าสู่ระบบ (`frontend`): `http://localhost/mangkang-flow-standalone/frontend/login.html`
   - ทดสอบ API Load (`backend`): `http://localhost/mangkang-flow-standalone/backend/api/api.php?action=load`
   - หน้าต้นแบบ (`mockup`): `http://localhost/mangkang-flow-standalone/mockup/login.html`

> หากเปิดไฟล์ HTML ใน `frontend/` โดยตรงผ่าน `file://` `frontend/js/data.js` จะ Fallback ไปใช้ข้อมูลใน `localStorage` (`mangkang_flow_db_v3`) ให้อัตโนมัติ

### 3. รันผ่าน Docker Compose + Nginx Reverse Proxy
โครงสร้างประกอบด้วย 4 services ใน `docker-compose.yml`:
- `app-db` (`mariadb:10.11`, container: `mangkang-db`) — นำเข้า `backend/mangkang_flow_xampp_v2.sql` อัตโนมัติเมื่อรันครั้งแรก และเก็บข้อมูลถาวรไว้ใน `./dbdata` *(ไม่ map พอร์ต 3306 ออกนอกเครื่อง เพื่อไม่ให้ชนกับ MySQL ของ XAMPP)*
- `app-web` (`php:8.2-apache` จาก `Dockerfile`, container: `mangkang-web`) — ติดตั้ง `pdo` และ `pdo_mysql`, คัดลอก `frontend/` ไปที่ `/var/www/html/` และ `backend/api/` ไปที่ `/var/www/html/api/`
- `phpmyadmin` (`phpmyadmin/phpmyadmin`, container: `mangkang-phpmyadmin`)
- `reverse_proxy` (`nginx:alpine`, container: `mangkang-proxy`) — เปิดพอร์ต `9000` และกำหนดเส้นทางผ่าน `nginx_default.conf` + `proxy_params.conf`

#### ขั้นตอนการรัน Docker
1. ตรวจสอบค่าตั้งต้นในไฟล์ `.env`:
   ```env
   DB_NAME=mangkang_flow
   DB_USER=root
   DB_PASSWORD=1234
   ```
2. Build image และเริ่มต้นระบบ:
   ```bash
   docker compose build --no-cache
   docker compose up -d
   ```
   *(หรือใช้ `docker compose up` เพื่อดู log การทำงานในหน้า Terminal)*
3. เข้าใช้งานผ่าน Nginx Reverse Proxy ที่พอร์ต `9000`:
   - หน้าเว็บหลัก / เข้าสู่ระบบ: `http://localhost:9000/login.html`
   - API Endpoint: `http://localhost:9000/api/api.php?action=load`
   - phpMyAdmin: `http://localhost:9000/phpmyadmin/`
4. หยุดการทำงานของระบบ:
   ```bash
   docker compose down
   ```

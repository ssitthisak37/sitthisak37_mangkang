/* ==========================================================================
   js/data.js — ศูนย์กลางข้อมูล (v3 — ไม่มีส่วนกราฟ) ของ Mangkang Flow
   1. ระบบล็อกบทบาทตายตัว 5 Roles (admin, sales, finance, warehouse, delivery)
   2. รองรับเอกสารครบวงจร QT -> INV -> ใบวางบิล (BN) -> DO -> REC + VAT 3 แบบ + Void
   3. รายงาน 3 รูปแบบ: ยอดขายประจำเดือน (ตาราง), สต็อกใกล้หมด, Stock Card Movement 5 คอลัมน์
   ========================================================================== */

const STORAGE_KEY = 'mangkang_flow_db_v3';

const ROLES = Object.freeze({
  admin: {
    id: 'admin',
    name: 'สิทธิศักดิ์',
    label: 'ผู้บริหาร (Admin / ดูแลงาน)',
    desc: 'ดูแลภาพรวมทั้งหมด, กำหนดบทบาทผู้ใช้ (1 คน : 1 บทบาท), Void คืนสต็อก และตั้งค่าระบบ',
    permissions: ['dashboard', 'inventory', 'inventory_edit', 'documents', 'doc_create', 'billing', 'doc_dispatch', 'void', 'customers', 'customers_edit', 'analytics', 'analytics_sales', 'analytics_export', 'analytics_profit', 'claims', 'claims_edit', 'settings']
  },
  sales: {
    id: 'sales',
    name: 'สมชาย (พนักงานขาย)',
    label: 'พนักงานขาย (เซล / Sales)',
    desc: 'สร้างและส่งต่อเอกสารต้นน้ำ (QT → INV), ยกเลิกเฉพาะ QT, จัดการลูกค้า และดูคลัง/เคลม/รายงานแบบอ่านอย่างเดียว',
    permissions: ['dashboard', 'inventory', 'documents', 'doc_create', 'void_qt', 'customers', 'customers_edit', 'analytics', 'analytics_sales', 'claims']
  },
  finance: {
    id: 'finance',
    name: 'สุดารัตน์ (การเงิน)',
    label: 'เจ้าหน้าที่การเงิน (การจ่ายเงิน/วางบิล)',
    desc: 'แปลงเอกสารการเงิน (INV → BN, DO → REC), จัดการลูกค้า, ดู/ส่งออกรายงานครบ 4 แท็บ และดูคลัง/เคลมแบบอ่านอย่างเดียว',
    permissions: ['dashboard', 'inventory', 'documents', 'billing', 'customers', 'customers_edit', 'analytics', 'analytics_sales', 'analytics_export', 'analytics_profit', 'claims']
  },
  warehouse: {
    id: 'warehouse',
    name: 'กิตติพงษ์ (คลังสินค้า)',
    label: 'ฝ่ายคลังสินค้า (Warehouse)',
    desc: 'จัดการสินค้า/หมวดหมู่/รับเข้าสต็อก, ออกใบส่งสินค้า (BN → DO), ส่งแบ่งรอบ & เคลม และรายงานสต็อก (แท็บ 2–3)',
    permissions: ['dashboard', 'inventory', 'inventory_edit', 'documents', 'doc_dispatch', 'customers', 'analytics', 'analytics_export', 'claims', 'claims_edit']
  },
  delivery: {
    id: 'delivery',
    name: 'วิชัย (พนักงานส่งของ)',
    label: 'พนักงานส่งของ (Delivery)',
    desc: 'ดูและพิมพ์ PDF เฉพาะใบส่งสินค้า (DO), ดูข้อมูลติดต่อลูกค้า และยืนยันส่งแบ่งรอบ & บันทึกเคลมหน้างาน',
    permissions: ['dashboard', 'documents', 'customers', 'claims', 'claims_edit']
  }
});

const DEFAULT_DB = {
  currentRole: 'admin',
  store: {
    name: 'บริษัท เจริญทรัพย์ มั่งคั่ง จำกัด (ภูเก็ต)',
    shortName: 'เจริญทรัพย์ มั่งคั่ง',
    taxId: '0835564001289',
    address: '88/12 ถนนเทพกระษัตรี ตำบลตลาดใหญ่ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000',
    phone: '076-214-889',
    owner: 'สิทธิศักดิ์'
  },
  users: [
    { id: 1, username: 'sittisak', password: '1234', fullName: 'สิทธิศักดิ์ (เจ้าของกิจการ)', roleId: 'admin', active: true },
    { id: 2, username: 'somchai_sales', password: '1234', fullName: 'สมชาย ใจดี', roleId: 'sales', active: true },
    { id: 3, username: 'sudarat_fin', password: '1234', fullName: 'สุดารัตน์ บัญชีมั่นคง', roleId: 'finance', active: true },
    { id: 4, username: 'kittipong_wh', password: '1234', fullName: 'กิตติพงษ์ คุมคลัง', roleId: 'warehouse', active: true },
    { id: 5, username: 'wichai_delv', password: '1234', fullName: 'วิชัย ขนส่งไว', roleId: 'delivery', active: true }
  ],
  categories: [
    'กระดาษและสมุด',
    'ปากกาและเครื่องเขียน',
    'แฟ้มและอุปกรณ์จัดเก็บ',
    'อุปกรณ์สำนักงานอื่นๆ'
  ],
  products: [
    { id: 1, sku: 'STN-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', category: 'กระดาษและสมุด', unit: 'แพ็ค', price: 620, cost: 490, stock: 145, minStock: 30 },
    { id: 2, sku: 'STN-002', name: 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', category: 'ปากกาและเครื่องเขียน', unit: 'แพ็ค', price: 240, cost: 175, stock: 18, minStock: 25 },
    { id: 3, sku: 'STN-003', name: 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', category: 'แฟ้มและอุปกรณ์จัดเก็บ', unit: 'แพ็ค', price: 780, cost: 600, stock: 64, minStock: 15 },
    { id: 4, sku: 'STN-004', name: 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', category: 'กระดาษและสมุด', unit: 'แพ็ค', price: 310, cost: 220, stock: 92, minStock: 20 },
    { id: 5, sku: 'STN-005', name: 'ดินสอไม้ 2B เหลาพร้อมใช้ (แพ็ค 12 กล่อง)', category: 'ปากกาและเครื่องเขียน', unit: 'แพ็ค', price: 450, cost: 340, stock: 11, minStock: 20 },
    { id: 6, sku: 'STN-006', name: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', category: 'อุปกรณ์สำนักงานอื่นๆ', unit: 'แพ็ค', price: 200, cost: 140, stock: 110, minStock: 25 },
    { id: 7, sku: 'STN-007', name: 'ลวดเย็บกระดาษ เบอร์ 10 (แพ็ค 24 กล่องเล็ก)', category: 'อุปกรณ์สำนักงานอื่นๆ', unit: 'แพ็ค', price: 260, cost: 185, stock: 9, minStock: 15 },
    { id: 8, sku: 'STN-008', name: 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', category: 'แฟ้มและอุปกรณ์จัดเก็บ', unit: 'แพ็ค', price: 340, cost: 245, stock: 75, minStock: 20 }
  ],
  customers: [
    { id: 1, code: 'CUS-001', name: 'ร้านภูเก็ตเครื่องเขียน สาขาเมือง', taxId: '0835558004512', phone: '076-223-104', address: '45 ถ.รัษฎา ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000' },
    { id: 2, code: 'CUS-002', name: 'โรงเรียนสตรีอันดามันวิทยา', taxId: '0994000182931', phone: '076-248-900', address: '112 ถ.ดำรง ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000' },
    { id: 3, code: 'CUS-003', name: 'บริษัท อันดามัน ซัพพลาย แอนด์ โฮเทล จำกัด', taxId: '0835561009943', phone: '076-341-772', address: '209 ถ.ทวีวงศ์ ต.ป่าตอง อ.กะทู้ จ.ภูเก็ต 83150' },
    { id: 4, code: 'CUS-004', name: 'หจก. กะทู้ บุ๊คเซ็นเตอร์', taxId: '0833552001120', phone: '076-321-455', address: '77/5 ถ.วิชิตสงคราม ต.กะทู้ อ.กะทู้ จ.ภูเก็ต 83120' }
  ],
  documents: [
    {
      id: 1, docNo: 'REC-2026-001', type: 'REC', date: '2026-12-02',
      customerId: 1, vatType: 'exclusive', installments: 1,
      status: 'completed', deliveryStatus: 'delivered',
      items: [
        { productId: 1, sku: 'STN-001', name: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', qty: 30, deliveredQty: 30, price: 620 },
        { productId: 2, sku: 'STN-002', name: 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', qty: 20, deliveredQty: 20, price: 240 }
      ],
      subtotal: 23400, vatAmount: 1638, grandTotal: 25038, note: 'ชำระโอนเรียบร้อย'
    },
    {
      id: 2, docNo: 'BN-2026-001', type: 'BN', date: '2026-12-03',
      customerId: 4, vatType: 'none', installments: 1,
      status: 'pending', deliveryStatus: 'delivered',
      items: [
        { productId: 6, sku: 'STN-006', name: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', qty: 10, deliveredQty: 10, price: 200 }
      ],
      subtotal: 2000, vatAmount: 0, grandTotal: 2000, note: 'ใบวางบิลยอดรวม 2,000 บาท นัดรับเช็คภายใน 15 วัน'
    },
    {
      id: 3, docNo: 'INV-2026-002', type: 'INV', date: '2026-12-04',
      customerId: 3, vatType: 'inclusive', installments: 2,
      status: 'pending', deliveryStatus: 'partial',
      items: [
        { productId: 3, sku: 'STN-003', name: 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', qty: 25, deliveredQty: 15, price: 780 },
        { productId: 6, sku: 'STN-006', name: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', qty: 40, deliveredQty: 40, price: 200 }
      ],
      subtotal: 25700.93, vatAmount: 1799.07, grandTotal: 27500, note: 'แบ่งชำระ 2 งวด / รอส่งแฟ้มเพิ่มอีก 10 แพ็ค'
    },
    {
      id: 4, docNo: 'QT-2026-003', type: 'QT', date: '2026-12-05',
      customerId: 2, vatType: 'none', installments: 1,
      status: 'draft', deliveryStatus: 'none',
      items: [
        { productId: 4, sku: 'STN-004', name: 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', qty: 50, deliveredQty: 0, price: 310 },
        { productId: 5, sku: 'STN-005', name: 'ดินสอไม้ 2B เหลาพร้อมใช้ (แพ็ค 12 กล่อง)', qty: 10, deliveredQty: 0, price: 450 }
      ],
      subtotal: 20000, vatAmount: 0, grandTotal: 20000, note: 'ยืนราคา 15 วัน (ไม่คิด VAT)'
    },
    {
      id: 5, docNo: 'DO-2026-004', type: 'DO', date: '2026-12-06',
      customerId: 4, vatType: 'exclusive', installments: 3,
      status: 'pending', deliveryStatus: 'delivered',
      items: [
        { productId: 8, sku: 'STN-008', name: 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', qty: 15, deliveredQty: 15, price: 340 }
      ],
      subtotal: 5100, vatAmount: 357, grandTotal: 5457, note: 'พนักงานส่งของส่งมอบครบแล้ว แบ่งชำระ 3 งวด'
    }
  ],
  stockMovements: [
    { id: 1, date: '2026-12-01', sku: 'STN-001', productName: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', type: 'IN', qty: 80, ref: 'PO-2026-021', note: 'รับเข้าสต็อกต้นเดือน ธ.ค.' },
    { id: 2, date: '2026-12-01', sku: 'STN-002', productName: 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', type: 'IN', qty: 15, ref: 'PO-2026-022', note: 'เติมสต็อกหน้าร้าน' },
    { id: 3, date: '2026-12-02', sku: 'STN-006', productName: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', type: 'IN', qty: 60, ref: 'PO-2026-023', note: 'รับเข้าสต็อกเทปใส' },
    { id: 4, date: '2026-12-02', sku: 'STN-001', productName: 'กระดาษถ่ายเอกสาร A4 80 แกรม (แพ็ค 5 รีม)', type: 'OUT', qty: -30, ref: 'REC-2026-001', note: 'ตัดสต็อกขายอัตโนมัติ' },
    { id: 5, date: '2026-12-02', sku: 'STN-002', productName: 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', type: 'OUT', qty: -20, ref: 'REC-2026-001', note: 'ตัดสต็อกขายอัตโนมัติ' },
    { id: 6, date: '2026-12-03', sku: 'STN-006', productName: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', type: 'OUT', qty: -10, ref: 'BN-2026-001', note: 'ตัดสต็อกจากใบวางบิล 2,000 บาท' },
    { id: 7, date: '2026-12-04', sku: 'STN-003', productName: 'แฟ้มสันกว้าง 3 นิ้ว สีดำ (แพ็ค 12 เล่ม)', type: 'OUT', qty: -15, ref: 'INV-2026-002', note: 'จัดส่งบางส่วน (Partial Delivery)' },
    { id: 8, date: '2026-12-04', sku: 'STN-006', productName: 'เทปใสปิดกล่อง 2 นิ้ว 45 หลา (แพ็ค 6 ม้วน)', type: 'OUT', qty: -40, ref: 'INV-2026-002', note: 'ตัดสต็อกขายอัตโนมัติ' },
    { id: 9, date: '2026-12-05', sku: 'STN-004', productName: 'สมุดปกอ่อน เส้นบรรทัด (แพ็ค 24 เล่ม)', type: 'IN', qty: 30, ref: 'PO-2026-024', note: 'รับเข้าสมุดปกอ่อน' },
    { id: 10, date: '2026-12-06', sku: 'STN-008', productName: 'แฟ้มซองพลาสติกใส A4 (แพ็ค 100 ซอง)', type: 'OUT', qty: -15, ref: 'DO-2026-004', note: 'ตัดสต็อกใบส่งสินค้า' }
  ],
  claims: [
    { id: 1, claimNo: 'CLM-2026-001', date: '2026-12-05', docNo: 'REC-2026-001', customerName: 'ร้านภูเก็ตเครื่องเขียน สาขาเมือง', sku: 'STN-002', productName: 'ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (แพ็ค 50 ด้าม)', qty: 2, reason: 'หมึกซึม/กล่องบุบจากการขนส่ง', actionType: 'defect', status: 'approved' }
  ],
  monthlyStats: [
    { month: 'ม.ค.', sales2026: 185000, cost2026: 132000, sales2025: 152000 },
    { month: 'ก.พ.', sales2026: 215000, cost2026: 158000, sales2025: 179000 },
    { month: 'มี.ค.', sales2026: 162000, cost2026: 118000, sales2025: 168000 },
    { month: 'เม.ย.', sales2026: 248000, cost2026: 175000, sales2025: 194000 },
    { month: 'พ.ค.', sales2026: 295000, cost2026: 205000, sales2025: 230000 },
    { month: 'มิ.ย.', sales2026: 224000, cost2026: 164000, sales2025: 210000 },
    { month: 'ก.ค.', sales2026: 268000, cost2026: 189000, sales2025: 225000 },
    { month: 'ส.ค.', sales2026: 240000, cost2026: 172000, sales2025: 215000 },
    { month: 'ก.ย.', sales2026: 312000, cost2026: 228000, sales2025: 265000 },
    { month: 'ต.ค.', sales2026: 278000, cost2026: 195000, sales2025: 248000 },
    { month: 'พ.ย.', sales2026: 356000, cost2026: 242000, sales2025: 292000 },
    { month: 'ธ.ค.', sales2026: 318000, cost2026: 219000, sales2025: 275000 }
  ]
};

const SESSION_KEY = 'mangkang_flow_session_v3';
const CUSTOM_CATEGORIES_KEY = 'mangkang_flow_custom_categories_v3';
function resolveApiBaseUrl() {
  if (typeof window !== 'undefined' && window.location && /\/frontend(\/|$)/.test(window.location.pathname)) {
    return '../backend/api/api.php';
  }
  return 'api/api.php';
}
const API_BASE_URL = resolveApiBaseUrl();
let __lastServerDataJson = null;
let __serverLoadFailed = false;

function isServerMode() {
  return typeof window !== 'undefined' && window.location &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:');
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function saveSession(db) {
  try {
    const session = {
      currentRole: (db && db.currentRole) ? db.currentRole : 'admin'
    };
    if (db && db.currentUser) {
      session.currentUser = db.currentUser;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('saveSession error:', err);
  }
}

function extractServerPayload(db) {
  return {
    store: db.store,
    users: db.users,
    categories: db.categories,
    products: db.products,
    customers: db.customers,
    documents: db.documents,
    stockMovements: db.stockMovements,
    claims: db.claims,
    monthlyStats: db.monthlyStats
  };
}

function applySessionToDB(data) {
  const session = loadSession();
  if (session && session.currentUser) {
    data.currentUser = session.currentUser;
  } else {
    delete data.currentUser;
  }
  data.currentRole = (session && session.currentRole) || data.currentRole || 'admin';
  return data;
}

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const result = [];
    arr.forEach(item => {
      const cat = String(item || '').trim();
      if (cat && !seen.has(cat)) {
        seen.add(cat);
        result.push(cat);
      }
    });
    return result;
  } catch (err) {
    return [];
  }
}

function saveCustomCategories(categories) {
  try {
    const seen = new Set();
    const clean = [];
    (Array.isArray(categories) ? categories : []).forEach(item => {
      const cat = String(item || '').trim();
      if (cat && !seen.has(cat)) {
        seen.add(cat);
        clean.push(cat);
      }
    });
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(clean));
  } catch (err) {
    console.error('saveCustomCategories error:', err);
  }
}

function addCustomCategory(name) {
  const clean = String(name || '').trim();
  if (!clean) return false;
  const list = loadCustomCategories();
  if (!list.includes(clean)) {
    list.push(clean);
    saveCustomCategories(list);
  }
  return true;
}

function mergeCategoriesIntoDB(data) {
  const seen = new Set();
  const merged = [];
  const pushUnique = (val) => {
    const cat = String(val || '').trim();
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      merged.push(cat);
    }
  };
  (Array.isArray(data.categories) ? data.categories : []).forEach(pushUnique);
  (Array.isArray(data.products) ? data.products : []).forEach(p => pushUnique(p && p.category));
  loadCustomCategories().forEach(pushUnique);
  data.categories = merged;
  return data;
}

function loadLocalFallbackDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const clone = JSON.parse(JSON.stringify(DEFAULT_DB));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
      return mergeCategoriesIntoDB(clone);
    }
    return mergeCategoriesIntoDB(JSON.parse(raw));
  } catch (err) {
    return mergeCategoriesIntoDB(JSON.parse(JSON.stringify(DEFAULT_DB)));
  }
}

function loadDB() {
  if (isServerMode()) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `${API_BASE_URL}?action=load&_t=${Date.now()}`, false);
      xhr.send(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        if (data && typeof data === 'object' && !data.error) {
          __serverLoadFailed = false;
          mergeCategoriesIntoDB(data);
          __lastServerDataJson = JSON.stringify(extractServerPayload(data));
          return applySessionToDB(data);
        }
      }
      throw new Error(`HTTP ${xhr.status}`);
    } catch (err) {
      console.error('loadDB API error, falling back to local data:', err);
      __serverLoadFailed = true;
      return applySessionToDB(loadLocalFallbackDB());
    }
  }
  return loadLocalFallbackDB();
}

function saveDB(db) {
  if (isServerMode()) {
    saveSession(db);
    if (__serverLoadFailed) {
      return;
    }
    const payloadJson = JSON.stringify(extractServerPayload(db));
    if (payloadJson === __lastServerDataJson) {
      return;
    }
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}?action=save`, false);
      xhr.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
      xhr.send(payloadJson);
      if (xhr.status >= 200 && xhr.status < 300) {
        const res = JSON.parse(xhr.responseText || '{}');
        if (res && res.ok) {
          __lastServerDataJson = payloadJson;
          return;
        }
      }
      throw new Error(`HTTP ${xhr.status}: ${xhr.responseText || ''}`);
    } catch (err) {
      console.error('saveDB API error:', err);
      if (typeof showToast === 'function') {
        showToast('บันทึกข้อมูลลงฐานข้อมูลไม่สำเร็จ');
      }
    }
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function loginViaAPI(username, password) {
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}?action=login`, false);
    xhr.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
    xhr.send(JSON.stringify({ username, password }));
    const parsed = JSON.parse(xhr.responseText || '{}');
    return {
      ok: Boolean(parsed.ok),
      user: parsed.user || null,
      error: parsed.error || ''
    };
  } catch (err) {
    console.error('loginViaAPI error:', err);
    return {
      ok: false,
      user: null,
      error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ฐานข้อมูลได้'
    };
  }
}
function formatMoney(num) { return '฿' + Number(num || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function formatNumber(num) { return Number(num || 0).toLocaleString('th-TH'); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function currentMonthStr() { return new Date().toISOString().slice(0, 7); }

function calculateVat(rawSum, vatType) {
  const sum = Number(rawSum || 0);
  if (vatType === 'exclusive') {
    const vat = +(sum * 0.07).toFixed(2);
    return { subtotal: sum, vatAmount: vat, grandTotal: +(sum + vat).toFixed(2) };
  }
  if (vatType === 'inclusive') {
    const subtotal = +(sum / 1.07).toFixed(2);
    const vat = +(sum - subtotal).toFixed(2);
    return { subtotal, vatAmount: vat, grandTotal: sum };
  }
  return { subtotal: sum, vatAmount: 0, grandTotal: sum };
}

function vatTypeLabel(type) {
  if (type === 'exclusive') return 'VAT แยกนอก 7%';
  if (type === 'inclusive') return 'VAT รวมใน 7%';
  return 'ไม่คิด VAT';
}

function docTypeLabel(type) {
  const map = { QT: 'ใบเสนอราคา', INV: 'ใบแจ้งหนี้', BN: 'ใบวางบิล', DO: 'ใบส่งสินค้า', REC: 'ใบเสร็จรับเงิน' };
  return map[type] || type;
}

function generateNextSKU(db) {
  const nums = db.products.map(p => parseInt((p.sku || '').replace(/\D/g, ''), 10) || 0);
  return 'STN-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}

function generateNextCustomerCode(db) {
  const nums = db.customers.map(c => parseInt((c.code || '').replace(/\D/g, ''), 10) || 0);
  return 'CUS-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}

function generateNextDocNo(db, type) {
  const year = new Date().getFullYear();
  const prefix = `${type}-${year}-`;
  const nums = (db.documents || [])
    .filter(d => d.type === type && typeof d.docNo === 'string' && d.docNo.startsWith(prefix))
    .map(d => parseInt(d.docNo.slice(prefix.length), 10) || 0);
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

function generateNextClaimNo(db) {
  const year = new Date().getFullYear();
  const prefix = `CLM-${year}-`;
  const nums = (db.claims || [])
    .filter(c => typeof c.claimNo === 'string' && c.claimNo.startsWith(prefix))
    .map(c => parseInt(c.claimNo.slice(prefix.length), 10) || 0);
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

function hasPermission(db, perm) {
  const role = ROLES[db.currentRole] || ROLES.admin;
  return role.permissions.includes(perm);
}

function getStockStatusInfo(stock, minStock) {
  const s = Number(stock || 0);
  const m = Number(minStock || 0);
  if (s < 0) return { code: 'backorder', label: 'ติดค้าง', pillClass: 'pill-backorder', isDangerNum: true };
  if (s === 0) return { code: 'out', label: 'หมด', pillClass: 'pill-danger', isDangerNum: true };
  if (s <= m) return { code: 'low', label: 'ใกล้หมด', pillClass: 'pill-warning', isDangerNum: false };
  return { code: 'ok', label: 'พร้อมขาย', pillClass: 'pill-success', isDangerNum: false };
}

function getStockAtDate(db, product, targetDate) {
  let stock = product.stock;
  db.stockMovements.forEach(m => {
    if (m.sku === product.sku && m.date > targetDate) {
      stock -= m.qty;
    }
  });
  return stock;
}

function getStockCardMovementReport(db, yearMonth) {
  const monthPrefix = yearMonth || currentMonthStr();
  const endOfMonth = monthPrefix + '-31';

  return db.products.map(p => {
    const closingStock = getStockAtDate(db, p, endOfMonth);
    let totalIn = 0;
    let totalOut = 0;

    db.stockMovements.forEach(m => {
      if (m.sku === p.sku && m.date.startsWith(monthPrefix)) {
        if (m.qty > 0) totalIn += m.qty;
        else if (m.qty < 0) totalOut += Math.abs(m.qty);
      }
    });

    const openingStock = closingStock - totalIn + totalOut;

    return { sku: p.sku, name: p.name, openingStock, totalIn, totalOut, closingStock };
  });
}

function exportToCSV(filename, headers, rows) {
  const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvLines = [headers.map(escapeCell).join(','), ...rows.map(r => r.map(escapeCell).join(','))];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

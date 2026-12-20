function showToast(message) {
  let toast = document.getElementById('global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function isPageReadOnly(db, activePage) {
  if (activePage === 'inventory') return !hasPermission(db, 'inventory_edit');
  if (activePage === 'customers') return !hasPermission(db, 'customers_edit');
  if (activePage === 'claims') return !hasPermission(db, 'claims_edit');
  if (activePage === 'analytics') return !hasPermission(db, 'analytics_export');
  if (activePage === 'documents') {
    return !hasPermission(db, 'doc_create')
      && !hasPermission(db, 'billing')
      && !hasPermission(db, 'doc_dispatch')
      && !hasPermission(db, 'void')
      && !hasPermission(db, 'void_qt');
  }
  return false;
}

function initLayout(activePage, pageTitle, pageSubtitle) {
  const db = loadDB();
  const activeUser = db.currentUser && Array.isArray(db.users)
    ? db.users.find(u => u.id === db.currentUser.id && u.active !== false)
    : null;
  if (!activeUser) {
    if (db.currentUser) {
      delete db.currentUser;
      saveDB(db);
    }
    if (document.body) document.body.style.visibility = 'hidden';
    window.location.replace('login.html');
    return false;
  }
  if (db.currentRole !== activeUser.roleId || db.currentUser.roleId !== activeUser.roleId) {
    db.currentRole = activeUser.roleId;
    db.currentUser.roleId = activeUser.roleId;
    saveDB(db);
  }
  if (activePage !== 'dashboard' && !hasPermission(db, activePage)) {
    if (document.body) document.body.style.visibility = 'hidden';
    window.location.replace('index.html');
    return false;
  }

  const role = ROLES[db.currentRole] || ROLES.admin;
  const canSettings = hasPermission(db, 'settings');
  const canAnalytics = hasPermission(db, 'analytics');
  const lowStockItems = db.products.filter(p => p.stock <= p.minStock);
  const pendingPartial = db.documents.filter(d => d.deliveryStatus === 'partial' && d.status !== 'void' && !d.isConverted).length;

  const navItems = [
    {
      id: 'dashboard', href: 'index.html', label: 'ภาพรวม (Dashboard)', perm: 'dashboard',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`
    },
    {
      id: 'inventory', href: 'inventory.html', label: 'คลังสินค้า (แพ็ค)', perm: 'inventory',
      badge: lowStockItems.length > 0 ? lowStockItems.length : '',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`
    },
    {
      id: 'documents', href: 'documents.html', label: 'เอกสารขาย & วางบิล', perm: 'documents',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
    },
    {
      id: 'customers', href: 'customers.html', label: 'ฐานข้อมูลลูกค้า', perm: 'customers',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
    },
    {
      id: 'analytics', href: 'analytics.html', label: 'รายงาน & สรุปยอด', perm: 'analytics',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`
    },
    {
      id: 'claims', href: 'claims.html', label: 'ส่งแบ่งรอบ & เคลม', perm: 'claims',
      badge: pendingPartial > 0 ? pendingPartial : '',
      icon: `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`
    }
  ];

  const sidebarEl = document.getElementById('app-sidebar');
  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <div>
        <a href="index.html" class="brand-box">
          <div class="brand-logo">M</div>
          <div class="brand-text">
            <h1>Mangkang Flow</h1>
            <span>Charoensup Wealth</span>
          </div>
        </a>
        <nav class="nav-menu">
          ${navItems.filter(item => hasPermission(db, item.perm)).map(item => `
            <a href="${item.href}" class="nav-item ${item.id === activePage ? 'active' : ''}" title="${item.label}">
              <span class="nav-item-left">${item.icon}<span>${item.label}</span></span>
              ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
            </a>
          `).join('')}
        </nav>
      </div>

      ${canSettings ? `
      <div class="sidebar-footer">
        <a href="settings.html" class="nav-item ${activePage === 'settings' ? 'active' : ''}" title="ตั้งค่า & บทบาท (5 สิทธิ์)">
          <span class="nav-item-left">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>ตั้งค่า & บทบาท (5 สิทธิ์)</span>
          </span>
        </a>
      </div>` : ''}
    `;
  }

  const topbarEl = document.getElementById('app-topbar');
  if (topbarEl) {
    topbarEl.innerHTML = `
      <div class="topbar-left">
        <button class="mobile-menu-btn" id="mobile-menu-toggle">☰</button>
        <div>
          <div class="page-title-row">
            <h2 class="page-title">${pageTitle}</h2>
            ${isPageReadOnly(db, activePage) ? '<span class="readonly-badge">โหมดดูอย่างเดียว (Read-Only)</span>' : ''}
          </div>
          <div class="page-subtitle">${pageSubtitle || db.store.name}</div>
        </div>
      </div>

      <div class="topbar-right">
        <div class="search-box">
          <svg width="16" height="16" fill="none" stroke="#7C879E" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="global-search-input" placeholder="ค้นหาสินค้า...">
        </div>

        <div class="profile-dropdown-wrap">
          <button class="icon-btn" id="notif-toggle-btn" title="แจ้งเตือนสต็อกใกล้หมด">
            <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            ${lowStockItems.length > 0 ? '<span class="notif-dot"></span>' : ''}
          </button>
          <div class="dropdown-panel" id="notif-dropdown">
            <div class="dropdown-title">แจ้งเตือนสต็อกใกล้หมด (${lowStockItems.length})</div>
            ${lowStockItems.length === 0
              ? '<div style="padding:10px;font-size:13px;color:var(--text-muted)">สต็อกสินค้าปกติทุกรายการ</div>'
              : lowStockItems.map(p => `
                  <a href="${canAnalytics ? 'analytics.html?tab=low-stock' : '#'}"${canAnalytics ? '' : ' data-blocked="1" aria-disabled="true" title="บทบาทปัจจุบันไม่มีสิทธิ์เข้าถึง"'} style="display:block;padding:9px 10px;border-radius:10px;text-decoration:none;color:var(--text-main);background:#FFF6F7;margin-bottom:6px;font-size:12.5px">
                    <strong>${p.sku} ${p.name}</strong><br>
                    <span style="color:var(--danger-text)">คงเหลือ ${p.stock} แพ็ค (ขั้นต่ำ ${p.minStock} แพ็ค)</span>
                  </a>
                `).join('')
            }
          </div>
        </div>

        <div class="profile-dropdown-wrap">
          <button class="profile-btn" id="profile-toggle-btn">
            <div class="avatar-circle">
              <svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
            <div class="profile-info">
              <span class="profile-name">${role.label} ▾</span>
            </div>
          </button>
          <div class="dropdown-panel profile-menu-compact" id="profile-dropdown">
            <a href="login.html?logout=1" class="dropdown-logout-btn">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>ออกจากระบบ</span>
            </a>
          </div>
        </div>
      </div>
    `;

    const notifBtn = document.getElementById('notif-toggle-btn');
    const notifPanel = document.getElementById('notif-dropdown');
    const profBtn = document.getElementById('profile-toggle-btn');
    const profPanel = document.getElementById('profile-dropdown');

    notifBtn.addEventListener('click', (e) => { e.stopPropagation(); profPanel.classList.remove('open'); notifPanel.classList.toggle('open'); });
    notifPanel.addEventListener('click', (e) => {
      if (e.target.closest('a[data-blocked="1"]')) {
        e.preventDefault();
        showToast('บทบาทปัจจุบันไม่มีสิทธิ์เข้าถึงหน้านี้');
      }
    });
    profBtn.addEventListener('click', (e) => { e.stopPropagation(); notifPanel.classList.remove('open'); profPanel.classList.toggle('open'); });
    document.addEventListener('click', () => { notifPanel.classList.remove('open'); profPanel.classList.remove('open'); });

    const menuBtn = document.getElementById('mobile-menu-toggle');
    if (menuBtn) menuBtn.addEventListener('click', () => sidebarEl.classList.toggle('mobile-open'));

    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          if (!hasPermission(db, 'inventory')) {
            showToast('บทบาทปัจจุบันไม่มีสิทธิ์เข้าถึงหน้าคลังสินค้า');
            return;
          }
          window.location.href = 'inventory.html?q=' + encodeURIComponent(searchInput.value.trim());
        }
      });
    }
  }
  return true;
}

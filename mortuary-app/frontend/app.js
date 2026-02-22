const state = {
  admissions: load('admissions', []),
  discharges: load('discharges', []),
  finance: load('finance', []),
  users: load('users', [
    { name: 'System Administrator', role: 'Administrator', username: 'admin' }
  ]),
  inventory: load('inventory', [
    { item: 'Body Bag', category: 'Supplies', quantity: 18, reorder: 10 }
  ]),
  loggedInUser: null
};

const rolesWithAdminTab = new Set(['Administrator']);
const tabs = [
  { id: 'admissionTab', label: 'Admission' },
  { id: 'dischargeTab', label: 'Discharge' },
  { id: 'financialTab', label: 'Financial' },
  { id: 'reportsTab', label: 'Reports' },
  { id: 'adminTab', label: 'Access & Inventory', adminOnly: true }
];

const badge = document.getElementById('syncBadge');
const currentUser = document.getElementById('currentUser');
const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');
const appContainer = document.getElementById('appContainer');
const tabsContainer = document.getElementById('tabs');

const admissionForm = document.getElementById('admissionForm');
const generatedTag = document.getElementById('generatedTag');
const dischargeForm = document.getElementById('dischargeForm');
const financialForm = document.getElementById('financialForm');
const userForm = document.getElementById('userForm');
const inventoryForm = document.getElementById('inventoryForm');

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function renderSyncState() {
  badge.textContent = navigator.onLine ? 'Online' : 'Offline mode';
  badge.style.background = navigator.onLine ? '#2e8b57' : '#cc7a00';
}

function nextTag(prefix = 'MOR') {
  const cleanPrefix = prefix.trim().toUpperCase() || 'MOR';
  const sequence = String(state.admissions.length + 1).padStart(5, '0');
  return `${cleanPrefix}-${new Date().getFullYear()}-${sequence}`;
}

function refreshGeneratedTag() {
  const prefix = document.getElementById('tagPrefix').value;
  generatedTag.value = nextTag(prefix);
}

function activateTab(targetId) {
  document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.add('hidden'));
  document.getElementById(targetId).classList.remove('hidden');
  tabsContainer.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === targetId);
  });
}

function renderTabs() {
  tabsContainer.innerHTML = '';
  const isAdmin = rolesWithAdminTab.has(state.loggedInUser?.role);
  tabs
    .filter((tab) => !tab.adminOnly || isAdmin)
    .forEach((tab, index) => {
      const button = document.createElement('button');
      button.textContent = tab.label;
      button.dataset.tab = tab.id;
      if (index === 0) button.classList.add('active');
      button.addEventListener('click', () => activateTab(tab.id));
      tabsContainer.appendChild(button);
    });

  if (!isAdmin) {
    document.getElementById('adminTab').classList.add('hidden');
  }
  activateTab('admissionTab');
}

function renderTable(target, rows, columns) {
  const root = document.getElementById(target);
  if (!rows.length) {
    root.innerHTML = '<p class="hint">No records yet.</p>';
    return;
  }
  const header = columns.map((column) => `<th>${column.label}</th>`).join('');
  const body = rows
    .map((row) => {
      const cells = columns.map((column) => `<td>${row[column.key] ?? ''}</td>`).join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  root.innerHTML = `<table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderAdmissions() {
  renderTable('admissionList', state.admissions, [
    { key: 'tag', label: 'Tag' },
    { key: 'name', label: 'Name' },
    { key: 'dod', label: 'Date of Death' },
    { key: 'ward', label: 'Ward' },
    { key: 'contact', label: 'Contact' }
  ]);
}

function renderDischarges() {
  renderTable('dischargeList', state.discharges, [
    { key: 'tag', label: 'Tag' },
    { key: 'releaseDate', label: 'Release Date' },
    { key: 'releasedTo', label: 'Released To' },
    { key: 'reference', label: 'Reference' }
  ]);
}

function renderFinance() {
  renderTable('financialList', state.finance, [
    { key: 'tag', label: 'Tag' },
    { key: 'total', label: 'Total Bill' },
    { key: 'paid', label: 'Paid' },
    { key: 'balance', label: 'Balance' },
    { key: 'method', label: 'Method' }
  ]);
}

function renderAdmin() {
  renderTable('userList', state.users, [
    { key: 'name', label: 'Name' },
    { key: 'role', label: 'Role' },
    { key: 'username', label: 'Username' }
  ]);
  renderTable('inventoryList', state.inventory, [
    { key: 'item', label: 'Item' },
    { key: 'category', label: 'Category' },
    { key: 'quantity', label: 'Quantity' },
    { key: 'reorder', label: 'Reorder Level' }
  ]);
}

function renderReports() {
  const dischargedTags = new Set(state.discharges.map((item) => item.tag));
  const unpaidCount = state.finance.filter((item) => Number(item.balance) > 0).length;
  const linkedFinanceCount = state.finance.filter((item) =>
    state.admissions.some((admission) => admission.tag === item.tag)
  ).length;

  document.getElementById('reportCards').innerHTML = `
    <article class="report-card"><span>Total Admissions</span><strong>${state.admissions.length}</strong></article>
    <article class="report-card"><span>Total Discharges</span><strong>${state.discharges.length}</strong></article>
    <article class="report-card"><span>Currently in Mortuary</span><strong>${state.admissions.length - dischargedTags.size}</strong></article>
    <article class="report-card"><span>Financial Records Linked by Tag</span><strong>${linkedFinanceCount}</strong></article>
    <article class="report-card"><span>Unsettled Accounts</span><strong>${unpaidCount}</strong></article>
    <article class="report-card"><span>Inventory Items</span><strong>${state.inventory.length}</strong></article>
  `;
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!username || !password) {
    loginMessage.textContent = 'Username and password are required.';
    return;
  }

  const user = state.users.find((item) => item.username.toLowerCase() === username.toLowerCase());
  if (!user) {
    loginMessage.textContent = 'Access denied: user is not registered.';
    return;
  }

  state.loggedInUser = user;
  currentUser.textContent = `${user.name} (${user.role})`;
  appContainer.classList.remove('hidden');
  loginMessage.textContent = 'Login successful.';
  renderTabs();
  renderAll();
});

document.getElementById('tagPrefix').addEventListener('input', refreshGeneratedTag);

admissionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const record = {
    tag: generatedTag.value,
    name: document.getElementById('deceasedName').value,
    dob: document.getElementById('dob').value,
    dod: document.getElementById('dod').value,
    ward: document.getElementById('ward').value,
    contact: document.getElementById('contactPerson').value,
    notes: document.getElementById('admissionNotes').value
  };
  state.admissions.push(record);
  save('admissions', state.admissions);
  admissionForm.reset();
  document.getElementById('tagPrefix').value = 'MOR';
  refreshGeneratedTag();
  renderAdmissions();
  renderReports();
});

dischargeForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const tag = document.getElementById('dischargeTag').value.trim();
  const hasAdmission = state.admissions.some((entry) => entry.tag === tag);
  if (!hasAdmission) {
    alert('Tag number not found in admission records.');
    return;
  }
  state.discharges.push({
    tag,
    releaseDate: document.getElementById('releaseDate').value,
    releasedTo: document.getElementById('releasedTo').value,
    reference: document.getElementById('releaseRef').value,
    notes: document.getElementById('dischargeNotes').value
  });
  save('discharges', state.discharges);
  dischargeForm.reset();
  renderDischarges();
  renderReports();
});

financialForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const tag = document.getElementById('financeTag').value.trim();
  const hasAdmission = state.admissions.some((entry) => entry.tag === tag);
  if (!hasAdmission) {
    alert('Finance entry must reference an admitted tag number.');
    return;
  }

  const admissionFee = Number(document.getElementById('admissionFee').value);
  const storageFee = Number(document.getElementById('storageFee').value);
  const dischargeFee = Number(document.getElementById('dischargeFee').value);
  const paid = Number(document.getElementById('amountPaid').value);
  const total = admissionFee + storageFee + dischargeFee;

  state.finance.push({
    tag,
    total: total.toFixed(2),
    paid: paid.toFixed(2),
    balance: (total - paid).toFixed(2),
    method: document.getElementById('paymentMethod').value
  });
  save('finance', state.finance);
  financialForm.reset();
  renderFinance();
  renderReports();
});

userForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!rolesWithAdminTab.has(state.loggedInUser?.role)) {
    alert('Only administrators can add users.');
    return;
  }
  const entry = {
    name: document.getElementById('newUserName').value,
    role: document.getElementById('newUserRole').value,
    username: document.getElementById('newUsername').value
  };
  state.users.push(entry);
  save('users', state.users);
  userForm.reset();
  renderAdmin();
});

inventoryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!rolesWithAdminTab.has(state.loggedInUser?.role)) {
    alert('Only administrators can manage inventory.');
    return;
  }
  state.inventory.push({
    item: document.getElementById('inventoryName').value,
    category: document.getElementById('inventoryCategory').value,
    quantity: document.getElementById('inventoryQuantity').value,
    reorder: document.getElementById('inventoryReorder').value
  });
  save('inventory', state.inventory);
  inventoryForm.reset();
  renderAdmin();
  renderReports();
});

function renderAll() {
  refreshGeneratedTag();
  renderAdmissions();
  renderDischarges();
  renderFinance();
  renderAdmin();
  renderReports();
}

window.addEventListener('online', renderSyncState);
window.addEventListener('offline', renderSyncState);
renderSyncState();
renderAll();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

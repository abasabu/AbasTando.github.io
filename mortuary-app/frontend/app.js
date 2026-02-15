const flowContent = {
  intake: 'Capture demographics, generate case/tag IDs, and submit initial chain-of-custody event.',
  storage: 'Every movement requires who/what/when/where/reason and signature approvals.',
  release: 'Verify recipient identity, billing status, and dual authorization before release.',
  billing: 'Generate invoice, record payment, and issue immutable receipt with print logs.',
  reports: 'Track occupancy, turnaround time, and compliance exceptions.',
  audit: 'Review create/update/delete, print/export, and role permission changes.'
};

const panel = document.getElementById('flowPanel');
const badge = document.getElementById('syncBadge');

function renderSyncState() {
  badge.textContent = navigator.onLine ? 'Online' : 'Offline mode';
  badge.style.background = navigator.onLine ? '#2e8b57' : '#cc7a00';
}

document.querySelectorAll('.card').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.flow;
    panel.innerHTML = `<h2>${btn.textContent}</h2><p>${flowContent[key]}</p>`;
  });
});

window.addEventListener('online', renderSyncState);
window.addEventListener('offline', renderSyncState);
renderSyncState();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

const designSwitch = document.getElementById('design-switch');
const designSheets = document.querySelectorAll('[data-new-design]');
const designKey = 'suf-workspace-design:' + document.body.dataset.designUser;
let modernDesign = false;

try {
  modernDesign = localStorage.getItem(designKey) === 'modern';
} catch {
  // The switch still works for the current page.
}

function applyDesign() {
  document.body.classList.toggle('suf-workspace', modernDesign);
  if (modernDesign) {
    document.documentElement.dataset.theme = 'light';
  } else {
    delete document.documentElement.dataset.theme;
  }
  for (const sheet of designSheets) sheet.media = modernDesign ? 'all' : 'not all';
  designSwitch.textContent = modernDesign ? 'Вернуться к старому дизайну' : 'Перейти на новый дизайн';
}

designSwitch.addEventListener('click', () => {
  modernDesign = !modernDesign;
  applyDesign();
  try {
    localStorage.setItem(designKey, modernDesign ? 'modern' : 'classic');
  } catch {
    // The switch still works for the current page.
  }
});
applyDesign();

const transferTrigger = document.getElementById('open-transfer-history');
if (transferTrigger) {
  const dialog = document.getElementById('transfer-history');
  const content = document.getElementById('transfer-history-content');
  const status = document.getElementById('transfer-history-status');
  let pendingRequest;

  async function loadTransfers(url) {
    pendingRequest?.abort();
    const request = new AbortController();
    pendingRequest = request;
    content.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.textContent = 'Загрузка…';
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok || response.redirected) throw new Error('Transfer history unavailable');
      const html = await response.text();
      const report = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-transfer-report]');
      if (!report) throw new Error('Transfer report missing');
      if (request.signal.aborted) return;
      const restoreFocus = content.contains(document.activeElement);
      content.replaceChildren(report);
      if (restoreFocus) content.focus();
      status.hidden = true;
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Не удалось загрузить историю. Попробуйте ещё раз.';
    } finally {
      if (pendingRequest === request) content.removeAttribute('aria-busy');
    }
  }

  transferTrigger.addEventListener('click', () => {
    content.replaceChildren();
    dialog.showModal();
    loadTransfers(transferTrigger.dataset.url);
  });
  content.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(event.target.action);
    url.search = new URLSearchParams(new FormData(event.target));
    loadTransfers(url);
  });
  dialog.addEventListener('close', () => pendingRequest?.abort());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

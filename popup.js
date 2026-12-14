const $ = (s) => document.querySelector(s);
const rulesEl = $('#rules');
const tpl = $('#rule-tpl');
let state = { enabled: true, rules: [] };
let saveTimer = 0;

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => chrome.storage.local.set(state), 200);
}

function validate(rule) {
  if (!rule.selector.trim()) return 'Selector is required.';
  try { document.createDocumentFragment().querySelector(rule.selector); }
  catch (e) { return 'Invalid CSS selector.'; }
  return '';
}

function render() {
  $('#enabled').checked = state.enabled;
  rulesEl.textContent = '';
  $('#empty').hidden = state.rules.length > 0;

  state.rules.forEach((rule, i) => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const err = node.querySelector('.err');
    node.classList.toggle('off', !rule.enabled);
    err.textContent = validate(rule);

    node.querySelectorAll('[data-k]').forEach((input) => {
      const k = input.dataset.k;
      if (input.type === 'checkbox') input.checked = !!rule[k];
      else input.value = rule[k] ?? '';
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
        rule[k] = input.type === 'checkbox' ? input.checked
          : input.type === 'number' ? Number(input.value) || 0
          : input.value;
        node.classList.toggle('off', !rule.enabled);
        err.textContent = validate(rule);
        save();
      });
    });

    node.querySelector('.del').addEventListener('click', () => {
      state.rules.splice(i, 1);
      save();
      render();
    });
    rulesEl.appendChild(node);
  });
}

$('#enabled').addEventListener('change', (e) => {
  state.enabled = e.target.checked;
  save();
});

$('#add').addEventListener('click', async () => {
  let url = '';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const u = new URL(tab.url);
    if (u.protocol.startsWith('http')) url = u.origin + '/*';
  } catch (e) {}
  state.rules.push({
    name: url ? new URL(url.slice(0, -1)).hostname : 'New rule',
    enabled: true,
    url,
    selector: '',
    text: '',
    cooldown: 300,
  });
  save();
  render();
  rulesEl.lastElementChild?.querySelector('[data-k="selector"]').focus();
});

chrome.storage.local.get({ enabled: true, rules: [] }, (data) => {
  state = data;
  render();
});

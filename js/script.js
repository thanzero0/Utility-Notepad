
// ── STATE ──
let tabs = [{ id: 1, title: 'untitled.txt', content: '', saved: true }];
let activeTab = 1;
let tabCounter = 1;
let cmdMode = false;

const editor = document.getElementById('editor');
const lineNumbers = document.getElementById('line-numbers');
const modeInd = document.getElementById('mode-indicator');
const cmdInput = document.getElementById('cmd-input');
const cmdPrompt = document.getElementById('cmd-prompt');
const sbLine = document.getElementById('sb-line');
const sbCol = document.getElementById('sb-col');
const sbWords = document.getElementById('sb-words');
const sbChars = document.getElementById('sb-chars');
const currentTitle = document.getElementById('current-title');

// ── TABS ──
function renderTabs() {
  const bar = document.getElementById('tabbar');
  const newBtn = bar.querySelector('.tab-new');
  bar.querySelectorAll('.tab').forEach(t => t.remove());

  tabs.forEach(tab => {
    const el = document.createElement('button');
    el.className = 'tab' + (tab.id === activeTab ? ' active' : '');
    el.dataset.id = tab.id;
    el.innerHTML = `<span>${tab.saved ? '' : '● '}<span class="tab-name">${tab.title}</span></span><span class="tab-close" data-id="${tab.id}">✕</span>`;
    el.addEventListener('click', (e) => {
      if (e.target.classList.contains('tab-close')) { closeTab(tab.id); return; }
      switchTab(tab.id);
    });
    bar.insertBefore(el, newBtn);
  });

  currentTitle.textContent = tabs.find(t => t.id === activeTab)?.title || 'untitled.txt';
}

function switchTab(id) {
  // save current content
  const cur = tabs.find(t => t.id === activeTab);
  if (cur) cur.content = editor.value;

  activeTab = id;
  const tab = tabs.find(t => t.id === id);
  if (tab) {
    editor.value = tab.content;
    updateStats();
    updateLineNumbers();
  }
  renderTabs();
  editor.focus();
}

function newTab() {
  tabCounter++;
  tabs.push({ id: tabCounter, title: `untitled-${tabCounter}.txt`, content: '', saved: true });
  switchTab(tabCounter);
  notify('tab baru dibuat');
}

function closeTab(id) {
  if (tabs.length === 1) { editor.value = ''; tabs[0].content = ''; tabs[0].title = 'untitled.txt'; tabs[0].saved = true; renderTabs(); updateStats(); updateLineNumbers(); return; }
  tabs = tabs.filter(t => t.id !== id);
  if (activeTab === id) { activeTab = tabs[tabs.length - 1].id; editor.value = tabs.find(t=>t.id===activeTab).content; }
  renderTabs(); updateStats(); updateLineNumbers();
}

// ── LINE NUMBERS ──
function updateLineNumbers() {
  const lines = (editor.value || '').split('\n');
  const curLine = getCurrentLine();
  let html = '';
  for (let i = 1; i <= Math.max(lines.length, 1); i++) {
    html += `<span class="ln${i === curLine ? ' active' : ''}">${i}</span>`;
  }
  lineNumbers.innerHTML = html;
  // sync scroll
  lineNumbers.scrollTop = editor.scrollTop;
}

function getCurrentLine() {
  return (editor.value.substring(0, editor.selectionStart).match(/\n/g) || []).length + 1;
}
function getCurrentCol() {
  const before = editor.value.substring(0, editor.selectionStart);
  const lastNl = before.lastIndexOf('\n');
  return editor.selectionStart - lastNl;
}

// ── STATS ──
function updateStats() {
  const val = editor.value;
  const line = getCurrentLine();
  const col = getCurrentCol();
  sbLine.textContent = line;
  sbCol.textContent = col;
  sbWords.textContent = val.trim() ? val.trim().split(/\s+/).length : 0;
  sbChars.textContent = val.length;
  const tab = tabs.find(t => t.id === activeTab);
  if (tab) tab.content = val;
}

// ── SAVE ──
function saveFile() {
  const tab = tabs.find(t => t.id === activeTab);
  if (!tab) return;
  tab.content = editor.value;
  tab.saved = true;

  // Download
  const blob = new Blob([editor.value], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = tab.title;
  a.click();
  URL.revokeObjectURL(a.href);

  renderTabs();
  notify(`:w — ${tab.title} tersimpan`);
}

function markUnsaved() {
  const tab = tabs.find(t => t.id === activeTab);
  if (tab && tab.saved) { tab.saved = false; renderTabs(); }
}

// ── COMMAND MODE ──
const COMMANDS = {
  'w': () => saveFile(),
  'wq': () => { saveFile(); },
  'q': () => { closeTab(activeTab); },
  'new': () => newTab(),
  'clear': () => { editor.value = ''; updateStats(); updateLineNumbers(); notify('buffer dibersihkan'); },
  'date': () => { const d = new Date(); editor.value += d.toLocaleString('id-ID'); updateStats(); updateLineNumbers(); notify('tanggal disisipkan'); },
  'upper': () => { editor.value = editor.value.toUpperCase(); updateStats(); updateLineNumbers(); notify('teks → UPPERCASE'); },
  'lower': () => { editor.value = editor.value.toLowerCase(); updateStats(); updateLineNumbers(); notify('teks → lowercase'); },
  'sort': () => { editor.value = editor.value.split('\n').sort().join('\n'); updateStats(); updateLineNumbers(); notify('baris diurutkan'); },
  'trim': () => { editor.value = editor.value.split('\n').map(l=>l.trim()).join('\n'); updateStats(); updateLineNumbers(); notify('whitespace dibersihkan'); },
  'count': () => { const w = editor.value.trim() ? editor.value.trim().split(/\s+/).length : 0; notify(`${w} kata, ${editor.value.length} karakter`); },
};

function execCommand(raw) {
  const parts = raw.trim().split(/\s+/);
  const cmd = parts[0].toLowerCase();

  // rename: e filename.txt
  if (cmd === 'e' && parts[1]) {
    const tab = tabs.find(t => t.id === activeTab);
    if (tab) { tab.title = parts[1]; renderTabs(); notify(`renamed → ${parts[1]}`); return; }
  }

  if (COMMANDS[cmd]) { COMMANDS[cmd](); }
  else { notify(`perintah tidak dikenal: ${cmd}`); }
}

function enterCmdMode() {
  cmdMode = true;
  modeInd.textContent = 'COMMAND';
  modeInd.className = 'mode-indicator command';
  cmdPrompt.style.display = '';
  cmdInput.style.display = '';
  cmdInput.value = '';
  cmdInput.focus();
}

function exitCmdMode() {
  cmdMode = false;
  modeInd.textContent = 'INSERT';
  modeInd.className = 'mode-indicator insert';
  cmdPrompt.style.display = 'none';
  cmdInput.style.display = 'none';
  editor.focus();
}

cmdInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    execCommand(cmdInput.value);
    exitCmdMode();
  } else if (e.key === 'Escape') {
    exitCmdMode();
  }
});

// ── COMMAND PALETTE ──
const palette = document.getElementById('palette');
const paletteInput = document.getElementById('palette-input');
const paletteResults = document.getElementById('palette-results');

const PALETTE_ITEMS = [
  { label: 'Simpan file', key: 'Ctrl+S', action: saveFile },
  { label: 'Tab baru', key: 'Ctrl+T', action: newTab },
  { label: 'Tutup tab', key: 'Ctrl+W', action: () => closeTab(activeTab) },
  { label: 'Mode perintah', key: ':', action: enterCmdMode },
  { label: 'Bersihkan buffer', key: ':clear', action: () => { editor.value=''; updateStats(); updateLineNumbers(); notify('buffer dibersihkan'); } },
  { label: 'Sisipkan tanggal', key: ':date', action: () => { editor.value += new Date().toLocaleString('id-ID'); updateStats(); updateLineNumbers(); } },
  { label: 'Ubah ke UPPERCASE', key: ':upper', action: () => { editor.value=editor.value.toUpperCase(); updateStats(); updateLineNumbers(); } },
  { label: 'Ubah ke lowercase', key: ':lower', action: () => { editor.value=editor.value.toLowerCase(); updateStats(); updateLineNumbers(); } },
  { label: 'Urutkan baris', key: ':sort', action: () => { editor.value=editor.value.split('\n').sort().join('\n'); updateStats(); updateLineNumbers(); } },
  { label: 'Trim whitespace', key: ':trim', action: () => { editor.value=editor.value.split('\n').map(l=>l.trim()).join('\n'); updateStats(); updateLineNumbers(); } },
  { label: 'Hitung kata', key: ':count', action: () => { const w=editor.value.trim()?editor.value.trim().split(/\s+/).length:0; notify(`${w} kata, ${editor.value.length} karakter`); } },
];

let paletteSelected = 0;
let filteredItems = [...PALETTE_ITEMS];

function openPalette() {
  palette.classList.add('open');
  paletteInput.value = '';
  filteredItems = [...PALETTE_ITEMS];
  paletteSelected = 0;
  renderPalette();
  paletteInput.focus();
}

function closePalette() {
  palette.classList.remove('open');
  editor.focus();
}

function renderPalette() {
  paletteResults.innerHTML = filteredItems.map((item, i) =>
    `<div class="palette-item${i===paletteSelected?' selected':''}" data-i="${i}">
      <span class="pi-label">${item.label}</span>
      <span class="pi-key">${item.key}</span>
    </div>`
  ).join('');
  paletteResults.querySelectorAll('.palette-item').forEach(el => {
    el.addEventListener('click', () => { filteredItems[+el.dataset.i].action(); closePalette(); });
  });
}

paletteInput.addEventListener('input', () => {
  const q = paletteInput.value.toLowerCase();
  filteredItems = PALETTE_ITEMS.filter(i => i.label.toLowerCase().includes(q) || i.key.toLowerCase().includes(q));
  paletteSelected = 0;
  renderPalette();
});

paletteInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); paletteSelected = Math.min(paletteSelected+1, filteredItems.length-1); renderPalette(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); paletteSelected = Math.max(paletteSelected-1, 0); renderPalette(); }
  else if (e.key === 'Enter') { if (filteredItems[paletteSelected]) { filteredItems[paletteSelected].action(); closePalette(); } }
  else if (e.key === 'Escape') { closePalette(); }
});

// ── KEYBOARD SHORTCUTS ──
document.addEventListener('keydown', e => {
  if (palette.classList.contains('open')) return;

  if (e.ctrlKey && e.key === 's') { e.preventDefault(); saveFile(); return; }
  if (e.ctrlKey && e.key === 't') { e.preventDefault(); newTab(); return; }
  if (e.ctrlKey && e.key === 'w') { e.preventDefault(); closeTab(activeTab); return; }
  if (e.ctrlKey && e.key === 'p') { e.preventDefault(); openPalette(); return; }

  // Tab navigation Ctrl+1..9
  if (e.ctrlKey && e.key >= '1' && e.key <= '9') {
    const idx = parseInt(e.key) - 1;
    if (tabs[idx]) { e.preventDefault(); switchTab(tabs[idx].id); }
    return;
  }

  // : to enter command mode (only when editor focused and at start of line or empty)
  if (e.key === ':' && document.activeElement === editor && !cmdMode) {
    // only if not in middle of typing — check if nothing selected and colon is meaningful
    // We'll just allow it via a dedicated shortcut instead: Escape then :
  }

  if (e.key === 'Escape' && !cmdMode) {
    // flash mode indicator
    modeInd.textContent = 'NORMAL';
    setTimeout(() => { modeInd.textContent = 'INSERT'; }, 600);
  }
});

// Colon shortcut in editor
editor.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    enterCmdMode();
    e.preventDefault();
  }
  // Tab → spaces
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
    editor.selectionStart = editor.selectionEnd = start + 2;
    updateStats(); updateLineNumbers();
  }
});

// ── EDITOR EVENTS ──
editor.addEventListener('input', () => { updateStats(); updateLineNumbers(); markUnsaved(); });
editor.addEventListener('keyup', () => { updateStats(); updateLineNumbers(); });
editor.addEventListener('click', () => { updateStats(); updateLineNumbers(); });
editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });

// ── NOTIFICATION ──
let notifTimer;
function notify(msg) {
  const el = document.getElementById('notif');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// ── CLOCK ──
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  const s = String(now.getSeconds()).padStart(2,'0');
  document.getElementById('tb-time').innerHTML = `<span>${h}:${m}:${s}</span>`;
}
setInterval(updateClock, 1000);
updateClock();

// ── LOAD FROM LOCALSTORAGE ──
function loadState() {
  try {
    const saved = localStorage.getItem('tnotepad_v1');
    if (saved) {
      const state = JSON.parse(saved);
      tabs = state.tabs || tabs;
      activeTab = state.activeTab || activeTab;
      tabCounter = Math.max(...tabs.map(t=>t.id), 1);
      const tab = tabs.find(t => t.id === activeTab);
      if (tab) editor.value = tab.content;
    }
  } catch(e) {}
}

function saveState() {
  const tab = tabs.find(t => t.id === activeTab);
  if (tab) tab.content = editor.value;
  try { localStorage.setItem('tnotepad_v1', JSON.stringify({ tabs, activeTab })); } catch(e) {}
}

setInterval(saveState, 3000);
window.addEventListener('beforeunload', saveState);

// ── INIT ──
loadState();
renderTabs();
updateStats();
updateLineNumbers();
editor.focus();

// Welcome message if empty
if (!editor.value) {
  editor.value = `  notepad~ — terminal text editor
  ─────────────────────────────────────
  Ctrl+S     simpan & download file
  Ctrl+T     buka tab baru
  Ctrl+W     tutup tab
  Ctrl+P     command palette
  Escape     masuk mode perintah (:)
  
  contoh perintah:
    :w         simpan
    :clear     bersihkan semua teks
    :date      sisipkan tanggal sekarang
    :upper     ubah ke UPPERCASE
    :lower     ubah ke lowercase
    :sort      urutkan baris
    :trim      bersihkan whitespace
    :count     hitung kata & karakter
    :e nama.txt  rename file
  ─────────────────────────────────────
  hapus baris ini dan mulai menulis...
`;
  updateStats();
  updateLineNumbers();
  markUnsaved();
}
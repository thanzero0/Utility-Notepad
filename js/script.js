const editor = document.getElementById('editor');
const lnDisplay = document.getElementById('ln');
const colDisplay = document.getElementById('col');

// Update Status Bar Position
function updateCursorPos() {
  const text = editor.value;
  const cursorPos = editor.selectionStart;
  const textBeforeCursor = text.substring(0, cursorPos);
  const lines = textBeforeCursor.split('\n');
  const ln = lines.length;
  const col = lines[lines.length - 1].length + 1;

  lnDisplay.textContent = ln;
  colDisplay.textContent = col;
}

editor.addEventListener('input', updateCursorPos);
editor.addEventListener('keyup', updateCursorPos);
editor.addEventListener('click', updateCursorPos);

// Mock "File" Menu -> Download functionality
document.getElementById('menu-file').addEventListener('click', () => {
  if (confirm('Download text file?')) {
    const blob = new Blob([editor.value], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'untitled.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  }
});

// Load from localStorage
const STORAGE_KEY = 'simple_notepad_content';
editor.value = localStorage.getItem(STORAGE_KEY) || '';
updateCursorPos();

// Save to localStorage
editor.addEventListener('input', () => {
  localStorage.setItem(STORAGE_KEY, editor.value);
});

// Tab handling (insert real tab instead of changing focus)
editor.addEventListener('keydown', function(e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = this.selectionStart;
    const end = this.selectionEnd;
    
    // Insert tab character
    this.value = this.value.substring(0, start) + '\t' + this.value.substring(end);
    
    // Move cursor after tab
    this.selectionStart = this.selectionEnd = start + 1;
    updateCursorPos();
  }
});
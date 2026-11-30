// Só em desenvolvimento: tecla G mostra/esconde o grid de 4/8/12 colunas.
let overlay;
addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'g' || e.target.closest('input, textarea, [contenteditable]')) return;
  if (overlay) { overlay.remove(); overlay = null; return; }
  overlay = document.createElement('div');
  overlay.className = 'grid-debug';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `<div class="container grid">${'<span></span>'.repeat(12)}</div>`;
  document.body.append(overlay);
  const cols = getComputedStyle(document.documentElement).getPropertyValue('--cols');
  overlay.querySelectorAll('span').forEach((s, i) => (s.hidden = i >= Number(cols)));
});

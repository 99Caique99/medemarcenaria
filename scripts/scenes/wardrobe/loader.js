// Carrega a sequência em 3 passes, sem bloquear nada:
// 1) primeiro e último quadro; 2) 1 a cada 8, depois a cada 4; 3) o resto, no tempo ocioso.
// Decodifica com createImageBitmap (fora da thread principal).
const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 60));

let formatPromise;
// Testa o caminho real (createImageBitmap a partir de um blob AVIF). Alguns navegadores mostram AVIF
// numa <img> mas falham ao decodificar o blob; nesses casos a cena usa WebP em vez de travar.
export function pickFormat() {
  formatPromise ||= (async () => {
    try {
      const blob = await (await fetch('data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=')).blob();
      const bmp = await createImageBitmap(blob);
      const ok = bmp.width > 0;
      bmp.close();
      return ok ? 'avif' : 'webp';
    } catch {
      return 'webp';
    }
  })();
  return formatPromise;
}

export function saveDataMode() {
  const c = navigator.connection;
  return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || '')));
}

// Memória: os arquivos comprimidos (≈ 13–15 KB cada) ficam todos em memória, mas só uma janela
// de quadros em volta da posição atual fica decodificada. Decodificar tudo custava centenas de MB
// (720 × 1280 × 4 bytes × 110) e fazia o celular travar.
const COARSE = window.matchMedia('(pointer: coarse)').matches;
const WINDOW = COARSE ? 10 : 24;

export function createLoader(seq, onFrame) {
  const n = seq.count;
  const frames = new Array(n).fill(null);   // ImageBitmap decodificado (janela)
  const blobs = new Array(n).fill(null);    // arquivo comprimido
  const stride = saveDataMode() ? 4 : 1;
  let started = false;
  let stopped = false;
  let ext = 'avif';
  let focus = 0;
  let dir = 1;
  const queue = [];
  const fetching = new Set();
  const decoding = new Set();

  const url = (i) => `${seq.path}${String(i + 1).padStart(4, '0')}.${ext}?v=${seq.v}`;
  const allowed = (i) => i % stride === 0 || i === n - 1;
  const keep = (i) => seq.keepAll || i === 0 || i === n - 1 || Math.abs(i - focus) <= WINDOW;

  async function decode(i) {
    if (frames[i] || decoding.has(i) || !blobs[i] || stopped || !keep(i)) return;
    decoding.add(i);
    try {
      const bmp = await createImageBitmap(blobs[i]);
      if (stopped || !keep(i)) { bmp.close(); return; }
      frames[i] = bmp;
      onFrame(i);
    } catch (err) {
      if (i === 0) onFrame(-1, err);
    } finally {
      decoding.delete(i);
    }
  }

  async function fetchFrame(i) {
    if (blobs[i] || fetching.has(i) || stopped) return;
    fetching.add(i);
    try {
      const res = await fetch(url(i));
      if (!res.ok) throw new Error(res.status);
      blobs[i] = await res.blob();
      decode(i);
    } catch (err) {
      if (i === 0) onFrame(-1, err);
    } finally {
      fetching.delete(i);
    }
  }

  // decodifica primeiro o que está à frente no sentido do scroll; solta o que saiu da janela
  let scheduled = false;
  function refresh() {
    scheduled = false;
    if (stopped) return;
    for (let i = 0; i < n; i++) {
      if (frames[i] && !keep(i)) { frames[i].close(); frames[i] = null; }
    }
    let busy = decoding.size;
    for (let d = 0; d <= WINDOW && busy < 4; d++) {
      for (const i of [focus + d * dir, focus - d * dir]) {
        if (i >= 0 && i < n && blobs[i] && !frames[i] && !decoding.has(i)) { decode(i); busy++; }
      }
    }
  }
  const schedule = () => { if (!scheduled) { scheduled = true; queueMicrotask(refresh); } };

  function pump() {
    if (stopped || document.hidden) return;
    idle((deadline) => {
      let k = 0;
      while (queue.length && k < 4 && (deadline.timeRemaining() > 2 || k === 0)) { fetchFrame(queue.shift()); k++; }
      if (queue.length) pump();
    });
  }

  return {
    frames,
    async start() {
      if (started || !n) return;
      started = true;
      ext = seq.ext || await pickFormat();
      await Promise.all([fetchFrame(0), fetchFrame(n - 1)]);
      const seen = new Set([0, n - 1]);
      for (const step of [8, 4, 1]) {
        for (let i = 0; i < n; i += step) if (!seen.has(i) && allowed(i)) { seen.add(i); queue.push(i); }
      }
      pump();
      document.addEventListener('visibilitychange', pump);
    },
    setFocus(i) {
      if (i === focus) return;
      dir = i > focus ? 1 : -1;
      focus = i;
      schedule();
    },
    nearest(i) {
      if (frames[i]) return i;
      for (let d = 1; d < n; d++) {
        if (frames[i - d]) return i - d;
        if (frames[i + d]) return i + d;
      }
      return -1;
    },
    destroy() {
      stopped = true;
      queue.length = 0;
      document.removeEventListener('visibilitychange', pump);
      frames.forEach((b, i) => { if (b) { b.close(); frames[i] = null; } });
    },
  };
}

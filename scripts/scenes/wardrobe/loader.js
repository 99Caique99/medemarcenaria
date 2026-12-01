// Carrega a sequência em 3 passes, sem bloquear nada:
// 1) primeiro e último quadro; 2) 1 a cada 8, depois a cada 4; 3) o resto, no tempo ocioso.
// Decodifica com createImageBitmap (fora da thread principal).
const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 60));

let formatPromise;
export function pickFormat() {
  formatPromise ||= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width > 0 ? 'avif' : 'webp');
    img.onerror = () => resolve('webp');
    img.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  });
  return formatPromise;
}

export function saveDataMode() {
  const c = navigator.connection;
  return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || '')));
}

export function createLoader(seq, onFrame) {
  const frames = new Array(seq.count).fill(null);
  const stride = saveDataMode() ? 4 : 1;
  let started = false;
  let stopped = false;
  let ext = 'avif';
  const queue = [];
  const inFlight = new Set();

  const url = (i) => `${seq.path}${String(i + 1).padStart(4, '0')}.${ext}?v=${seq.v}`;
  const allowed = (i) => i % stride === 0 || i === seq.count - 1;

  async function load(i) {
    if (frames[i] || inFlight.has(i) || stopped) return;
    inFlight.add(i);
    try {
      const res = await fetch(url(i));
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      const bmp = await createImageBitmap(blob);
      if (stopped) { bmp.close(); return; }
      frames[i] = bmp;
      onFrame(i);
    } catch (err) {
      if (i === 0) onFrame(-1, err);
    } finally {
      inFlight.delete(i);
    }
  }

  function pump() {
    if (stopped || document.hidden) return;
    idle((deadline) => {
      let n = 0;
      while (queue.length && n < 3 && (deadline.timeRemaining() > 2 || n === 0)) { load(queue.shift()); n++; }
      if (queue.length) pump();
    });
  }

  return {
    frames,
    async start() {
      if (started || !seq.count) return;
      started = true;
      ext = await pickFormat();
      await Promise.all([load(0), load(seq.count - 1)]);
      const seen = new Set([0, seq.count - 1]);
      for (const step of [8, 4, 1]) {
        for (let i = 0; i < seq.count; i += step) if (!seen.has(i) && allowed(i)) { seen.add(i); queue.push(i); }
      }
      pump();
      document.addEventListener('visibilitychange', pump);
    },
    nearest(i) {
      if (frames[i]) return i;
      for (let d = 1; d < seq.count; d++) {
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

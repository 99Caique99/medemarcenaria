// Ponte mínima entre módulos e o Lenis (que só existe quando o motion carrega).
let lenis = null;
export const setLenis = (l) => { lenis = l; };
export const getLenis = () => lenis;
export const pauseScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

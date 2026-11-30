// Curvas do briefing (§3), idênticas às variáveis CSS --ease-out / --ease-in-out.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
export const EASE_OUT = CustomEase.create('mede-out', '0.22,1,0.36,1');
export const EASE_IN_OUT = CustomEase.create('mede-in-out', '0.65,0,0.35,1');
export const DUR = { ui: 0.5, text: 0.9, image: 1.4 };

// Já visível quando o motion carregou (depois do load)? Então não esconde:
// esconder algo que a pessoa já está vendo causaria um "pisca".
export const inView = (el) => el.getBoundingClientRect().top < innerHeight * 0.92;

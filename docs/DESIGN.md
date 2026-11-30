# MEDE Marcenaria — "Galeria"

Luxo contido. O site é uma galeria: as fotos ocupam o espaço, a tipografia é
grande e calma, e o movimento só acontece em três momentos. Nada aparece
para chamar atenção para si mesmo.

## Proibido (não reintroduzir)

Réguas, cotas, coordenadas e numeração decorativa · contadores animados e
preloader com porcentagem · fontes mono decorativas · grão/ruído · marquee ·
texto vazado gigante · cursor customizado, efeito magnético, botões que pulam ·
glassmorphism, gradientes roxo/azul, blobs, partículas, glow, sombras difusas ·
cards arredondados em grade · ícones genéricos como elemento principal ·
easing bounce/elastic · texto girado ou voando de lados diferentes · animação
de entrada em todo elemento.

## Fundamentos

| | |
|---|---|
| Cores | Só da marca (`src/styles/tokens.css`): papel `#f7f0e7`, cream `#f1e3d3`, madeira escura `#231c17`, tinta `#2e2822`, brown `#5f5549`, madeira `#85603f`, gold-deep `#cba26b` no escuro. Todos os pares de texto ≥ 4,5:1 (medidos no arquivo). |
| Fontes | Instrument Serif (títulos, um único itálico por título) + Switzer 400/500 (texto). Auto-hospedadas em `public/fonts`, com fallbacks de métricas ajustadas (CLS 0). |
| Escala | H1 3→9rem · H2 2,25→5,5rem · corpo 1→1,125rem · rótulos 0,75rem caixa alta, tracking 0,14em. Títulos com entrelinha 0,95–1 e tracking −0,02em; texto até 58ch, entrelinha 1,6. |
| Linhas e cantos | Só filetes de 1px. Cantos 0 (botão do WhatsApp 2px). |
| Grid | 4 / 8 / 12 colunas, gutter fluido, container 1600px. |
| Espaço | `--space-section: clamp(6rem, 4rem + 10vw, 13rem)`. |
| Easing | `--ease-out: cubic-bezier(0.22,1,0.36,1)` · `--ease-in-out: cubic-bezier(0.65,0,0.35,1)` (iguais no GSAP, `motion/ease.js`). Durações 0,5s (UI) · 0,9s (texto) · 1,4s (imagem). |

## Seções

- **Header:** transparente sobre o hero, sólido com filete depois de 80px, some ao rolar para baixo. Uma única `<nav>`; no celular ela vira o overlay escuro com links grandes em serifa (foco preso, Esc fecha, Lenis parado).
- **Hero:** foto de ponta a ponta (100svh), gradiente escuro só embaixo, H1 embaixo à esquerda. Sticky: o Sobre sobe por cima.
- **Sobre (claro):** foto 4:5 nas colunas 1–6, texto nas 8–11.
- **Projetos (escuro):** H2 centrado, parágrafo estreito, vídeo que expande, CTA abaixo.
- **Atendimento (claro):** texto nas colunas 2–5, imagem nas 7–12 deslocada 15vh.
- **Diferenciais:** linhas com filete; h3 à esquerda, descrição à direita; hover escurece o filete e move o h3 8px.
- **Depoimentos:** rótulo + H2 centrados; widget Shapo (depoimentos reais, nunca inventar).
- **Contato + rodapé (escuro):** H2 enorme, parágrafo e dois CTAs lado a lado; rodapé limpo com logo pequena.
- **Botões:** primário chapado, quadrado, caixa alta pequena; no hover o tom muda e a seta fina anda 4px. Secundário: texto com filete que se recolhe à direita e volta pela esquerda. `:active` opacidade 0,85. Alvos ≥ 44px. Cursor nativo.

## Motion

Só `transform`, `opacity` e `clip-path`. Texto se move no máximo 40px. Revelações rodam uma vez.
Elementos que já estão na tela quando o motion carrega não são escondidos (sem "pisca").

**Três momentos**

1. **Abertura** (`components/intro.css`, CSS puro, 1ª visita da sessão): logo por máscara (0,6s), cortina sobe `inset(0)→inset(0 0 100% 0)` (1s, ease-in-out), foto 1,12→1 (1,8s), H1 por linhas, rótulo/texto/CTAs em fade. Total 1,8s. Não espera JS.
2. **Janela do hero** (`motion/hero-scroll.js`): foto desce até 15% com zoom leve; o bloco de texto sobe mais rápido e some; o Sobre (fundo sólido) cobre o hero preso.
3. **Vídeo que expande** (`motion/media-expand.js`): no desktop o quadro começa em 55% e cresce até a altura toda da tela (pin + scrub, 120vh); no celular a moldura abre de um recorte até a largura toda. Vídeo mudo, inline, em loop, só toca visível, botão de pausa acessível.

**Padrões discretos**

| Atributo | Módulo | Efeito |
|---|---|---|
| `data-reveal="lines"` | `reveal-lines.js` | H2 por linhas com máscara (yPercent 100→0, stagger 0,1) |
| `data-reveal="fade"` / `"list"` | `reveal-lines.js` | opacidade + 24px / itens em sequência leve |
| `data-reveal="image"` | `reveal-image.js` | cortina `inset(0 0 100% 0)→inset(0)` + imagem 1,15→1 (1,4s) |
| `data-parallax` | `reveal-image.js` | imagem desliza ≤ 8% dentro da moldura |
| `data-reveal="words"` | `word-reveal.js` | palavras 20%→100% com o scroll (só Legado e Projetos). Fora da faixa o texto fica com opacidade total. |
| `data-theme="dark"` | `bg-shift.js` | `--page-bg` interpola claro ↔ escuro quando a seção escura chega ao meio da tela |

Lenis: lerp 0,09, rolagem nativa no toque. `prefers-reduced-motion`: sem abertura, sem Lenis, sem nenhuma animação de scroll.
O motion (GSAP + Lenis, ~57 KB gzip) só é baixado depois do `load` e, na 1ª visita, depois da abertura.

## Números (Lighthouse mobile, build local)

| | Antes (site original) | Galeria |
|---|---|---|
| Performance | 99 | 100 |
| Acessibilidade | 100 | 100 |
| Boas práticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 0,8s | 0,6s |
| CLS | 0 | 0 |
| JS (gzip) | — | 59 KB (2,7 KB inicial + 57 KB motion) |
| Peso total | — | 242 KB |

Relatórios: `docs/baseline-lighthouse.json` (original) e `docs/lighthouse-v2.json`.
Na abertura o texto do hero começa em opacidade 0,01 (não 0): visualmente igual, e o Chrome registra o texto já no 1º quadro em vez de no fim do fade.
O CSS (~5 KB gzip) vai embutido no HTML pelo `vite.config.js`.

## Pendências conhecidas

- **Vídeo vertical (464×832):** não dá para expandir a tela inteira na horizontal sem cortar e ampliar 3×. No desktop ele cresce até a altura da tela num quadro vertical. Com um vídeo horizontal em boa resolução (1920px+), o momento 3 pode ir de ponta a ponta.
- **Foto do hero (1440×1920, vertical):** em telas de 1920px a 2560px ela é ampliada e fica levemente macia. Uma foto horizontal de 2560px+ resolve; o plano B (janela à direita com o H1 à esquerda) não foi necessário.
- **Shapo:** o widget é de terceiros; as cores e a tipografia dele se ajustam no painel do Shapo.

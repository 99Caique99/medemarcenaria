# DESIGN — "A medida exata"

O nome MEDE vem de medir. O site é lido como uma prancha de desenho técnico de marcenaria: papel claro, linhas de 1 px, cotas, uma régua que aparece em poucos momentos e movimento lento, com peso, como uma gaveta de alto padrão fechando com amortecedor.

Todo o conteúdo (textos, links, imagens, vídeo, metadados e ordem) é o do site anterior, congelado em `content-lock.json` e conferido por `npm run test:content`.

## Tokens (`src/styles/tokens.css`)

Todas as cores derivam da paleta original (cream `#f1e3d3`, gold `#f9e4b7`, gold-deep `#cba26b`, brown `#5f5549`, highlight `#85603f`).

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--c-bg` | `#f7f0e7` (cream + branco) | papel, fundo principal | — |
| `--c-bg-alt` | `#f1e3d3` (cream) | ritmo: Atendimento e Diferenciais | — |
| `--c-ink` | `#2e2822` (brown escurecido) | texto, botão primário | 12,9:1 |
| `--c-ink-muted` | `#5f5549` (brown) | texto secundário | 6,4:1 / 5,8:1 no alt |
| `--c-accent` | `#85603f` (madeira) | itálicos dos títulos, hover, linhas | 5,0:1 / 4,45:1 no alt (só texto grande) |
| `--c-accent-ink` | madeira 85% + preto | numeração 01–07 (texto pequeno) | ≥ 5,5:1 |
| `--c-accent-2` | `#cba26b` | só linhas no claro; itálico no escuro | 7,3:1 no escuro |
| `--c-dark` | `#1f1b17` | Contato e rodapé | — |
| `--c-on-dark` | `#f9e4b7` (gold) | texto no escuro | 13,7:1 |

Tipografia fluida (`--fs-mega` 3,5→11 rem, `--fs-h2` 2,5→6 rem…), espaço em escala 4/8 (`--space-*`, `--space-section`, `--gutter`), motion (`--ease-out-expo`, `--ease-in-out-quart`, `--dur-fast/base/slow`), `--container: 1600px`, `--header-h: 72px`. Grid de 4/8/12 colunas (`.grid`, `--cols`). Em `npm run dev`, tecla **G** mostra o grid.

## Tipografia

- **Instrument Serif** (títulos): serifa de alto contraste, levemente condensada, que aguenta o H1 em tamanho monumental. O itálico marca uma palavra-chave por título (estilo apenas; texto inalterado).
- **Instrument Sans** (texto e interface): grotesca do mesmo estúdio, desenhada para acompanhar a serifa.
- **JetBrains Mono** (numeração, contador do preloader): a voz do desenho técnico.
- Auto-hospedadas em `public/fonts`, latin + latin-ext por `unicode-range`, `font-display: swap`, preload só da serifa do H1. Fallbacks com `size-adjust`/`ascent-override` medidos com fontTools (CLS ≈ 0).

## A régua (motivo assinatura)

Ticks a cada 8 px e maiores a cada 40 px, só com gradientes CSS (`.ruler`), e a cota técnica (`.cota`, linha com terminais). Sempre `aria-hidden`. Aparece em: preloader, indicador de rolagem do hero, cota do "Legado", cabeçalho e hover dos Diferenciais, cabeçalho dos Depoimentos e menu mobile.

## Seções

1. **Hero:** H1 monumental; a foto do armário numa "porta" vertical (clip-path) que se abre até a tela inteira com a rolagem (pin + scrub). Uma cópia decorativa e clara do título vive dentro da porta, então as letras sobre a madeira mudam de cor. No celular: foto abaixo do texto, abre até as bordas sem pin.
2. **Legado:** foto em 5 colunas com parallax interno, texto deslocado nas colunas 7–11, cota ligando as duas.
3. **Projetos:** o vídeo (vertical, 464×832) cresce como uma porta abrindo enquanto as metades do título se afastam; texto e CTA entram no fim. Botão de pausa acessível. No celular: sem pin.
4. **Atendimento:** composição invertida, cortina horizontal na foto; o fundo do `<body>` é interpolado para o cream.
5. **Diferenciais:** lista editorial de largura total (não cards): numeração, h3 grande, descrição à direita. Hover: hairline acende, h3 anda 12 px, régua aparece. No toque, o mesmo estado ao entrar na tela. "30" e "3" contam de 0 (a camada que conta é `aria-hidden`; o número real fica no DOM).
6. **Depoimentos:** cabeçalho tipográfico + régua; os depoimentos reais vêm do widget Shapo.
7. **Contato:** fundo escuro, título quase do tamanho do H1, CTAs grandes e magnéticos.
8. **Rodapé:** dados legais e "MEDE" monumental (SVG, `aria-hidden`) cortado pela borda.

## Motion (`src/js/motion/`)

- GSAP 3.15 (ScrollTrigger + SplitText) e Lenis num único ticker. O módulo é importado depois do evento `load` (não disputa banda com a foto do hero) e o preloader espera por ele, com teto de 1,8 s.
- `data-reveal="lines|fade|image|curtain|row"`, `data-parallax`, `data-rule`, `data-counter`. Revelações com `once: true`; parallax com scrub.
- `gsap.matchMedia()` separa desktop, mobile e reduced-motion. Reduced-motion: sem Lenis, parallax, split, pin ou cursor; só fades de 200 ms.
- Sem JS: nada fica escondido (estados iniciais só com `.js` no `<html>`).
- Preloader só na 1ª visita da sessão (`sessionStorage`); a entrada coreografada do hero só roda depois dele.
- Cursor (ponto + anel, estados "link", "ver", "play/pause") e efeito magnético só com ponteiro fino e sem reduced-motion. O cursor nativo continua visível.

## Decisões e desvios do briefing

| Item | Decisão |
|---|---|
| Stack | Mantido Vite. Tailwind removido (o CSS novo é escrito com camadas e nesting nativo). three.js removido (era 139 KB gzip; meta de JS é 90 KB). |
| Estrutura de pastas | Adaptada: `src/styles/{components,sections}` e `src/js/{motion,components}`, em vez de mover tudo para a raiz, para manter o build e o plugin de imagens. |
| Vídeo full-bleed | **Não implementado.** O vídeo é vertical, 464×832: em tela cheia ficaria ~4× ampliado e borrado. Ele expande até a altura da tela. Se houver versão horizontal ou maior, dá para trocar. |
| Depoimentos (carrossel próprio) | **Não implementado.** Os depoimentos reais já vêm do widget Shapo; criar um array próprio exigiria copiar dados do Shapo. Nada foi inventado. |
| `theme-color` | **Não alterado por conflito com o content lock** (o briefing pede manter as metas intactas). Continua `#ffffff`. |
| Marquee no título do Contato | **Não implementado** (opcional no briefing): duplicaria o texto e competiria com o título. |
| Botões | Verde do WhatsApp trocado pela tinta da marca com preenchimento de madeira (aprovado pelo Caíque em 30/11). O ícone do WhatsApp continua. |
| Poster do vídeo | Mesma foto do hero, agora o derivado AVIF que o celular já baixou para o hero (sai do cache). |
| Acréscimos de texto | Só os exigidos pelo briefing: "Pular para o conteúdo" e os rótulos acessíveis "Principal", "Reproduzir/Pausar vídeo", "Voltar ao topo". |
| CSP | Libera scripts `https:` por causa do Shapo; restringir aos domínios do Shapo depois de conferir no DevTools do site no ar. |

## Resultados (30/11/2026, build local; Netlify inacessível da nuvem)

| | Antes | Depois |
|---|---|---|
| Lighthouse mobile (Perf / A11y / BP / SEO) | 99 / 100 / 100 / 100 | 97 / 100 / 100 / 100 |
| LCP mobile | 0,8 s | 2,0 s |
| CLS | 0,005 | 0,013 |
| TBT | 130 ms | 100 ms |
| Peso total (1º carregamento) | 308 KiB | 235 KiB |
| JS gzip (total) | 192 KB | 59 KB |
| Lighthouse desktop | — | 98 / 100 / 100 / 100 |

O LCP subiu porque a página agora carrega três famílias de fonte e o preloader; ainda dentro da meta (≤ 2,0 s). Arquivos: `docs/baseline-lighthouse.json` e `docs/lighthouse-depois.json`.

Verificado: content lock com zero divergências; sem rolagem horizontal em 13 tamanhos (320×568 a 1920×1080, retrato e paisagem); axe sem violações em 375 e 1280 px; sem erros de console (fora as requisições externas bloqueadas no ambiente de teste); tudo visível sem JS e com reduced-motion.

**Não verificado daqui:** Safari/iOS, Firefox, Samsung Internet e celular real; 60 fps em aparelho intermediário; o widget Shapo e o vídeo do Cloudinary (bloqueados na nuvem); leitor de tela real.

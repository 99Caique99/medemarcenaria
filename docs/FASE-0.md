# Fase 0: auditoria, congelamento de conteúdo e direção de arte

Base auditada: `main` em `da0fe96` (o que está no ar em medemarcenaria.netlify.app).
Data: 30/11/2026.

## 1. Stack atual

- **Vite 8 + Tailwind v4** (CSS em `src/styles/`, tokens em `@theme`), **GSAP 3.15 + ScrollTrigger**, **Lenis 1.3**, **three.js 0.187** (móvel 3D montado ao longo da página, `src/js/scene/`).
- HTML único (`index.html`) com um plugin próprio no `vite.config.js` que gera `<picture>` AVIF/WebP, metas/OG/JSON-LD e injeta as URLs de `src/config.js` (WhatsApp, Instagram, vídeo).
- Imagens: derivados AVIF/WebP já gerados a partir dos originais (i.ibb.co) em `public/img/`. Vídeo: Cloudinary com `q_auto`.
- Deploy: Netlify (`netlify.toml`), build a cada push no `main`.

**Decisão:** não migrar de stack. Vite já é o bundler; o briefing pede GSAP/Lenis e os dois já estão. A estrutura de pastas do §12 do briefing é adaptada ao que existe (`src/styles`, `src/js`), em vez de mover tudo para a raiz, para não quebrar o build nem o plugin de imagens.

## 2. Content lock

- `scripts/content-lock.mjs` lê o HTML de build com JavaScript desligado e grava `content-lock.json` (60 blocos de texto, 10 headings, 14 links, 6 mídias, 23 tags de `<head>`).
- `node scripts/content-lock.mjs --check dist/index.html` compara o build novo com o congelado. Rodado contra o próprio `main`: **zero divergências**.
- Elementos `aria-hidden="true"` (numeração, régua, cópias de marquee) e o conteúdo do widget Shapo ficam fora da comparação, como o briefing permite.

## 3. Paleta extraída (`src/styles/main.css`)

| Token atual | Cor |
|---|---|
| `mede-cream` | `#f1e3d3` |
| `mede-gold` | `#f9e4b7` |
| `mede-gold-deep` | `#cba26b` |
| `mede-brown` | `#5f5549` |
| `mede-highlight` | `#85603f` |
| `mede-white` | `#ffffff` |
| `whatsapp` | `#25d366` (só nos botões de WhatsApp) |

## 4. Fontes atuais

Montserrat (texto) e Playfair Display com itálico (títulos), auto-hospedadas via Fontsource. Montserrat está na lista do briefing de fontes a evitar; Playfair é correta, mas muito associada a template de "luxo".

## 5. Lighthouse de base (mobile, simulado)

Arquivo: `docs/baseline-lighthouse.json`. O Netlify não é acessível a partir da nuvem onde trabalho, então o baseline foi rodado no **build local do `main`** (mesmo código do ar). Shapo e Cloudinary também ficam bloqueados aqui, então o número real no ar tende a ser um pouco pior.

| Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT | Peso |
|---|---|---|---|---|---|---|---|
| 99 | 100 | 100 | 100 | 0,8 s | 0,005 | 130 ms | 308 KiB |

O site atual já é tecnicamente bom. O trabalho é principalmente de design, motion e acabamento, sem perder esses números.

## 6. Problemas encontrados

**Layout e design**
1. No desktop, as três histórias (Legado, Projetos, Atendimento) ficam empilhadas numa coluna estreita à esquerda, com um vazio enorme à direita reservado para o móvel 3D.
2. Diferenciais em 4 cards iguais com ícones genéricos (estrela, troféu, selo, sino). Anti-padrão do §4.1.
3. Títulos com texto em gradiente dourado (`gold-gradient-text`). Anti-padrão do §4.1.
4. Seções 05 a 07 todas centralizadas e simétricas.
5. Corpo de texto pequeno (14 a 16 px) e claro demais para a leitura confortável.
6. Botões verdes do WhatsApp em todo o site: a cor mais forte da página é uma cor que não é da marca.
7. Depoimentos dependem 100% do widget Shapo (fonte Nunito, estrelas amarelas, "Powered by Shapo"), que não segue a identidade.

**Performance**
8. JS total de **192 KB gzip** (52,7 KB do app + 139 KB do three.js). A meta do briefing é 90 KB. O 3D precisa sair para cumprir a meta.
9. Fontes: 5 arquivos WOFF2 (~210 KB), incluindo subset cirílico que não é usado.

**Acessibilidade e semântica**
10. "Descubra" é texto visível, mas está com `aria-hidden` e `tabindex="-1"`: não é alcançável por teclado nem por leitor de tela.
11. `#contato` é o próprio `<footer>`: o conteúdo de contato e o rodapé legal estão no mesmo landmark.
12. Sem link "Pular para o conteúdo". Sem controle de pausa no vídeo (WCAG 2.2.2).
13. `theme-color` branco, sem relação com a marca.

**Sem problema:** CLS, LCP, contraste (axe 0 violações), headings, metas, JSON-LD e `rel="noopener noreferrer"` já estão corretos.

## 7. Diferenças entre o briefing e o código real (o código vence)

| Briefing | Código real | Como vou tratar |
|---|---|---|
| "Descubra" é um CTA para `#sobre` | É um indicador de rolagem escondido de leitores de tela | Vira link real, mesmo texto, mesmo destino |
| Seção 7 Contato separada do rodapé | `id="contato"` está no `<footer>` | Separo em `<section id="contato">` + `<footer>`, mesma ordem de leitura |
| Depoimentos possivelmente vazios | Existe widget Shapo com avaliações reais (`shapo-widget-90902cd202d1d30c8685`) | **Mantenho o Shapo.** O carrossel próprio só entra se você exportar os depoimentos reais para `data/testimonials.js` |
| Rodapé "Desenvolvido por Caíque Alonso" com link | Não há link | Fica sem link |
| Instagram `instagram.com/medemarcenaria` | `https://www.instagram.com/medemarcenaria` | Mantido byte a byte como está |
| Hero em 768 px | O original tem **1440×1920** (retrato) | Uso até 1440 px, sem upscaling falso |
| Vídeo "expande para full-bleed" | O vídeo é **vertical, 464×832** (gravado no WhatsApp) | Ver nota abaixo |

**Asset faltando:** para o vídeo ocupar a tela inteira no desktop, ele teria que ser ampliado ~4x e perder ~70% da altura. Isso ficaria borrado. A expansão vai até uma "porta" vertical em altura total da tela, centralizada, e não até a largura toda. Se existir uma versão horizontal ou em resolução maior do vídeo, me mande que eu uso.

## 8. Direção de arte proposta

**Conceito "A medida exata".** O site é lido como uma prancha de desenho técnico de marcenaria: papel claro, linhas de 1 px, cotas e uma régua que aparece em quatro momentos. Todas as fotos e o vídeo são **verticais**, então a composição assume isso: as imagens são "portas" e "painéis" altos, nunca faixas panorâmicas esticadas.

**Paleta (tokens derivados só da paleta atual):**

```css
--c-bg:        #f7f0e7;  /* cream #f1e3d3 clareado: o "papel" */
--c-bg-alt:    #f1e3d3;  /* cream original, ritmo entre seções */
--c-ink:       #2e2822;  /* brown #5f5549 escurecido: texto e botão primário (12,9:1) */
--c-ink-muted: #5f5549;  /* brown original: texto secundário (6,4:1) */
--c-accent:    #85603f;  /* highlight, a madeira: itálicos, hover, régua (5,0:1) */
--c-accent-2:  #cba26b;  /* gold-deep: só linhas e detalhes, ou texto sobre escuro */
--c-dark:      #1f1b17;  /* fundo do contato e rodapé; gold #f9e4b7 em cima (13,7:1) */
--c-line:      rgb(46 40 34 / .16);
```

Sem gradiente dourado em texto. O dourado claro `#f9e4b7` aparece só sobre o fundo escuro do fechamento.

**Botões do WhatsApp:** proponho trocar o verde por `--c-ink` com preenchimento em madeira no hover, mantendo o ícone do WhatsApp para reconhecimento. O botão flutuante pode continuar verde, se preferir.

**Tipografia:**
- **Instrument Serif** (títulos): serifa de alto contraste, levemente condensada, que aguenta tamanhos monumentais no H1 e tem um itálico com muita personalidade para a palavra-chave de cada título ("excelência", "Histórias", "Sonho?", "único juntos?").
- **Instrument Sans** (texto e interface): grotesca do mesmo estúdio, feita para acompanhar a serifa, com eixo de largura e números tabulares.
- **JetBrains Mono** (numeração 01–07, contador do preloader, cotas): a voz do "desenho técnico".
- Tudo auto-hospedado, só latin + latin-ext, preload apenas da serifa do H1.

**Como o conceito aparece em cada seção:**
1. **Preloader:** logo, contador 000→100 em mono e uma régua que se preenche e "corta" a tela.
2. **Hero:** H1 monumental sobre a foto do armário numa porta vertical que se abre até a tela inteira com a rolagem. Régua vertical como indicador de rolagem.
3. **Legado:** foto em 5 colunas, texto deslocado nas colunas 7–11, uma **cota técnica** ligando os dois.
4. **Projetos (vídeo):** o título se divide em duas metades que se afastam enquanto o vídeo cresce como uma porta de armário abrindo.
5. **Atendimento:** composição invertida, cortina horizontal na foto, fundo muda suave para o cream original.
6. **Diferenciais:** lista editorial de largura total separada por linhas finas, numeração 01–04, régua que aparece no hover, contadores no "30" e no "3".
7. **Depoimentos:** cabeçalho tipográfico forte com a régua, widget Shapo num quadro sóbrio.
8. **Contato:** "Vamos criar algo único juntos?" quase em tamanho do H1, CTAs grandes e magnéticos, fundo escuro.
9. **Rodapé:** "MEDE" monumental cortado pela borda da página.

## 9. Decisões que preciso de você

1. **Remover o móvel 3D (three.js)** do site. É o único jeito de cumprir a meta de JS do briefing (90 KB; hoje são 192 KB) e ele não faz parte do briefing.
2. **Relação com o PR #4** ("conceito trena", ainda aberto). Este trabalho parte do `main` (o site no ar), como o briefing pede, e substitui o PR #4. Sugiro fechar o #4 quando este estiver aprovado.
3. Botões em `--c-ink` em vez do verde do WhatsApp (item 8 acima).

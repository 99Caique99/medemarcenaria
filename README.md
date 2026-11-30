# MEDE Marcenaria — site

Site estático (HTML + CSS com camadas + JS vanilla + GSAP + Lenis), gerado com Vite.
Conceito "Galeria" (luxo contido): direção de arte, tokens e motion em [`docs/DESIGN.md`](docs/DESIGN.md).

## Requisitos

Node.js 20+ e o Google Chrome instalado (usado pelos testes). Na nuvem, use `CHROME_PATH=/opt/pw-browsers/chromium` antes dos comandos de teste.

## Comandos

```bash
npm install          # instala as dependências (versões fixadas)
npm run dev          # servidor de desenvolvimento (atualiza sozinho) → http://localhost:5173
npm run build        # gera o site final em dist/
npm run preview      # serve dist/ em http://localhost:4173
npm run images       # regenera public/img a partir das imagens originais (só se trocarem)
```

## Testes

Com o `preview` rodando:

```bash
npm run test:content                      # content lock: texto, headings, links, alt, metas = original (content-lock.json)
npm run test:qa                           # overflow 320→1920, erros de console, acessibilidade (axe)
npm run test:shots -- docs/screenshots    # screenshots de página inteira 375/768/1280/1920
node tests/record-motion.mjs docs         # GIFs do motion (desktop e mobile)
```

Em outros motores (instale antes com `npx playwright install firefox webkit`):

```bash
BROWSER=firefox npm run test:qa
BROWSER=webkit npm run test:qa
```

Lighthouse:

```bash
npx lighthouse http://localhost:4173/ --view
npx lighthouse http://localhost:4173/ --preset=desktop --view
```

## Onde mudar o quê

| O quê | Onde |
|---|---|
| Número/mensagem do WhatsApp, Instagram, domínio, URLs das imagens e do vídeo | `src/config.js` |
| Cores, fontes, espaçamentos, durações e easings (tokens) | `src/styles/tokens.css` |
| Fontes (arquivos em `public/fonts`) | `src/styles/fonts.css` |
| Componentes (botões, header + menu, abertura) | `src/styles/components/` |
| Seções | `src/styles/sections/` (um arquivo por seção) |
| Conteúdo | `index.html` (congelado em `content-lock.json`) |
| Animações de scroll (linhas, imagens, parallax, palavras, fundo, hero, vídeo que expande) | `src/js/motion/` (um módulo por efeito, acionado por `data-*`) |
| Header, menu, vídeo, Shapo | `src/js/components/` |

## Deploy

> ⚠️ O `index.html` da raiz é o código-fonte: aberto direto (duplo clique ou Live Server) ele aparece quebrado, com `{{HERO_PRELOAD}}` e sem estilos. O site final é a pasta `dist/` gerada pelo build. Para ver localmente: `npm run build` e depois `npm run preview`.

**Netlify (automático):** o `netlify.toml` define o build (`npm run build`, Node 22) e a pasta publicada (`dist`). Cada push no `main` publica sozinho. Se o painel do Netlify tiver comando/pasta preenchidos à mão, o `netlify.toml` tem prioridade.

**Outra hospedagem estática** (Vercel, Cloudflare Pages, GitHub Pages): comando de build `npm run build`, pasta publicada `dist`.

Ao ter o domínio final, preencha `SITE_URL` em `src/config.js` (ex.: `https://www.medemarcenaria.com.br`, sem barra no fim): ativa canonical e a prévia de link (og:image) no WhatsApp.

Os caminhos são relativos (`base: './'`): o mesmo build funciona na raiz de um domínio ou numa subpasta.

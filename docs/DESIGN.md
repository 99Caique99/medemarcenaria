# MEDE Marcenaria: direção de arte e decisões

## Conceito

"Do material ao ambiente". O site é sereno e editorial; o único espetáculo é a cena do guarda-roupa
logo após o hero, que conta sem palavras o que a MEDE faz: a lâmina de madeira vira peças precisas,
as peças se encaixam num guarda-roupa e ele se integra a um interior com luz do dia.

## Conteúdo (content lock)

- Base: a versão de 10/fev publicada antes de qualquer redesign (HTML gerado salvo em
  `docs/content-lock/original.html`). O main de 4/fev não tinha Depoimentos, CNPJ nem a mensagem
  pré-preenchida do WhatsApp que o briefing lista, por isso não serviu de base.
- `scripts/tools/content-lock.mjs --extract` gera `content-lock.json`; `--check dist/index.html` roda
  no build e falha com qualquer divergência de texto, href, src, poster, vídeo, alt, aria-label,
  metas, JSON-LD ou ordem dos headings.
- Exceções aceitas (todas de acessibilidade ou técnicas):
  - "Pular para o conteúdo" e o href `#conteudo` (link de pular conteúdo pedido no §12);
  - "Pausar vídeo" / "Reproduzir vídeo" (botão de pausa pedido no §12);
  - o aria-label "Falar no WhatsApp" do botão flutuante saiu: o botão agora mostra o texto visível
    "Orçamento" (pedido no §9), e um aria-label diferente do texto visível quebra o critério
    "label in name" da WCAG;
  - imagens novas só na seção da cena (aria-hidden, sem texto) e o logo da abertura.
- A navegação duplicada (desktop + menu mobile) virou uma só `<nav>`; no celular ela vira o overlay.
- O ícone de WhatsApp, o de Instagram, a seta e os ícones dos diferenciais saíram (proibição de
  ícones genéricos). Os textos dos botões ficaram iguais.
- Depoimentos: continuam vindo do widget Shapo (avaliações reais), carregado só quando a seção se
  aproxima. Não foi criado `data/testimonials.js` para não manter duas fontes de depoimentos; com o
  widget fora do ar, a seção mostra só o rótulo e o título, de forma intencional.

## Paleta

| Token | Cor | Origem |
|---|---|---|
| `--c-bg` | `#F7F1EA` | mede-cream `#f1e3d3` clareado para leitura |
| `--c-bg-dark` | `#1E1A16` | escuro quente derivado de mede-brown `#5f5549` |
| `--c-ink` | `#2B2520` | mede-brown escurecido (contraste AA) |
| `--c-ink-inverse` | `#F1E3D3` | mede-cream |
| `--c-ink-muted` | `#5F5549` | mede-brown |
| `--c-accent` | `#CBA26B` | dourado do CSS original (foco) |
| `--c-accent-soft` | `#F9E4B7` | mede-gold (rótulos no escuro) |

Contraste validado com axe/Lighthouse nos dois fundos (Accessibility 100).

## Tipografia

- Display: **Playfair Display** (regular + itálico), a mesma fonte do site original. O Caíque
  rejeitou a Instrument Serif ("cara de IA") e pediu o hero da primeira versão.
- Texto/UI: **Switzer** 400.
- Três arquivos WOFF2 self-hosted (≈ 59 KB), subset latin. Fallbacks com `size-adjust`.

## Hero

Desenho da primeira versão do site, a pedido do Caíque: foto em tela cheia com véu marrom
(rgba 95,85,73 de 0,2 a 0,9), fio dourado, "Design Sob Medida" com tracking 0,4em, título branco
com "entregando excelência" em itálico com gradiente dourado, botão dourado e "Descubra" no rodapé
da dobra. Os textos continuam os da versão de 10/fev (content lock).

## Layout

Grid 12/8/4 colunas, cantos retos, separadores hairline. Cada dobra ocupa pelo menos 100% da altura
da tela (pedido anterior do Caíque). Ritmo: hero (texto + janela de imagem 4:5) → cena (escuro) →
Sobre (imagem à esquerda) → Projetos (escuro, vídeo vertical centralizado) → Atendimento (imagem à
direita, deslocada) → Diferenciais (lista editorial) → Depoimentos → Contato (escuro) → rodapé.

## Cena do guarda-roupa

- Técnica: sequência renderizada em Cycles e tocada num `<canvas>` 2D pelo scroll, com crossfade
  entre quadros vizinhos. Sem bibliotecas 3D. A seção tem altura de 1000svh, com uma curva de ritmo que dá mais rolagem aos primeiros quadros (no celular a cena não existe; antes: 350svh em
  pé) e um container `position: sticky`; isso reserva o espaço desde o primeiro paint (CLS 0) sem
  depender do pin do ScrollTrigger.
- Móvel: 2600 × 2000 × 600 mm, caixa 18 mm, fundo 6 mm, gavetas 15 mm, rodapé recuado 100/50 mm,
  divisória, maleiro, cabideiro oval em bronze, 3 gavetas, 5 prateleiras, 3 portas de giro lisas com puxador
  em barra de bronze (1,1 m, afastado 30 mm) e 4 dobradiças caneco de 35 mm cada, frestas de 3 mm, bevel de 1,2–1,3 mm com 3 segmentos e harden
  normals, fita de LED 2700K sob o maleiro.
- Madeira: **freijó**. Lâmina brasileira de tom mel dourado, veio reto e longo. Conversa com o
  dourado e o creme da marca, é nobre sem escurecer o ambiente e o veio reto atravessa as três
  portas de forma limpa. O UV é gerado em metros a partir da posição final de cada peça, então o
  desenho da madeira é contínuo entre as portas. Interno em carvalho claro; metais em bronze
  champanhe escovado; variação de ±3% de matiz/valor por peça.
- Luz: estúdio com ciclorama escuro quente, softbox lateral, contraluz e rebatedor. No ambiente,
  paredes de gesso sobem, o teto fecha rente ao tampo, o piso vira réguas largas e o sol baixo
  entra por uma janela fora de quadro com cortina de linho (gobo geométrico), mais uma luz de céu.
- Câmera: 65 mm no macro, 50 mm no resto, altura 1,24–1,4 m, órbita total ≤ 35°, sem cortes e sem
  motion blur. A mesma animação roda nos dois sentidos (rolar para cima desmonta).
- Celular: câmera e enquadramento próprios em retrato (720 × 1280), não um corte do horizontal.

## Ideias descartadas

- **Cava vertical nas portas** (versão anterior): trocada pelo puxador em barra a pedido do Caíque.
- **Guarda-roupa embutido em nicho**: a parede ficava 10 cm à frente das portas; agora o móvel
  avança 7 cm além da parede, para as portas ganharem destaque.
- **Puxador em cava no topo das portas**: as portas vão do piso ao teto (2,5 m); uma cava no topo
  ficaria fora do alcance da mão e denunciaria o render para qualquer marceneiro. A cava foi usinada
  na vertical, no lado de abertura de cada porta (o padrão de armários piso-teto de alto padrão).
- **Expansão do vídeo de Projetos até a tela cheia**: o vídeo é vertical (464 × 832); expandir até a
  largura da tela cortaria quase tudo, e o Caíque já tinha achado feio o efeito de vídeo anterior.
  Ele entra como uma foto vertical, toca só quando visível e tem botão de pausa.
- **Texturas PBR 4K do Poly Haven / ambientCG e HDRI de estúdio**: bloqueados pela rede da nuvem.
  Os materiais são procedurais (sem arquivos de terceiros). O README do Blender explica como trocar.
- **Partículas de serragem visíveis em todo o ato 1**: no teste ficaram com cara de efeito; foram
  reduzidas a partículas de 0,1–0,25 mm só junto da aresta, visíveis apenas no contraluz.
- **Fundo do body interpolado**: deixava texto claro sobre fundo claro durante o carregamento
  (falha de contraste). Agora cada seção mantém seu fundo e a seção que sai migra para o tom da
  próxima enquanto ela sobe.

## Pendências conhecidas

- Render feito na nuvem com 24 amostras + denoise (≈ 50 s por quadro em CPU). Para a qualidade
  máxima do briefing (512+ amostras) rode o script no PC com GPU e `npm run frames`.
- A foto do hero só existe em 1440 × 1920 (vertical): por isso o hero usa uma janela 4:5 e não
  full-bleed.
- O vídeo de Projetos é vertical e vem do Cloudinary (o mesmo arquivo do site original).

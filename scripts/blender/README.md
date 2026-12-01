# Cena do guarda-roupa (Blender + Cycles)

Tudo é gerado por `build_wardrobe.py`: modelo (peças nomeadas com eixo de encaixe), materiais
procedurais (lâmina de freijó, carvalho claro interno, bronze champanhe, gesso, réguas de madeira),
luzes, câmera, animação e render. Nenhum modelo de terceiros, nenhuma imagem gerada por IA.

## Rodar

Blender 4.2 LTS ou mais recente:

```bash
blender -b -P scripts/blender/build_wardrobe.py -- --target desktop   # 150 quadros 1600×900
blender -b -P scripts/blender/build_wardrobe.py -- --target mobile    # 110 quadros 720×1280 (câmera própria, em pé)
blender -b -P scripts/blender/build_wardrobe.py -- --target still     # quadro final 1920 (desktop) e 1080 (celular)
```

Sem Blender instalado, o mesmo script roda com o módulo do pip (foi assim que a sequência publicada foi feita):

```bash
python3 -m venv .bpy && .bpy/bin/pip install bpy
.bpy/bin/python scripts/blender/build_wardrobe.py -- --target desktop
```

Opções: `--frames 1,40,150` (só alguns quadros), `--samples 24`, `--scale 0.5` (teste rápido),
`--out pasta`, `--skip-existing` (retomar), `--blend cena.blend` (salva a cena com a animação em keyframes
para abrir e inspecionar no Blender). `ADAPTIVE=0.02` deixa o ruído ainda menor (render mais lento).

Saída: `build/render/<target>/NNNN.png` (PNG 16-bit). Depois:

```bash
npm run frames -- --src build/render    # AVIF + WebP em assets/scene/, falha se passar do orçamento
```

## Qualidade × tempo

A sequência publicada usou 24 amostras com limiar adaptativo 0.04 e OpenImageDenoise (albedo + normal),
cerca de 50 s por quadro em 4 núcleos de CPU. Para a qualidade máxima do briefing (512–1024 amostras,
12 bounces) rode no PC com GPU: `--samples 512` e `ADAPTIVE=0.01`, e ajuste os bounces em `setup_render()`.

## Texturas

As texturas são procedurais (nós do Blender), porque Poly Haven e ambientCG estavam bloqueados na rede da
nuvem. Para trocar por uma lâmina 4K CC0 do Poly Haven, substitua `wood_material()` por um Image Texture
com albedo/roughness/normal e mantenha o UV em metros gerado por `wood_uv()` (é ele que faz o veio
atravessar as três portas).

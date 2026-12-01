"""MEDE Marcenaria: guarda-roupa planejado montado peça por peça.

Gera a cena inteira (modelo, materiais, luz, câmera, animação) e renderiza
a sequência em Cycles. Reproduzível: nada vem de arquivo externo.

Uso:
  blender -b -P scripts/blender/build_wardrobe.py -- --target desktop|mobile|still
  (ou, com o módulo bpy do pip: python scripts/blender/build_wardrobe.py -- --target ...)

Opções:
  --frames 1,40,150   renderiza só esses quadros (1-based)
  --samples 256       amostras máximas do Cycles (adaptativo)
  --scale 1.0         fator de resolução (0.5 = metade, para testes)
  --out DIR           pasta de saída (padrão: build/render/<target>)
  --blend FILE        salva o .blend da cena (com a animação gravada em keyframes)
  --skip-existing     não renderiza quadros que já existem

Unidades em metros. Origem: centro da frente do móvel no piso.
x = largura, y = profundidade (frente em y=0, fundo em y=+0.6), z = altura.
"""
import bpy
import bmesh
import math
import os
import random
import sys
from mathutils import Vector, Matrix, Euler

# ---------------------------------------------------------------- argumentos
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None, cast=str):
    if name in argv:
        return cast(argv[argv.index(name) + 1])
    return default


TARGET = arg("--target", "still")
SAMPLES = arg("--samples", 24, int)
SCALE = arg("--scale", 1.0, float)
FRAMES_ARG = arg("--frames", None)
OUT = arg("--out", None)
BLEND = arg("--blend", None)
SKIP_EXISTING = "--skip-existing" in argv

CONFIG = {
    "desktop": {"res": (1600, 900), "frames": 150},
    "mobile": {"res": (720, 1280), "frames": 110},
}

random.seed(7)

# ------------------------------------------------------------------ medidas
W, H, D = 2.000, 2.600, 0.600      # largura, altura, profundidade
T = 0.018                          # MDF da caixa
TB = 0.006                         # fundo
TG = 0.015                         # gavetas
PLINTH_H, PLINTH_REC = 0.100, 0.050
GAP = 0.003                        # fresta entre portas e frentes
DIV_X = -W / 2 + W * 2 / 3         # divisória: vão esquerdo 2/3, direito 1/3
X0, X1 = -W / 2 + T, W / 2 - T     # vão interno
Z0 = PLINTH_H + T                  # topo da base
Z1 = H - T                         # face de baixo do tampo
MALEIRO_Z = 2.150
RAIL_Z = 2.040

# --------------------------------------------------------------- utilidades


def clamp01(x):
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def bezier_ease(x1, y1, x2, y2):
    """Curva cubic-bezier igual à do CSS: handles longos, sem overshoot."""
    def sample(a1, a2, t):
        return 3 * a1 * (1 - t) ** 2 * t + 3 * a2 * (1 - t) * t ** 2 + t ** 3

    def f(x):
        x = clamp01(x)
        lo, hi = 0.0, 1.0
        for _ in range(40):
            mid = (lo + hi) / 2
            if sample(x1, x2, mid) < x:
                lo = mid
            else:
                hi = mid
        return sample(y1, y2, (lo + hi) / 2)
    return f


# encaixe: começa macio e desacelera forte nos últimos milímetros
EASE_FIT = bezier_ease(0.40, 0.0, 0.08, 1.0)
# movimentos de ambiente e câmera
EASE_SOFT = bezier_ease(0.65, 0.0, 0.35, 1.0)
# portas: últimos 15° bem lentos
EASE_DOOR = bezier_ease(0.30, 0.0, 0.05, 1.0)


def span(p, a, b, ease=EASE_FIT):
    if b <= a:
        return 1.0 if p >= b else 0.0
    return ease((p - a) / (b - a))


def lerp(a, b, t):
    return a + (b - a) * t


def lerpv(a, b, t):
    return Vector(a).lerp(Vector(b), t)


# ------------------------------------------------------------------ cena

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    return sc


SC = reset()
COLL = SC.collection


def link(obj):
    COLL.objects.link(obj)
    return obj


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.1
    e.location = loc
    link(e)
    if parent:
        e.parent = parent
    return e


def mesh_obj(name, bm, mat=None, parent=None, loc=(0, 0, 0), bevel=0.0012, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    link(ob)
    if parent:
        ob.parent = parent
    if bevel:
        m = ob.modifiers.new("Bevel", "BEVEL")
        m.width = bevel
        m.segments = 3
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(40)
        m.harden_normals = True
        m.miter_outer = "MITER_ARC"
    return ob


def box_bm(x0, y0, z0, x1, y1, z1):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = x0 if v.co.x < 0 else x1
        v.co.y = y0 if v.co.y < 0 else y1
        v.co.z = z0 if v.co.z < 0 else z1
    return bm


def prism_bm(profile, axis, a0, a1):
    """Extruda um perfil 2D (lista de pontos) ao longo de um eixo."""
    bm = bmesh.new()
    def mk(p, a):
        if axis == "z":
            return bm.verts.new((p[0], p[1], a))
        if axis == "x":
            return bm.verts.new((a, p[0], p[1]))
        return bm.verts.new((p[0], a, p[1]))
    bottom = [mk(p, a0) for p in profile]
    top = [mk(p, a1) for p in profile]
    n = len(profile)
    bm.faces.new(list(reversed(bottom)))
    bm.faces.new(top)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bottom[i], bottom[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def wood_uv(bm, origin, grain, u_offset=0.0):
    """UV em metros a partir da posição final (de repouso) no mundo.

    O veio corre ao longo de `grain` ('x' ou 'z'). Como as três portas usam
    as mesmas coordenadas do mundo, o desenho da madeira atravessa as três.
    """
    uv = bm.loops.layers.uv.verify()
    ox, oy, oz = origin
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))  # eixo normal
        plane = [i for i in range(3) if i != ax]
        g = 0 if grain == "x" else 2
        if g in plane:
            v_axis = g
            u_axis = [i for i in plane if i != g][0]
        else:  # topo de veio
            u_axis, v_axis = plane
        for loop in f.loops:
            co = loop.vert.co
            w = (co.x + ox, co.y + oy, co.z + oz)
            loop[uv].uv = (w[u_axis] + u_offset, w[v_axis])


def set_var(ob, value):
    ob["var"] = value


# -------------------------------------------------------------- materiais

def nodes_clear(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt


def principled(nt):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return b, out


def inp(node, *names):
    for n in names:
        if n in node.inputs:
            return node.inputs[n]
    raise KeyError(names)


def wood_material(name, c_light, c_mid, c_dark, rough=0.5, coat=0.12, streak=70.0, pore=0.25):
    """Lâmina natural procedural: veio reto e longo, fibras finas, poros alongados.

    Contraste baixo de propósito: lâmina nobre lixada e envernizada tem
    variação sutil, não listras de desenho animado.
    """
    mat = bpy.data.materials.new(name)
    nt = nodes_clear(mat)
    L = nt.links
    b, out = principled(nt)

    uvn = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    L.new(uvn.outputs[0], sep.inputs[0])

    # pequena ondulação do veio ao longo do comprimento
    wob = nt.nodes.new("ShaderNodeTexNoise")
    wob.inputs["Scale"].default_value = 1.0
    inp(wob, "Detail").default_value = 2.0

    def coord(su, sv, off=0.0, warp=0.0):
        mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = su
        mv = nt.nodes.new("ShaderNodeMath"); mv.operation = "MULTIPLY"; mv.inputs[1].default_value = sv
        L.new(sep.outputs[1], mv.inputs[0])
        if warp:
            w = nt.nodes.new("ShaderNodeMath"); w.operation = "MULTIPLY_ADD"; w.inputs[1].default_value = warp
            L.new(wob.outputs["Fac"], w.inputs[0]); L.new(sep.outputs[0], w.inputs[2])
            L.new(w.outputs[0], mu.inputs[0])
        else:
            L.new(sep.outputs[0], mu.inputs[0])
        cmb = nt.nodes.new("ShaderNodeCombineXYZ")
        L.new(mu.outputs[0], cmb.inputs[0]); L.new(mv.outputs[0], cmb.inputs[1])
        cmb.inputs[2].default_value = off
        return cmb.outputs[0]

    L.new(coord(1.5, 0.12, 2.0), wob.inputs["Vector"])

    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_type = "OBJECT"
    attr.attribute_name = "var"

    def noise(su, sv, off, detail, warp, rough_=0.55):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 1.0
        inp(n, "Detail").default_value = detail
        inp(n, "Roughness").default_value = rough_
        L.new(coord(su, sv, off, warp), n.inputs["Vector"])
        return n.outputs["Fac"]

    fine = noise(streak, 0.9, 1.7, 6.0, 0.035)          # fibras finas e longas
    bands = noise(streak / 6.0, 0.35, 4.2, 3.0, 0.06)   # faixas largas e suaves
    blot = noise(1.5, 0.4, 8.8, 2.0, 0.0)               # manchas da lâmina
    pores = noise(streak * 9, 22.0, 3.3, 1.0, 0.035, 0.4)

    def mr(src, a, b_, lo=0.0, hi=1.0):
        m = nt.nodes.new("ShaderNodeMapRange")
        m.inputs["From Min"].default_value = a; m.inputs["From Max"].default_value = b_
        m.inputs["To Min"].default_value = lo; m.inputs["To Max"].default_value = hi
        L.new(src, m.inputs["Value"])
        return m.outputs["Result"]

    f1 = mr(fine, 0.30, 0.70)
    f2 = mr(bands, 0.35, 0.65)
    f3 = mr(blot, 0.35, 0.65)
    mix1 = nt.nodes.new("ShaderNodeMath"); mix1.operation = "MULTIPLY_ADD"; mix1.inputs[1].default_value = 0.45
    L.new(f1, mix1.inputs[0])
    m2 = nt.nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; m2.inputs[1].default_value = 0.35
    L.new(f2, m2.inputs[0]); L.new(m2.outputs[0], mix1.inputs[2])
    mix2 = nt.nodes.new("ShaderNodeMath"); mix2.operation = "MULTIPLY_ADD"; mix2.inputs[1].default_value = 0.20
    L.new(f3, mix2.inputs[0]); L.new(mix1.outputs[0], mix2.inputs[2])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    cr.elements[0].position = 0.15; cr.elements[0].color = (*c_dark, 1)
    e = cr.elements.new(0.5); e.color = (*c_mid, 1)
    cr.elements[1].position = 0.85; cr.elements[1].color = (*c_light, 1)
    L.new(mix2.outputs[0], ramp.inputs[0])

    # poros: riscos escuros curtos e alongados
    pm = mr(pores, 0.66, 0.78, 1.0, 0.0)
    pdark = nt.nodes.new("ShaderNodeMix"); pdark.data_type = "RGBA"; pdark.blend_type = "MULTIPLY"
    pinv = nt.nodes.new("ShaderNodeMath"); pinv.operation = "SUBTRACT"; pinv.inputs[0].default_value = 1.0
    L.new(pm, pinv.inputs[1])
    pfac = nt.nodes.new("ShaderNodeMath"); pfac.operation = "MULTIPLY"; pfac.inputs[1].default_value = pore
    L.new(pinv.outputs[0], pfac.inputs[0])
    L.new(pfac.outputs[0], pdark.inputs["Factor"])
    L.new(ramp.outputs["Color"], pdark.inputs["A"])
    pdark.inputs["B"].default_value = (0.55, 0.42, 0.32, 1)

    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hmul = nt.nodes.new("ShaderNodeMath"); hmul.operation = "MULTIPLY_ADD"
    hmul.inputs[1].default_value = 0.010; hmul.inputs[2].default_value = 0.5
    L.new(attr.outputs["Fac"], hmul.inputs[0]); L.new(hmul.outputs[0], hsv.inputs["Hue"])
    vmul = nt.nodes.new("ShaderNodeMath"); vmul.operation = "MULTIPLY_ADD"
    vmul.inputs[1].default_value = 0.03; vmul.inputs[2].default_value = 1.0
    L.new(attr.outputs["Fac"], vmul.inputs[0]); L.new(vmul.outputs[0], hsv.inputs["Value"])
    L.new(pdark.outputs["Result"], hsv.inputs["Color"])
    L.new(hsv.outputs["Color"], b.inputs["Base Color"])

    # rugosidade: verniz acetinado com micro-variação (mais fosco nos poros)
    rn = noise(10.0, 1.5, 9.9, 3.0, 0.0)
    rmap = mr(rn, 0.3, 0.7, rough - 0.04, rough + 0.04)
    radd = nt.nodes.new("ShaderNodeMath"); radd.operation = "MULTIPLY_ADD"; radd.inputs[1].default_value = 0.08
    L.new(pinv.outputs[0], radd.inputs[0]); L.new(rmap, radd.inputs[2])
    L.new(radd.outputs[0], b.inputs["Roughness"])

    inp(b, "Coat Weight", "Coat").default_value = coat
    inp(b, "Coat Roughness").default_value = 0.30
    try:
        inp(b, "Specular IOR Level").default_value = 0.45
    except KeyError:
        pass

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.10
    bump.inputs["Distance"].default_value = 0.0003
    hb = nt.nodes.new("ShaderNodeMath"); hb.operation = "MULTIPLY_ADD"; hb.inputs[1].default_value = 0.3
    L.new(f1, hb.inputs[0]); L.new(pm, hb.inputs[2])
    L.new(hb.outputs[0], bump.inputs["Height"])
    L.new(bump.outputs["Normal"], b.inputs["Normal"])
    return mat


def simple_material(name, color, rough=0.5, metal=0.0, aniso=0.0, spec=0.5):
    mat = bpy.data.materials.new(name)
    nt = nodes_clear(mat)
    b, _ = principled(nt)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    try:
        inp(b, "Anisotropic").default_value = aniso
    except KeyError:
        pass
    try:
        inp(b, "Specular IOR Level").default_value = spec
    except KeyError:
        pass
    return mat, b, nt


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


# Freijó: dourado-mel, veio reto e longo
M_FREIJO = wood_material("Freijo", srgb("#C99E6A"), srgb("#B88B56"), srgb("#9A6E40"),
                         rough=0.50, coat=0.13, streak=70.0, pore=0.30)
# Carvalho claro (interno)
M_CARVALHO = wood_material("CarvalhoClaro", srgb("#E0CDAD"), srgb("#D3BC97"), srgb("#BEA27B"),
                           rough=0.56, coat=0.08, streak=55.0, pore=0.40)
# Bronze champanhe escovado
M_BRONZE, _, _ = simple_material("BronzeChampanhe", srgb("#C9B08A"), rough=0.34, metal=1.0, aniso=0.35)
M_STEEL, _, _ = simple_material("Aco", srgb("#8C8C8C"), rough=0.4, metal=1.0)

# LED 2700K
M_LED = bpy.data.materials.new("LED")
nt = nodes_clear(M_LED)
em = nt.nodes.new("ShaderNodeEmission")
bb = nt.nodes.new("ShaderNodeBlackbody"); bb.inputs[0].default_value = 2700
nt.links.new(bb.outputs[0], em.inputs["Color"])
em.inputs["Strength"].default_value = 0.0
o = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], o.inputs["Surface"])
LED_STRENGTH = em.inputs["Strength"]

# ----------------------------------------------------------------- móvel
ROOT = empty("Guarda-roupa")
PARTS = []  # (pivot, rest_loc, offset, t0, t1)


def part(name, bm, mat, origin, grain, offset, t0, t1, var=None, u_off=None, bevel=0.0012):
    """Peça nomeada com eixo de encaixe: desliza `offset` -> 0 entre t0 e t1."""
    pivot = empty(name + ".eixo", origin, ROOT)
    wood_uv(bm, origin, grain, u_off if u_off is not None else random.uniform(0, 4))
    ob = mesh_obj(name, bm, mat, pivot, bevel=bevel)
    set_var(ob, var if var is not None else random.uniform(-1, 1))
    PARTS.append({"pivot": pivot, "rest": Vector(origin), "offset": Vector(offset), "t0": t0, "t1": t1})
    return pivot, ob


def rel_box(origin, x0, y0, z0, x1, y1, z1):
    ox, oy, oz = origin
    return box_bm(x0 - ox, y0 - oy, z0 - oz, x1 - ox, y1 - oy, z1 - oz)


def add_box_part(name, mat, a, b, grain, offset, t0, t1, **kw):
    origin = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    return part(name, rel_box(origin, *a, *b), mat, origin, grain, offset, t0, t1, **kw)


# Ato 3: estrutura (0.22 - 0.42)
add_box_part("rodape", M_FREIJO, (X0, PLINTH_REC, 0.0), (X1, PLINTH_REC + T, PLINTH_H), "x",
             (0, -0.30, 0), 0.220, 0.275)
add_box_part("rodape.traseiro", M_CARVALHO, (X0, D - 0.06 - T, 0.0), (X1, D - 0.06, PLINTH_H), "x",
             (0, -0.30, 0), 0.225, 0.280)
add_box_part("base", M_FREIJO, (X0, 0.0, PLINTH_H), (X1, D - TB, Z0), "x",
             (0, -0.42, 0), 0.240, 0.300)
add_box_part("lateral.esquerda", M_FREIJO, (-W / 2, 0.0, 0.0), (X0, D, H), "z",
             (-0.40, 0, 0), 0.270, 0.340)
add_box_part("lateral.direita", M_FREIJO, (X1, 0.0, 0.0), (W / 2, D, H), "z",
             (0.40, 0, 0), 0.290, 0.360)
add_box_part("fundo", M_CARVALHO, (X0, D - TB, Z0), (X1, D, Z1), "z",
             (0, 0.38, 0), 0.320, 0.390, bevel=0.0008)
add_box_part("tampo", M_FREIJO, (-W / 2 + T, 0.0, Z1), (W / 2 - T, D, H), "x",
             (0, 0, 0.40), 0.350, 0.420)

# Ato 4: interior (0.42 - 0.58)
add_box_part("divisoria", M_CARVALHO, (DIV_X - T / 2, 0.0, Z0), (DIV_X + T / 2, D - TB, Z1), "z",
             (0, -0.45, 0), 0.420, 0.465)
right_x0, right_x1 = DIV_X + T / 2, X1
step = (Z1 - Z0) / 6
for i in range(5):
    z = Z0 + step * (i + 1) - T / 2
    t0 = 0.445 + i * 0.020
    add_box_part(f"prateleira.{i + 1}", M_CARVALHO, (right_x0, 0.010, z), (right_x1, D - TB, z + T), "x",
                 (0, -0.28 - 0.04 * i, 0), t0, t0 + 0.040)
left_x0, left_x1 = X0, DIV_X - T / 2
add_box_part("maleiro", M_CARVALHO, (left_x0, 0.010, MALEIRO_Z), (left_x1, D - TB, MALEIRO_Z + T), "x",
             (0, -0.40, 0), 0.470, 0.515)
# tampo das gavetas
DR_TOP = Z0 + 3 * 0.200 + 0.010
add_box_part("prateleira.gavetas", M_CARVALHO, (left_x0, 0.010, DR_TOP), (left_x1, D - TB, DR_TOP + T), "x",
             (0, -0.36, 0), 0.480, 0.520)

# LED embutido sob o maleiro (perfil de alumínio + difusor)
led_origin = ((left_x0 + left_x1) / 2, 0.045, MALEIRO_Z - 0.004)
led_pivot = empty("led.eixo", led_origin, ROOT)
mesh_obj("led.perfil", rel_box(led_origin, left_x0 + 0.02, 0.035, MALEIRO_Z - 0.008, left_x1 - 0.02, 0.055, MALEIRO_Z),
         M_STEEL, led_pivot, bevel=0.0005)
mesh_obj("led.fita", rel_box(led_origin, left_x0 + 0.022, 0.037, MALEIRO_Z - 0.0085, left_x1 - 0.022, 0.053, MALEIRO_Z - 0.0075),
         M_LED, led_pivot, bevel=0)
PARTS.append({"pivot": led_pivot, "rest": Vector(led_origin), "offset": Vector((0, -0.40, 0)), "t0": 0.470, "t1": 0.515})

# Cabideiro oval em metal com suportes
rail_origin = ((left_x0 + left_x1) / 2, D / 2, RAIL_Z)
rail_pivot = empty("cabideiro.eixo", rail_origin, ROOT)
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.015, radius2=0.015,
                      depth=(left_x1 - left_x0) - 0.004,
                      matrix=Matrix.Rotation(math.radians(90), 4, "Y") @ Matrix.Diagonal((0.5, 1, 1, 1)))
mesh_obj("cabideiro", bm, M_BRONZE, rail_pivot, bevel=0)
for sx in (left_x0 + 0.001, left_x1 - 0.001):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.022, radius2=0.022, depth=0.006,
                          matrix=Matrix.Translation((sx - rail_origin[0] + (0.003 if sx < 0 else -0.003), 0, 0))
                          @ Matrix.Rotation(math.radians(90), 4, "Y"))
    mesh_obj("cabideiro.suporte", bm, M_BRONZE, rail_pivot, bevel=0)
PARTS.append({"pivot": rail_pivot, "rest": Vector(rail_origin), "offset": Vector((0, -0.34, 0.06)), "t0": 0.490, "t1": 0.535})

# 3 gavetas (corpo + frente). Abrem 15 cm e fecham com amortecimento.
DRAWERS = []
dh = 0.200
for i in range(3):
    zb = Z0 + 0.004 + i * dh
    fz0, fz1 = zb + GAP / 2, zb + dh - GAP / 2
    origin = ((left_x0 + left_x1) / 2, 0.0, (fz0 + fz1) / 2)
    pivot = empty(f"gaveta.{i + 1}.eixo", origin, ROOT)
    # frente 15 mm, recuada atrás das portas
    fx0, fx1 = left_x0 + 0.004, left_x1 - 0.004
    b = rel_box(origin, fx0, 0.010, fz0, fx1, 0.010 + TG, fz1)
    wood_uv(b, origin, "x", random.uniform(0, 4))
    fr = mesh_obj(f"gaveta.{i + 1}.frente", b, M_FREIJO, pivot)
    set_var(fr, random.uniform(-1, 1))
    # corpo: laterais, traseira e fundo
    bx0, bx1 = fx0 + 0.012, fx1 - 0.012
    by0, by1 = 0.010 + TG, D - 0.06
    bz0, bz1 = fz0 + 0.012, fz1 - 0.035
    for nm, a, c in (
        ("lado.e", (bx0, by0, bz0), (bx0 + TG, by1, bz1)),
        ("lado.d", (bx1 - TG, by0, bz0), (bx1, by1, bz1)),
        ("traseira", (bx0 + TG, by1 - TG, bz0), (bx1 - TG, by1, bz1)),
        ("fundo", (bx0 + TG, by0, bz0), (bx1 - TG, by1 - TG, bz0 + 0.006)),
    ):
        bb_ = rel_box(origin, *a, *c)
        wood_uv(bb_, origin, "x", random.uniform(0, 4))
        ob = mesh_obj(f"gaveta.{i + 1}.{nm}", bb_, M_CARVALHO, pivot, bevel=0.0008)
        set_var(ob, random.uniform(-1, 1))
    t0 = 0.500 + i * 0.012
    DRAWERS.append({"pivot": pivot, "rest": Vector(origin), "offset": Vector((0, -0.45, 0)),
                    "t0": t0, "t1": t0 + 0.035, "open0": 0.540 + i * 0.006})

# 3 portas de giro, sobrepostas, com 4 dobradiças caneco de 35 mm cada
DOORS = []
door_w = (W - 2 * 0.0015 - 2 * GAP) / 3
dz0, dz1 = PLINTH_H + GAP, H - GAP
dy0, dy1 = -T - 0.001, -0.001         # portas à frente da caixa
door_specs = []
xa = -W / 2 + 0.0015
for i in range(3):
    xb = xa + door_w
    hinge_left = (i == 0)
    door_specs.append((xa, xb, hinge_left))
    xa = xb + GAP
for i, (xa, xb, hinge_left) in enumerate(door_specs):
    hx = xa if hinge_left else xb
    pivot_loc = (hx, dy1, dz0)
    pivot = empty(f"porta.{i + 1}.eixo", pivot_loc, ROOT)
    # porta lisa; o puxador é uma barra de bronze aplicada no lado de abertura
    prof = [(xa, dy0), (xb, dy0), (xb, dy1), (xa, dy1)]
    prof = [(x - pivot_loc[0], y - pivot_loc[1]) for x, y in prof]
    bm = prism_bm(prof, "z", 0.0, dz1 - dz0)
    wood_uv(bm, pivot_loc, "z", 0.0)       # mesmo deslocamento: veio contínuo
    door = mesh_obj(f"porta.{i + 1}", bm, M_FREIJO, pivot, bevel=0.0013)
    set_var(door, 0.0)
    # puxador barra: bronze champanhe escovado, 12 x 22 mm, 1,1 m, afastado 30 mm da porta
    # por duas colunas de 12 mm; centrado na altura da mão
    x_open = (xb - pivot_loc[0]) if hinge_left else (xa - pivot_loc[0])
    hxc = x_open - 0.048 * (1 if hinge_left else -1)
    yf = dy0 - pivot_loc[1]                       # face frontal (local)
    hz0, hz1 = 0.52, 1.62
    bar = box_bm(hxc - 0.006, yf - 0.030 - 0.022, hz0, hxc + 0.006, yf - 0.030, hz1)
    mesh_obj(f"porta.{i + 1}.puxador", bar, M_BRONZE, pivot, bevel=0.0035)
    for zc in (hz0 + 0.09, hz1 - 0.09):
        bmp = bmesh.new()
        bmesh.ops.create_cone(bmp, cap_ends=True, segments=32, radius1=0.006, radius2=0.006, depth=0.032,
                              matrix=Matrix.Translation((hxc, yf - 0.016, zc)) @ Matrix.Rotation(math.radians(90), 4, "X"))
        mesh_obj(f"porta.{i + 1}.puxador.coluna", bmp, M_BRONZE, pivot, bevel=0)
    # dobradiças caneco no verso da porta
    for k, hz in enumerate((0.12, 0.86, 1.62, dz1 - dz0 - 0.12)):
        cx = (0.022 + 0.0175) * (1 if hinge_left else -1)
        bmh = bmesh.new()
        bmesh.ops.create_cone(bmh, cap_ends=True, segments=40, radius1=0.0175, radius2=0.0175, depth=0.0016,
                              matrix=Matrix.Translation((cx, 0.0008, hz)) @ Matrix.Rotation(math.radians(90), 4, "X"))
        mesh_obj(f"porta.{i + 1}.dobradica.{k + 1}", bmh, M_STEEL, pivot, bevel=0)
        arm = box_bm(min(0, cx) - 0.004 if hinge_left else cx - 0.0, 0.0016, hz - 0.008,
                     cx + 0.004 if hinge_left else max(0, cx) + 0.004, 0.014, hz + 0.008)
        if hinge_left:
            arm = box_bm(-0.004, 0.0016, hz - 0.008, cx, 0.014, hz + 0.008)
        else:
            arm = box_bm(cx, 0.0016, hz - 0.008, 0.004, 0.014, hz + 0.008)
        mesh_obj(f"porta.{i + 1}.braco.{k + 1}", arm, M_STEEL, pivot, bevel=0.0006)
    sign = -1 if hinge_left else 1                 # abre para fora (y negativo)
    t_close0 = 0.612 + i * 0.033
    DOORS.append({"pivot": pivot, "rest": Vector(pivot_loc), "sign": sign,
                  "offset": Vector((0.10 * (-1 if hinge_left else 1), -0.50, 0.0)),
                  "arrive": (0.580 + i * 0.012, 0.620 + i * 0.012),
                  "close": (t_close0, t_close0 + 0.050)})

# ------------------------------------------------------------- serragem
dust_bm = bmesh.new()
rnd = random.Random(11)
for _ in range(420):
    r = rnd.uniform(0.00008, 0.00025)
    c = Vector((rnd.uniform(1.28, 1.52), rnd.uniform(-0.25, 0.12), rnd.uniform(2.50, 2.78)))
    bmesh.ops.create_icosphere(dust_bm, subdivisions=1, radius=r, matrix=Matrix.Translation(c))
M_DUST, bd, _ = simple_material("Serragem", srgb("#E6CFA6"), rough=0.8)
try:
    inp(bd, "Subsurface Weight").default_value = 0.4
except KeyError:
    pass
DUST = mesh_obj("serragem", dust_bm, M_DUST, None, bevel=0, smooth=False)

# ------------------------------------------------------------ ambientes
# Estúdio: ciclorama escuro quente (piso + curva + fundo, sem horizonte)
cyc = bmesh.new()
prof = []
R = 3.0
for k in range(17):
    a = math.radians(90 * k / 16)
    prof.append((6.0 + R * math.sin(a), R - R * math.cos(a)))
prof = [(-30.0, 0.0)] + prof + [(6.0 + R, 14.0)]
verts_l = [cyc.verts.new((-30, y, z)) for y, z in prof]
verts_r = [cyc.verts.new((30, y, z)) for y, z in prof]
for i in range(len(prof) - 1):
    cyc.faces.new((verts_l[i], verts_r[i], verts_r[i + 1], verts_l[i + 1]))
bmesh.ops.recalc_face_normals(cyc, faces=cyc.faces)
M_CYC, b_cyc, _ = simple_material("Ciclorama", srgb("#2A231E"), rough=0.62, spec=0.35)
CYC = mesh_obj("ciclorama", cyc, M_CYC, None, bevel=0)
CYC.location.z = -0.0005

# Piso: estúdio fosco -> réguas largas de madeira (mistura animada)
M_FLOOR = bpy.data.materials.new("Piso")
nt = nodes_clear(M_FLOOR)
L = nt.links
studio = nt.nodes.new("ShaderNodeBsdfPrincipled")
studio.inputs["Base Color"].default_value = (*srgb("#2A231E"), 1)
studio.inputs["Roughness"].default_value = 0.58
planks = nt.nodes.new("ShaderNodeBsdfPrincipled")
tc = nt.nodes.new("ShaderNodeTexCoord")
brick = nt.nodes.new("ShaderNodeTexBrick")
brick.offset = 0.37
brick.offset_frequency = 1
brick.squash = 1.0
brick.inputs["Scale"].default_value = 1.0
brick.inputs["Mortar Size"].default_value = 0.0012
brick.inputs["Brick Width"].default_value = 2.4
brick.inputs["Row Height"].default_value = 0.22
brick.inputs["Color1"].default_value = (1, 1, 1, 1)
brick.inputs["Color2"].default_value = (0.8, 0.8, 0.8, 1)
brick.inputs["Mortar"].default_value = (0, 0, 0, 1)
# réguas correm em profundidade (y)
swz = nt.nodes.new("ShaderNodeSeparateXYZ")
L.new(tc.outputs["Object"], swz.inputs[0])
cmb = nt.nodes.new("ShaderNodeCombineXYZ")
L.new(swz.outputs[1], cmb.inputs[0]); L.new(swz.outputs[0], cmb.inputs[1])
L.new(cmb.outputs[0], brick.inputs["Vector"])
fl_grain = nt.nodes.new("ShaderNodeTexWave")
fl_grain.wave_type = "BANDS"; fl_grain.bands_direction = "X"
fl_grain.inputs["Scale"].default_value = 3.0
fl_grain.inputs["Distortion"].default_value = 8.0
fl_grain.inputs["Detail"].default_value = 3.0
sc2 = nt.nodes.new("ShaderNodeCombineXYZ")
mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MULTIPLY"; mx.inputs[1].default_value = 1.0
my = nt.nodes.new("ShaderNodeMath"); my.operation = "MULTIPLY"; my.inputs[1].default_value = 0.08
L.new(swz.outputs[0], mx.inputs[0]); L.new(swz.outputs[1], my.inputs[0])
L.new(mx.outputs[0], sc2.inputs[0]); L.new(my.outputs[0], sc2.inputs[1])
L.new(sc2.outputs[0], fl_grain.inputs["Vector"])
fl_ramp = nt.nodes.new("ShaderNodeValToRGB")
fl_ramp.color_ramp.elements[0].color = (*srgb("#B08F68"), 1)
fl_ramp.color_ramp.elements[1].color = (*srgb("#C6A781"), 1)
L.new(fl_grain.outputs["Fac"], fl_ramp.inputs[0])
fl_mul = nt.nodes.new("ShaderNodeMix"); fl_mul.data_type = "RGBA"; fl_mul.blend_type = "MULTIPLY"
fl_mul.inputs["Factor"].default_value = 1.0
L.new(fl_ramp.outputs["Color"], fl_mul.inputs["A"])
L.new(brick.outputs["Color"], fl_mul.inputs["B"])
L.new(fl_mul.outputs["Result"], planks.inputs["Base Color"])
planks.inputs["Roughness"].default_value = 0.48
try:
    inp(planks, "Coat Weight", "Coat").default_value = 0.08
except KeyError:
    pass
fl_bump = nt.nodes.new("ShaderNodeBump")
fl_bump.inputs["Strength"].default_value = 0.4
fl_bump.inputs["Distance"].default_value = 0.001
L.new(brick.outputs["Fac"], fl_bump.inputs["Height"])
L.new(fl_bump.outputs["Normal"], planks.inputs["Normal"])
fl_mix = nt.nodes.new("ShaderNodeMixShader")
FLOOR_MIX = fl_mix.inputs["Fac"]
L.new(studio.outputs[0], fl_mix.inputs[1]); L.new(planks.outputs[0], fl_mix.inputs[2])
outn = nt.nodes.new("ShaderNodeOutputMaterial")
L.new(fl_mix.outputs[0], outn.inputs["Surface"])
FLOOR = mesh_obj("piso", box_bm(-30, -30, -0.02, 30, 6.0, 0.0), M_FLOOR, None, bevel=0, smooth=False)

# Ambiente: parede de gesso com nicho, teto rente ao tampo
M_GESSO = bpy.data.materials.new("Gesso")
nt = nodes_clear(M_GESSO)
g, _o = principled(nt)
g.inputs["Base Color"].default_value = (*srgb("#E9E2D7"), 1)
g.inputs["Roughness"].default_value = 0.88
gn = nt.nodes.new("ShaderNodeTexNoise"); gn.inputs["Scale"].default_value = 18.0
gbump = nt.nodes.new("ShaderNodeBump"); gbump.inputs["Strength"].default_value = 0.04
nt.links.new(gn.outputs["Fac"], gbump.inputs["Height"]); nt.links.new(gbump.outputs["Normal"], g.inputs["Normal"])

WALL_T = 0.12
# o guarda-roupa avança 7 cm à frente do plano da parede: portas em destaque, laterais pegam o sol
WALL_FRONT = 0.050
WALLS = []
wl = empty("parede.esquerda.eixo", (0, 0, 0))
mesh_obj("parede.esquerda", box_bm(-12.0, WALL_FRONT, 0.0, -W / 2 - 0.0015, D + 0.4, 3.2), M_GESSO, wl, bevel=0.002)
wr = empty("parede.direita.eixo", (0, 0, 0))
mesh_obj("parede.direita", box_bm(W / 2 + 0.0015, WALL_FRONT, 0.0, 12.0, D + 0.4, 3.2), M_GESSO, wr, bevel=0.002)
WALLS = [(wl, 0.720, 0.800), (wr, 0.735, 0.815)]
ceil = empty("teto.eixo", (0, 0, 0))
mesh_obj("teto", box_bm(-12.0, -5.0, H + 0.0015, 12.0, D + 0.4, H + 0.15), M_GESSO, ceil, bevel=0)
mesh_obj("sanca", box_bm(-W / 2 - 0.0015, WALL_FRONT, H + 0.0015, W / 2 + 0.0015, D + 0.4, 3.2), M_GESSO, ceil, bevel=0)
CEIL = (ceil, 0.785, 0.850)
for _c in ceil.children:
    _c.visible_shadow = False

# Gobo: janela com cortina de linho, fora de quadro (invisível à câmera)
M_GOBO = bpy.data.materials.new("Gobo")
nt = nodes_clear(M_GOBO)
L = nt.links
tcg = nt.nodes.new("ShaderNodeTexCoord")
sepg = nt.nodes.new("ShaderNodeSeparateXYZ")
L.new(tcg.outputs["Object"], sepg.inputs[0])


def frame_mask(axis_out, count, width):
    # caixilho: faixas opacas a cada 1/count, largura `width`
    m = nt.nodes.new("ShaderNodeMath"); m.operation = "MULTIPLY"; m.inputs[1].default_value = count
    L.new(axis_out, m.inputs[0])
    fr = nt.nodes.new("ShaderNodeMath"); fr.operation = "FRACT"
    L.new(m.outputs[0], fr.inputs[0])
    s = nt.nodes.new("ShaderNodeMath"); s.operation = "PINGPONG"; s.inputs[1].default_value = 0.5
    L.new(fr.outputs[0], s.inputs[0])
    lt = nt.nodes.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = width
    L.new(s.outputs[0], lt.inputs[0])
    return lt.outputs[0]


mx_ = frame_mask(sepg.outputs[0], 0.588, 0.02)
mz_ = frame_mask(sepg.outputs[1], 0.4, 0.015)
mmax0 = nt.nodes.new("ShaderNodeMath"); mmax0.operation = "MAXIMUM"
L.new(mx_, mmax0.inputs[0]); L.new(mz_, mmax0.inputs[1])


def outside(axis_out, half):
    a = nt.nodes.new("ShaderNodeMath"); a.operation = "ABSOLUTE"
    L.new(axis_out, a.inputs[0])
    g = nt.nodes.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = half
    L.new(a.outputs[0], g.inputs[0])
    return g.outputs[0]


# parede opaca em volta de uma janela alta (o resto do sol é bloqueado)
ox_ = outside(sepg.outputs[0], 0.85)
oz_ = outside(sepg.outputs[1], 1.25)
mmax1 = nt.nodes.new("ShaderNodeMath"); mmax1.operation = "MAXIMUM"
L.new(ox_, mmax1.inputs[0]); L.new(oz_, mmax1.inputs[1])
mmax = nt.nodes.new("ShaderNodeMath"); mmax.operation = "MAXIMUM"
L.new(mmax0.outputs[0], mmax.inputs[0]); L.new(mmax1.outputs[0], mmax.inputs[1])
# linho: trama leve e dobras verticais suaves
folds = nt.nodes.new("ShaderNodeTexWave"); folds.wave_type = "BANDS"; folds.bands_direction = "X"
folds.inputs["Scale"].default_value = 1.2; folds.inputs["Distortion"].default_value = 1.5
cv = nt.nodes.new("ShaderNodeCombineXYZ")
L.new(sepg.outputs[0], cv.inputs[0]); L.new(sepg.outputs[1], cv.inputs[1])
L.new(cv.outputs[0], folds.inputs["Vector"])
lin = nt.nodes.new("ShaderNodeMapRange")
lin.inputs["To Min"].default_value = 0.35; lin.inputs["To Max"].default_value = 0.75
L.new(folds.outputs["Fac"], lin.inputs["Value"])
transp = nt.nodes.new("ShaderNodeBsdfTransparent")
transp.inputs["Color"].default_value = (1.0, 0.93, 0.84, 1)
dark = nt.nodes.new("ShaderNodeBsdfDiffuse")
dark.inputs["Color"].default_value = (0.02, 0.02, 0.02, 1)
mixl = nt.nodes.new("ShaderNodeMixShader")
L.new(lin.outputs["Result"], mixl.inputs["Fac"])
L.new(dark.outputs[0], mixl.inputs[1]); L.new(transp.outputs[0], mixl.inputs[2])
mixf = nt.nodes.new("ShaderNodeMixShader")
mixf.inputs["Fac"].default_value = 0.0
L.new(mixl.outputs[0], mixf.inputs[1]); L.new(dark.outputs[0], mixf.inputs[2])
og = nt.nodes.new("ShaderNodeOutputMaterial")
L.new(mixf.outputs[0], og.inputs["Surface"])

# ------------------------------------------------------------------ luzes

def area(name, size, loc, look_at, energy, color=(1, 1, 1), shape="RECTANGLE", size_y=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size
    ld.size_y = size_y or size
    ld.energy = energy
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    d = Vector(look_at) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    link(ob)
    return ob


KEY = area("softbox", 1.8, (-3.6, -2.6, 2.4), (0.3, 0.3, 1.2), 0.0, (1.0, 0.95, 0.88), size_y=2.6)
RIM = area("contraluz", 0.6, (3.0, 2.8, 2.2), (0.6, -0.2, 1.3), 0.0, (1.0, 0.90, 0.78), size_y=3.0)
FILL = area("rebatedor", 4.0, (2.5, -6.0, 1.6), (0.0, 0.3, 1.2), 0.0, (1.0, 0.96, 0.90))
# luz de céu entrando pela janela (direita, fora de quadro): direta, macia e sem ruído
SKY = area("janela", 3.0, (7.0, -5.0, 1.4), (-0.3, 0.3, 1.1), 0.0, (0.93, 0.96, 1.0), size_y=2.4)
for _l in (KEY, RIM, FILL, SKY):
    _l.visible_camera = False
    _l.visible_glossy = True

sun_d = bpy.data.lights.new("sol", "SUN")
sun_d.angle = math.radians(0.45)
sun_d.color = (1.0, 0.86, 0.70)
SUN = bpy.data.objects.new("sol", sun_d)
link(SUN)
sun_dir = Vector((-0.80, 0.52, -0.30)).normalized()     # vem da direita, à frente, baixo
SUN.rotation_euler = sun_dir.to_track_quat("-Z", "Y").to_euler()
gobo_center = Vector((-0.7, 0.0, 1.0)) - sun_dir * 15.0
GOBO = empty("gobo.janela", gobo_center)
GOBO.rotation_euler = (-sun_dir).to_track_quat("Z", "Y").to_euler()
M_BLOCK, _, _ = simple_material("GoboBloqueio", (0.02, 0.02, 0.02), rough=1.0)
WIN_W, WIN_H = 1.8, 2.6
for nm, (x0, y0, x1, y1) in {
    "esq": (-30, -30, -WIN_W / 2, 30), "dir": (WIN_W / 2, -30, 30, 30),
    "baixo": (-WIN_W / 2, -30, WIN_W / 2, -WIN_H / 2), "cima": (-WIN_W / 2, WIN_H / 2, WIN_W / 2, 30),
    "montante": (-0.025, -WIN_H / 2, 0.025, WIN_H / 2),
    "travessa": (-WIN_W / 2, 0.30 - 0.02, WIN_W / 2, 0.30 + 0.02),
}.items():
    ob = mesh_obj("gobo." + nm, box_bm(x0, y0, -0.01, x1, y1, 0.01), M_BLOCK, GOBO, bevel=0, smooth=False)
    ob.visible_camera = False
    ob.visible_glossy = False
    ob.visible_diffuse = False
# cortina de linho: deixa passar parte da luz, com dobras suaves
lin_bm = bmesh.new()
bmesh.ops.create_grid(lin_bm, x_segments=1, y_segments=1, size=1.0)
for v in lin_bm.verts:
    v.co.x *= WIN_W / 2
    v.co.y *= WIN_H / 2
    v.co.z = 0.3
LINEN = mesh_obj("gobo.linho", lin_bm, M_GOBO, GOBO, bevel=0, smooth=False)
LINEN.visible_camera = False
LINEN.visible_glossy = False
LINEN.visible_diffuse = False

# luz que vaza pelas frestas quando o LED acende
LED_LIGHT = area("led.luz", 1.2, ((left_x0 + left_x1) / 2, 0.06, MALEIRO_Z - 0.015),
                 ((left_x0 + left_x1) / 2, 0.06, 0.0), 0.0, (1.0, 0.70, 0.42), size_y=0.02)
LED_LIGHT.parent = led_pivot
LED_LIGHT.matrix_parent_inverse = led_pivot.matrix_world.inverted()

# mundo: escuro quente no estúdio, céu suave no ambiente
world = bpy.data.worlds.new("Mundo")
SC.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes.get("Background") or wn.nodes.new("ShaderNodeBackground")
WORLD_COLOR = bg.inputs["Color"]
WORLD_STRENGTH = bg.inputs["Strength"]
if not bg.outputs[0].is_linked:
    wo = wn.nodes.get("World Output") or wn.nodes.new("ShaderNodeOutputWorld")
    wn.links.new(bg.outputs[0], wo.inputs[0])

# ------------------------------------------------------------------ câmera
cam_d = bpy.data.cameras.new("camera")
CAM = bpy.data.objects.new("camera", cam_d)
link(CAM)
SC.camera = CAM
cam_d.sensor_width = 36.0
cam_d.clip_start = 0.02
cam_d.clip_end = 200
cam_d.dof.use_dof = os.environ.get("NODOF") is None
cam_d.dof.aperture_blades = 9

# poses-chave: p, órbita (graus; 0 = frontal, + = direita), distância, alvo, altura, lente, f/
CAM_KEYS = {
    "desktop": [
        (0.00, 40.0, 0.40, (1.396, 0.004, 2.585), 2.70, 65, 4.0),
        (0.09, 34.0, 0.34, (1.396, 0.004, 2.585), 2.68, 65, 4.0),
        (0.22, 14.0, 9.4, (0.00, 0.20, 1.48), 1.38, 50, 8.0),
        (0.42, -6.0, 8.8, (0.00, 0.25, 1.36), 1.32, 50, 8.0),
        (0.58, -9.0, 7.6, (-0.05, 0.20, 1.33), 1.30, 50, 8.0),
        (0.72, -3.0, 7.6, (0.00, 0.10, 1.33), 1.30, 50, 8.0),
        (0.90, -14.0, 7.6, (0.05, 0.10, 1.36), 1.24, 50, 8.0),
        (1.00, -14.0, 7.4, (0.05, 0.10, 1.36), 1.24, 50, 8.0),
    ],
    "mobile": [
        (0.00, 40.0, 0.42, (1.396, 0.004, 2.585), 2.70, 65, 4.0),
        (0.09, 34.0, 0.36, (1.396, 0.004, 2.585), 2.68, 65, 4.0),
        (0.22, 12.0, 8.6, (0.00, 0.20, 1.55), 1.38, 50, 8.0),
        (0.42, -5.0, 7.6, (0.00, 0.25, 1.36), 1.32, 50, 8.0),
        (0.58, -8.0, 6.8, (-0.05, 0.20, 1.33), 1.30, 50, 8.0),
        (0.72, -3.0, 6.5, (0.00, 0.10, 1.33), 1.30, 50, 8.0),
        (0.90, -12.0, 6.5, (0.02, 0.10, 1.36), 1.24, 50, 8.0),
        (1.00, -12.0, 6.3, (0.02, 0.10, 1.36), 1.24, 50, 8.0),
    ],
}


def catmull(keys, p, idx, log=False):
    ps = [k[0] for k in keys]
    vals = [k[idx] for k in keys]
    if log:
        vals = [math.log(v) for v in vals]
    if p <= ps[0]:
        v = vals[0]
    elif p >= ps[-1]:
        v = vals[-1]
    else:
        i = max(j for j in range(len(ps) - 1) if ps[j] <= p)
        t = (p - ps[i]) / (ps[i + 1] - ps[i])
        t = t * t * (3 - 2 * t) if (vals[i] == vals[i - 1] if i > 0 else True) else t
        p0 = vals[i - 1] if i > 0 else vals[i]
        p1, p2 = vals[i], vals[i + 1]
        p3 = vals[i + 2] if i + 2 < len(vals) else vals[i + 1]
        # Catmull-Rom com tangentes zeradas nas pontas de cada trecho parado
        m1 = 0.0 if p0 == p1 else (p2 - p0) / 2
        m2 = 0.0 if p2 == p3 else (p3 - p1) / 2
        t2, t3 = t * t, t * t * t
        v = (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2
    return math.exp(v) if log else v


def camera_pose(p, orient):
    keys = CAM_KEYS[orient]
    # a transição macro -> plano aberto acontece entre 0.09 e 0.22 com ease suave
    theta = math.radians(catmull(keys, p, 1))
    dist = catmull(keys, p, 2, log=True)
    tgt = Vector([catmull([(k[0], *k[3]) for k in keys], p, j) for j in (1, 2, 3)])
    height = catmull(keys, p, 4)
    lens = catmull(keys, p, 5)
    fstop = catmull(keys, p, 6, log=True)
    horiz = math.sqrt(max(dist ** 2 - (height - tgt.z) ** 2, 1e-6))
    pos = Vector((tgt.x + math.sin(theta) * horiz, tgt.y - math.cos(theta) * horiz, height))
    CAM.location = pos
    CAM.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens
    cam_d.dof.focus_distance = (tgt - pos).length
    cam_d.dof.aperture_fstop = fstop
    cam_d.sensor_fit = "HORIZONTAL" if orient == "desktop" else "VERTICAL"
    cam_d.sensor_height = 36.0 if orient == "mobile" else 24.0


# --------------------------------------------------------------- animação

def pose(p, orient):
    for pt in PARTS:
        k = span(p, pt["t0"], pt["t1"])
        pt["pivot"].location = pt["rest"] + pt["offset"] * (1 - k)
    for dr in DRAWERS:
        k = span(p, dr["t0"], dr["t1"])
        loc = dr["rest"] + dr["offset"] * (1 - k)
        # abre 15 cm e fecha com amortecimento (sem rebote)
        a0 = dr["open0"]
        op = span(p, a0, a0 + 0.012, EASE_SOFT) - span(p, a0 + 0.014, a0 + 0.034, EASE_FIT)
        loc.y -= 0.15 * op
        dr["pivot"].location = loc
    for dd in DOORS:
        a, b = dd["arrive"]
        k = span(p, a, b)
        dd["pivot"].location = dd["rest"] + dd["offset"] * (1 - k)
        c0, c1 = dd["close"]
        ang = 95.0 * (1 - span(p, c0, c1, EASE_DOOR))
        dd["pivot"].rotation_euler = (0, 0, math.radians(ang) * dd["sign"])

    # luz: escuro total -> softbox lateral acende (ato 1)
    on = span(p, 0.008, 0.085, EASE_SOFT)
    room = span(p, 0.800, 0.890, EASE_SOFT)
    dim = span(p, 0.720, 0.860, EASE_SOFT)   # estúdio apaga enquanto as paredes sobem
    KEY.data.energy = 1400.0 * on * (1 - 0.97 * dim)
    RIM.data.energy = 520.0 * span(p, 0.03, 0.10, EASE_SOFT) * (1 - 0.95 * dim)
    FILL.data.energy = 160.0 * span(p, 0.10, 0.22, EASE_SOFT) * (1 - 0.85 * dim)
    SUN.data.energy = 14.0 * room
    SKY.data.energy = 450.0 * room
    SC.view_settings.exposure = -1.0 * room
    led = span(p, 0.860, 0.900, EASE_SOFT)
    LED_STRENGTH.default_value = 9.0 * led
    LED_LIGHT.data.energy = 14.0 * led
    WORLD_COLOR.default_value = (*lerpv(srgb("#16110D"), (0.62, 0.66, 0.72), room), 1)
    WORLD_STRENGTH.default_value = lerp(0.05, 0.12, room)

    # integração: paredes sobem, teto fecha, piso vira réguas
    for ob, a, b in WALLS:
        ob.location.z = -3.3 * (1 - span(p, a, b, EASE_FIT))
    c, a, b = CEIL
    c.location.z = 1.4 * (1 - span(p, a, b, EASE_FIT))
    FLOOR_MIX.default_value = span(p, 0.800, 0.870, EASE_SOFT)
    hide_room = p < 0.70
    for ob, _, _ in WALLS:
        for ch in ob.children:
            ch.hide_render = hide_room
    for ch in CEIL[0].children:
        ch.hide_render = p < 0.76
    CYC.hide_render = p > 0.86
    for ch in GOBO.children:
        ch.hide_render = p < 0.78

    # serragem suspensa: desce devagar e some quando a câmera recua
    DUST.location = (0, 0.02 * p, -0.25 * p)
    DUST.hide_render = p > 0.16

    camera_pose(p, orient)


# ------------------------------------------------------------------ render

def setup_render(res, samples):
    r = SC.render
    r.resolution_x = int(res[0] * SCALE)
    r.resolution_y = int(res[1] * SCALE)
    r.resolution_percentage = 100
    r.image_settings.file_format = "PNG"
    r.image_settings.color_depth = "16"
    r.image_settings.color_mode = "RGB"
    r.film_transparent = False
    cy = SC.cycles
    cy.device = "CPU"
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = float(os.environ.get("ADAPTIVE", "0.04"))
    cy.use_denoising = True
    cy.denoiser = "OPENIMAGEDENOISE"
    try:
        cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        cy.denoising_prefilter = "ACCURATE"
    except Exception:
        pass
    cy.max_bounces = 12
    cy.diffuse_bounces = 3
    cy.glossy_bounces = 3
    cy.transmission_bounces = 4
    cy.transparent_max_bounces = 6
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6.0
    cy.blur_glossy = 1.0
    r.use_motion_blur = False
    vs = SC.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            vs.look = look
            break
        except TypeError:
            continue
    vs.exposure = 0.0
    r.threads_mode = "AUTO"
    r.use_persistent_data = True


def render_seq(orient, n, out_dir, frames=None):
    os.makedirs(out_dir, exist_ok=True)
    frames = frames or list(range(1, n + 1))
    for f in frames:
        path = os.path.join(out_dir, f"{f:04d}.png")
        if SKIP_EXISTING and os.path.exists(path):
            continue
        p = (f - 1) / (n - 1)
        pose(p, orient)
        SC.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print(f"[wardrobe] {orient} frame {f}/{n} p={p:.3f} -> {path}", flush=True)


def bake_keyframes(orient, n):
    """Grava a animação em keyframes (para abrir o .blend e inspecionar)."""
    SC.frame_start, SC.frame_end = 1, n
    animated = [pt["pivot"] for pt in PARTS] + [d["pivot"] for d in DRAWERS] + [d["pivot"] for d in DOORS]
    animated += [w for w, _, _ in WALLS] + [CEIL[0], CAM, DUST]
    for f in range(1, n + 1):
        pose((f - 1) / (n - 1), orient)
        for ob in animated:
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_euler", frame=f)
        for lt in (KEY, RIM, FILL, SUN, LED_LIGHT):
            lt.data.keyframe_insert("energy", frame=f)
        cam_d.keyframe_insert("lens", frame=f)
        FLOOR_MIX.keyframe_insert("default_value", frame=f)
        LED_STRENGTH.keyframe_insert("default_value", frame=f)


def main():
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    frames = [int(x) for x in FRAMES_ARG.split(",")] if FRAMES_ARG else None
    if TARGET in ("desktop", "mobile"):
        cfg = CONFIG[TARGET]
        setup_render(cfg["res"], SAMPLES)
        out = OUT or os.path.join(root, "build", "render", TARGET)
        if BLEND:
            bake_keyframes(TARGET, cfg["frames"])
            bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(BLEND))
        render_seq(TARGET, cfg["frames"], out, frames)
    elif TARGET == "still":
        out = OUT or os.path.join(root, "build", "render", "still")
        os.makedirs(out, exist_ok=True)
        for orient, res in (("desktop", (1920, 1080)), ("mobile", (1080, 1920))):
            setup_render(res, SAMPLES)
            pose(1.0, orient)
            SC.render.filepath = os.path.join(out, f"{orient}.png")
            bpy.ops.render.render(write_still=True)
            print(f"[wardrobe] still {orient} -> {SC.render.filepath}", flush=True)
    elif TARGET == "none":
        pass
    else:
        raise SystemExit(f"target desconhecido: {TARGET}")


main()

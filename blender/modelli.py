"""Prepara i modelli del gioco: scansioni CC0 di Poly Haven alleggerite, più bancone e biliardo modellati qui.
Uso: python blender/modelli.py CARTELLA   (con dentro ph/<nome>/<nome>.gltf e tx/<materiale>_{d,n,a}.jpg)"""
import bpy, os, sys
from mathutils import Vector, Matrix
SRC, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
# nome nel gioco: (modello, triangoli massimi, lato texture, altezza forzata, solo questo pezzo)
M = {
 'bidone': ('Barrel_01', 1100, 512), 'bidone_blu': ('barrel_03', 900, 512), 'bidone_ruggine': ('barrel_stove', 1300, 512), 'botte': ('wine_barrel_01', 2600, 512),
 'sgabello': ('bar_chair_round_01', 2400, 256), 'sgabello_ferro': ('metal_stool_01', 2200, 256), 'sgabello_basso': ('wooden_stool_01', 1700, 256), 'panca': ('painted_wooden_bench', 630, 512),
 'cassa_soldi': ('CashRegister_01', 5000, 512), 'divano': ('sofa_02', 2728, 512), 'divano_chiaro': ('Sofa_01', 3400, 512), 'tavolo': ('round_wooden_table_01', 2400, 512), 'tavolino': ('round_wooden_table_02', 1900, 512),
 'scaffale': ('steel_frame_shelves_03', 3200, 512), 'scaffale_ferro': ('worn_metal_rack', 2200, 512), 'cassa_legno': ('wooden_crate_01', 2200, 512), 'cassa_lunga': ('wooden_crate_02', 2000, 512),
 'cassetta': ('plastic_crate_02', 2800, 256), 'cartone': ('cardboard_box_01', 900, 512), 'estintore': ('korean_fire_extinguisher_01', 2800, 512), 'credenza': ('vintage_cabinet_01', 6500, 512),
 'scrivania': ('metal_office_desk', 3000, 512), 'gnomo': ('garden_gnome', 7000, 1024), 'bombola': ('small_lpg_tank', 1800, 256), 'baule': ('treasure_chest', 5200, 512), 'tavolata': ('wooden_picnic_table', 2400, 512),
 'cucina': ('electric_stove', 3800, 512), 'mobiletto': ('painted_wooden_cabinet', 2000, 512), 'calici': ('brass_goblets', 2400, 256), 'tv': ('television_02', 1500, 512), 'stereo': ('boombox', 4200, 512),
 'pendola': ('vintage_grandfather_clock_01', 3600, 512), 'toro': ('bull_head', 3500, 512), 'freccette': ('dartboard', 700, 512), 'trono': ('chinese_armchair', 2500, 512), 'letto': ('old_bed_frame', 6000, 256),
 'sacco': ('trashbag', 2200, 256), 'secchio': ('wooden_bucket_01', 1700, 256), 'brocca': ('jug_01', 900, 256), 'cartello': ('WetFloorSign_01', 228, 256), 'topo': ('street_rat', 2200, 256),
 'lampada': ('hanging_industrial_lamp', 1800, 256), 'pentola': ('brass_pot_01', 900, 256), 'vaso': ('brass_vase_03', 900, 256), 'scudo': ('kite_shield', 2200, 512), 'martello': ('sledgehammer_01', 1500, 512),
}
bpy.ops.wm.read_factory_settings(use_empty=True)
done = []
def finish(name, obs, tris, tex, floor=True):
    for o in obs:
        for m in list(o.modifiers): o.modifiers.remove(m)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
    if n > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    v = [x.co for x in o.data.vertices]; lo = Vector([min(c[i] for c in v) for i in range(3)]); hi = Vector([max(c[i] for c in v) for i in range(3)]); mid = (lo + hi) / 2
    o.data.transform(Matrix.Translation((-mid.x, -mid.y, -lo.z if floor else -hi.z))); o.name = o.data.name = name
    for s in o.material_slots:
        for nd in s.material.node_tree.nodes:
            if nd.type == 'TEX_IMAGE' and nd.image and max(nd.image.size) > tex: nd.image.scale(tex, tex)
    done.append(o); o.select_set(False); print('OK', name, n, '->', len(o.data.polygons), [round(x, 2) for x in hi - lo], flush=True); return o
def load(src):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/ph/{src}/{src}.gltf'); new = [o for o in bpy.data.objects if o not in old]; return [o for o in new if o.type == 'MESH']
for k, (src, tris, tex) in M.items(): finish(k, load(src), tris, tex, floor=k != 'lampada')
for i, o in enumerate(sorted(load('wine_bottles_01'), key=lambda o: o.matrix_world.translation.x)): finish(f'bottiglia{i}', [o], 1100, 256)

# ------------------------------------------------ modellati qui, con materiali fotografati
def mat(name, tx, tint=(1, 1, 1), size=512, rough=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    def im(s, raw): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{SRC}/tx/{tx}_{s}.jpg'); t.image.scale(size, size); t.image.colorspace_settings.name = 'Non-Color' if raw else 'sRGB'; return t
    d = im('d', False); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(d.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); L.new(mx.outputs[2], b.inputs['Base Color'])
    n = im('n', True); nm = N.new('ShaderNodeNormalMap'); L.new(n.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
    if rough is None: a = im('a', True); s = N.new('ShaderNodeSeparateColor'); L.new(a.outputs[0], s.inputs[0]); L.new(s.outputs[1], b.inputs['Roughness']); L.new(s.outputs[2], b.inputs['Metallic'])
    else: b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
    return m
def plain(name, col, rough, metal=0): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def box(w, d, h, x, y, z, m, bev=.012, uv=1.1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True, location=False)
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 2; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=uv); bpy.ops.object.mode_set(mode='OBJECT'); o.data.materials.append(m); bpy.ops.object.shade_auto_smooth(angle=.7); 
    for q in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
    return o
def cyl(r, h, x, y, z, m, rot=(0, 0, 0), n=20):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=(x, y, z), rotation=rot); o = bpy.context.object; bpy.ops.object.shade_auto_smooth(angle=.7); o.data.materials.append(m)
    for q in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
    return o
H = 1.5708; wood = mat('legno_scuro', 'dark_wooden_planks', (.62, .4, .27)); top = mat('legno_piano', 'old_wood_floor', (.8, .5, .33)); brass = plain('ottone', (.45, .28, .1), .32, 1); felt = plain('panno', (.015, .12, .06), .95); black = plain('nero', (.01, .01, .01), .6)
b = [box(2.7, .62, .98, 0, .04, .55, wood, uv=1.4), box(2.8, .86, .07, 0, 0, 1.065, top, .025), box(2.74, .7, .1, 0, .02, .05, black)] + [box(.5, .03, .62, -1.08 + i * .54, -.285, .6, wood, .012, .8) for i in range(5)] + [box(.05, .05, .95, -1.35 + i * .54, -.285, .55, top) for i in range(6)]
b += [cyl(.022, 2.7, 0, -.43, .2, brass, (0, H, 0), 12)] + [cyl(.014, .16, x, -.36, .2, brass, (H, 0, 0), 8) for x in (-1.2, -.4, .4, 1.2)]; finish('bancone', b, 9999, 512)
b = [box(2.6, 1.5, .2, 0, 0, .76, wood, .03), box(2.32, 1.22, .03, 0, 0, .87, felt, 0)] + [box(2.6, .13, .09, 0, s * .685, .9, top, .025) for s in (-1, 1)] + [box(.13, 1.26, .09, s * 1.235, 0, .9, top, .025) for s in (-1, 1)]
b += [box(.17, .17, .7, x, y, .35, wood, .03) for x in (-1.08, 1.08) for y in (-.55, .55)] + [cyl(.062, .02, x, y, .893, black) for x in (-1.14, 0, 1.14) for y in (-.59, .59)]; finish('biliardo', b, 9999, 512)

for o in list(bpy.data.objects):
    if o not in done: bpy.data.objects.remove(o)
for i, o in enumerate(done): o.location = (0, 0, 0)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='WEBP', export_image_quality=78, export_apply=True, export_animations=False, export_yup=True, export_tangents=False)
print('SCRITTO', os.path.getsize(OUT) // 1024, 'KB')

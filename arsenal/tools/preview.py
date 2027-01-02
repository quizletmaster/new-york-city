"""Studio render of one gun, to check the shape before it is baked.  python preview.py vk4 out.png left|right|rear|top|fp [zoom cx cz]"""
import sys, importlib, math, time
import bpy
from mathutils import Vector, Matrix
import gunlib as G

LOOK = {  # kind: (base, metal, rough)
    G.ANOD: (.035, .85, .46), G.STEEL: (.055, .95, .34), G.BARE: (.42, 1, .28), G.POLY: (.022, 0, .5), G.RUBBER: (.014, 0, .75),
    G.GRIP: (.018, 0, .68), G.WOOD: ((.17, .06, .025), 0, .42), G.BRASS: ((.62, .42, .16), 1, .28), G.COPPER: ((.6, .28, .14), 1, .3),
    G.GLASS: ((.05, .02, .08), .2, .04), G.MARK: (.55, 0, .6), G.GLOW: ((.9, .05, .03), 0, .4), G.STAIN: (.35, 1, .3), G.DARK: (.004, 0, .9)}


def look(parts):
    for o in parts.values():
        o.data.materials.clear()
        for k in range(14):
            m = bpy.data.materials.get(f'k{k}') or bpy.data.materials.new(f'k{k}')
            m.use_nodes = True
            b = m.node_tree.nodes['Principled BSDF']
            c, mt, r = LOOK[k]
            c = c if isinstance(c, tuple) else (c, c, c)
            b.inputs['Metallic'].default_value = mt; b.inputs['Roughness'].default_value = r
            if not m.node_tree.nodes.get('T'):
                a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.name = 'T'; a.attribute_name = 'tint'
                x = m.node_tree.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = c
                m.node_tree.links.new(a.outputs['Color'], x.inputs[0]); m.node_tree.links.new(x.outputs[0], b.inputs['Base Color'])
            o.data.materials.append(m)
        v = [0] * len(o.data.polygons); o.data.attributes['kind'].data.foreach_get('value', v)
        o.data.polygons.foreach_set('material_index', v)
        o.data.shade_smooth()
        o.data.set_sharp_from_angle(angle=math.radians(50))
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 50


def shoot(out, view, w=1400, h=760, zoom=1, cx=None, cz=None, spp=24):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.max_bounces = 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.world = s.world or bpy.data.worlds.new('w'); s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .17, .19, 1)
    lo = Vector((1e9,) * 3); hi = -lo
    for o in s.objects:
        if o.type == 'MESH':
            for v in o.data.vertices: lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
    c = (lo + hi) / 2; L = (hi - lo).x
    if cx is not None: c = Vector((cx, 0, cz))
    for o in [o for o in s.objects if o.type in ('LIGHT', 'CAMERA')]: bpy.data.objects.remove(o)
    d = {'left': (-.25, 1, .18), 'right': (.2, -1, .18), 'rear': (-1, .55, .42), 'front': (1, .6, .2), 'top': (-.1, .25, 1), 'under': (.3, .8, -.7), 'rright': (-1, -.6, .35)}[view]
    d = Vector(d).normalized()
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam)
    cam.data.lens = 85; cam.data.clip_end = 1e5
    cam.location = c + d * (L * 2.5 / zoom)
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
    side = 1 if d.y >= 0 else -1
    def area(p, size, e, col=(1, 1, 1), sy=None):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e * 9e6; l.size = size; l.color = col
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
        o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = c + Vector(p); o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    area((100, 250 * side, 700), 900, 1.7, (1, .97, .92), 160)
    area((-700, 200 * side, 260), 300, .9, (.75, .87, 1))
    area((650, -300 * side, 300), 200, 1.1, (1, .9, .78))
    area((0, 900 * side, -150), 900, .35, (.8, .9, 1), 120)
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = out
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv
    t = time.time()
    G.reset()
    g = importlib.import_module(a[1]).build()
    parts = g.done()
    tr = sum(len(p.vertices) - 2 for o in parts.values() for p in o.data.polygons)
    print('built', round(time.time() - t, 1), 's', tr, 'triangles', {k: len(o.data.polygons) for k, o in parts.items()})
    look(parts)
    for job in a[2:]:
        out, view, *r = job.split(',')
        r = [float(x) for x in r]
        shoot(out, view, zoom=r[0] if r else 1, cx=r[1] if len(r) > 1 else None, cz=r[2] if len(r) > 1 else None)
    print('done', round(time.time() - t, 1))

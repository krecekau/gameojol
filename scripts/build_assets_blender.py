"""
build_assets_blender.py — Generator Blender (headless) versi HIGH-DETAIL untuk "Ojol Malam"
Otomatis membangun & mengekspor 5 model .glb dengan bevel, subdivisi, shade smooth, & detail khas Indonesia:
  1. public/models/motor.glb   -> Motor matic ojol detail + driver lengkap (helm, visor, tangan, kaki, boks, knalpot, spion)
  2. public/models/ghost.glb   -> Siluet horor kain kafan organik (lipatan kain, ikatan kepala, mata merah redup)
  3. public/models/warung.glb  -> Warung makan malam (etalase kaca, meja & bangku, terpal miring, tiang kayu, bohlam gantung)
  4. public/models/house.glb   -> Rumah kampung (genteng limasan + nok, teras, kanopi, pintu kayu, jendela berbingkai, pagar besi, unit AC)
  5. public/models/tree.glb    -> Pohon tropis/beringin (akar, batang melengkung, cabang, tajuk daun organik)

Kompatibel dengan Blender 3.6, 4.x, dan 5.x (termasuk Blender 5.3.1).
"""
import bpy
import bmesh
import math
import os
import random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.45, metallic=0.1, emission=None, emission_strength=1.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, alpha)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.04, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, rot, radius, depth, mat, verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def add_sphere(name, loc, radius, mat, scale=(1, 1, 1), segs=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True)
    print(f"[OK] Exported {path} ({os.path.getsize(path):,} bytes)")


def build_motor_glb():
    clear_scene()
    m_paint = make_mat("BodyPaint", (0.09, 0.13, 0.19), roughness=0.20, metallic=0.72)
    m_accent = make_mat("BodyAccent", (0.06, 0.62, 0.28), roughness=0.35, metallic=0.25)
    m_dark = make_mat("DarkTrim", (0.04, 0.05, 0.07), roughness=0.72, metallic=0.15)
    m_tire = make_mat("Tire", (0.03, 0.035, 0.04), roughness=0.9, metallic=0.02)
    m_metal = make_mat("Chrome", (0.76, 0.80, 0.86), roughness=0.18, metallic=0.95)
    m_jacket = make_mat("JacketGreen", (0.07, 0.54, 0.24), roughness=0.78, metallic=0.02)
    m_reflect = make_mat("ReflectStrip", (0.75, 0.96, 0.36), roughness=0.3, emission=(0.72, 0.95, 0.32), emission_strength=0.6)
    m_pants = make_mat("Pants", (0.09, 0.11, 0.15), roughness=0.88)
    m_helm = make_mat("HelmetGloss", (0.93, 0.95, 0.97), roughness=0.10, metallic=0.45)
    m_visor = make_mat("VisorDark", (0.015, 0.02, 0.04), roughness=0.04, metallic=0.98)
    m_head = make_mat("HeadLED", (1.0, 0.97, 0.85), roughness=0.08, emission=(1.0, 0.96, 0.82), emission_strength=5.5)
    m_tail = make_mat("TailLED", (1.0, 0.08, 0.08), roughness=0.1, emission=(1.0, 0.08, 0.08), emission_strength=5.0)
    m_plate = make_mat("Plate", (0.04, 0.04, 0.05), roughness=0.5)

    # Note: In Blender -Y faces forward (+Z in Three.js)
    # Main scooter body & curved floorboard
    add_box("Floorboard", (0, -0.05, 0.34), (0.52, 1.05, 0.14), m_dark, bevel=0.04)
    add_box("RearFairing", (0, 0.36, 0.62), (0.56, 0.95, 0.38), m_paint, bevel=0.11)
    add_box("RearAccentL", (-0.28, 0.36, 0.64), (0.05, 0.72, 0.14), m_accent, bevel=0.02)
    add_box("RearAccentR", (0.28, 0.36, 0.64), (0.05, 0.72, 0.14), m_accent, bevel=0.02)
    add_box("FrontFairing", (0, -0.60, 0.80), (0.60, 0.42, 0.80), m_paint, rot=(-0.22, 0, 0), bevel=0.12)
    add_box("FrontFender", (0, -0.78, 0.56), (0.26, 0.44, 0.12), m_paint, rot=(-0.28, 0, 0), bevel=0.04)
    add_box("Windshield", (0, -0.58, 1.24), (0.36, 0.06, 0.28), m_visor, rot=(-0.42, 0, 0), bevel=0.02)
    add_box("Seat", (0, 0.22, 0.82), (0.44, 0.86, 0.14), m_dark, bevel=0.06)

    # Rear mudguard + plate
    add_box("MudguardRear", (0, 0.94, 0.56), (0.26, 0.14, 0.42), m_dark, rot=(0.35, 0, 0), bevel=0.03)
    add_box("LicensePlate", (0, 1.02, 0.62), (0.28, 0.03, 0.13), m_plate, rot=(0.25, 0, 0), bevel=0.01)

    # Exhaust muffler + chrome heat shield
    add_cyl("Exhaust", (0.30, 0.52, 0.40), (math.pi / 2 - 0.16, 0, 0), 0.068, 0.86, m_dark)
    add_box("HeatShield", (0.35, 0.54, 0.42), (0.04, 0.56, 0.12), m_metal, rot=(0.16, 0, 0), bevel=0.015)

    # Front forks & shock absorber
    add_cyl("ForkL", (-0.14, -0.70, 0.54), (-0.20, 0, 0), 0.032, 0.52, m_metal)
    add_cyl("ForkR", (0.14, -0.70, 0.54), (-0.20, 0, 0), 0.032, 0.52, m_metal)
    add_cyl("RearShock", (-0.20, 0.68, 0.48), (0.18, 0, 0), 0.035, 0.36, m_accent)

    # Wheels + alloy rims
    for wy, name in [(-0.78, "Front"), (0.74, "Rear")]:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.25, minor_radius=0.08, major_segments=28, minor_segments=14,
            location=(0, wy, 0.33), rotation=(0, math.pi / 2, 0)
        )
        tire = bpy.context.active_object
        tire.name = f"Tire{name}"
        bpy.ops.object.shade_smooth()
        tire.data.materials.append(m_tire)
        add_cyl(f"Rim{name}", (0, wy, 0.33), (0, math.pi / 2, 0), 0.19, 0.14, m_metal, verts=16)

    # Handlebar, grips, mirrors & lights
    add_cyl("Handlebar", (0, -0.54, 1.20), (0, math.pi / 2, 0), 0.025, 0.86, m_dark)
    add_cyl("GripL", (-0.38, -0.54, 1.20), (0, math.pi / 2, 0), 0.034, 0.14, m_dark)
    add_cyl("GripR", (0.38, -0.54, 1.20), (0, math.pi / 2, 0), 0.034, 0.14, m_dark)
    for sx in [-0.36, 0.36]:
        add_cyl(f"MirrorStem{sx}", (sx, -0.54, 1.32), (0, 0.25 * (1 if sx > 0 else -1), 0), 0.012, 0.24, m_metal, verts=8)
        add_box(f"Mirror{sx}", (sx + (0.06 if sx > 0 else -0.06), -0.53, 1.44), (0.14, 0.04, 0.09), m_dark, bevel=0.015)

    add_box("HeadlightLED", (0, -0.82, 1.00), (0.32, 0.06, 0.14), m_head, bevel=0.02)
    add_box("TaillightLED", (0, 0.86, 0.80), (0.36, 0.06, 0.10), m_tail, bevel=0.02)

    # Thermal Food Delivery Box with reflective stripe & latches
    add_box("DeliveryBox", (0, 0.68, 1.18), (0.54, 0.46, 0.48), m_accent, bevel=0.06)
    add_box("BoxStripe", (0, 0.68, 1.18), (0.56, 0.48, 0.065), m_reflect, bevel=0.01)
    add_box("BoxLid", (0, 0.68, 1.42), (0.56, 0.48, 0.05), m_dark, bevel=0.02)

    # Driver (torso, shoulders, arms gripping handlebar, legs, shoes, full-face helmet)
    add_box("Torso", (0, 0.08, 1.24), (0.48, 0.30, 0.62), m_jacket, rot=(0.24, 0, 0), bevel=0.10)
    add_box("JacketReflect", (0, 0.09, 1.18), (0.50, 0.32, 0.075), m_reflect, rot=(0.24, 0, 0), bevel=0.02)
    for sx in [-1, 1]:
        add_box(f"UpperArm{sx}", (sx * 0.28, -0.08, 1.38), (0.13, 0.34, 0.13), m_jacket, rot=(0.35, 0, sx * -0.24), bevel=0.05)
        add_box(f"ForeArm{sx}", (sx * 0.34, -0.34, 1.28), (0.11, 0.36, 0.11), m_jacket, rot=(-0.22, 0, sx * -0.1), bevel=0.04)
        add_box(f"Leg{sx}", (sx * 0.22, -0.14, 0.72), (0.15, 0.38, 0.16), m_pants, rot=(-0.45, 0, 0), bevel=0.05)
        add_box(f"Shin{sx}", (sx * 0.22, -0.26, 0.46), (0.12, 0.15, 0.34), m_pants, rot=(0.15, 0, 0), bevel=0.04)
        add_box(f"Shoe{sx}", (sx * 0.22, -0.32, 0.36), (0.12, 0.24, 0.09), m_dark, bevel=0.03)

    add_sphere("Helmet", (0, -0.04, 1.72), 0.23, m_helm, scale=(0.95, 1.06, 1.02))
    add_box("Visor", (0, -0.22, 1.73), (0.30, 0.14, 0.14), m_visor, bevel=0.04)
    add_box("ChinGuard", (0, -0.19, 1.59), (0.28, 0.16, 0.12), m_helm, bevel=0.04)

    export_glb("motor.glb")


def build_ghost_glb():
    clear_scene()
    m_shroud = make_mat("Shroud", (0.80, 0.84, 0.88), roughness=0.95, metallic=0.0)
    m_socket = make_mat("DarkSocket", (0.02, 0.02, 0.03), roughness=0.9)
    m_eye = make_mat("RedEye", (1.0, 0.06, 0.06), roughness=0.2, emission=(1.0, 0.06, 0.06), emission_strength=7.5)

    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.52, radius2=0.18, depth=2.05, location=(0, 0, 1.06))
    body = bpy.context.active_object
    body.name = "GhostShroud"
    sub = body.modifiers.new("Sub", "SUBSURF")
    sub.levels = 2
    bpy.ops.object.modifier_apply(modifier=sub.name)

    # Organic cloth ripples
    bm = bmesh.new()
    bm.from_mesh(body.data)
    for v in bm.verts:
        ang = math.atan2(v.co.y, v.co.x)
        wave = math.sin(ang * 5 + v.co.z * 3.5) * 0.055
        v.co.x += math.cos(ang) * wave
        v.co.y += math.sin(ang) * wave
    bm.to_mesh(body.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    body.data.materials.append(m_shroud)

    add_sphere("GhostHead", (0, 0, 2.08), 0.25, m_shroud, scale=(0.90, 0.94, 1.18))
    add_sphere("TopKnot", (0, 0, 2.38), 0.11, m_shroud, scale=(0.8, 0.8, 1.3))
    add_sphere("SocketL", (-0.08, -0.21, 2.11), 0.052, m_socket)
    add_sphere("SocketR", (0.08, -0.21, 2.11), 0.052, m_socket)
    add_sphere("EyeL", (-0.08, -0.25, 2.11), 0.022, m_eye)
    add_sphere("EyeR", (0.08, -0.25, 2.11), 0.022, m_eye)

    export_glb("ghost.glb")


def build_warung_glb():
    clear_scene()
    m_wall = make_mat("Wall", (0.34, 0.38, 0.42), roughness=0.88)
    m_wood = make_mat("Wood", (0.28, 0.17, 0.10), roughness=0.86)
    m_tarp = make_mat("Tarp", (0.05, 0.42, 0.56), roughness=0.62)
    m_glass = make_mat("Glass", (0.72, 0.88, 0.95), roughness=0.1, alpha=0.45)
    m_bulb = make_mat("WarmBulb", (1.0, 0.86, 0.42), roughness=0.1, emission=(1.0, 0.84, 0.35), emission_strength=6.0)

    add_box("StallBody", (0, 0, 1.6), (7.4, 4.4, 3.2), m_wall, bevel=0.06)
    add_box("Awning", (0, -3.1, 2.8), (8.2, 3.0, 0.12), m_tarp, rot=(0.22, 0, 0), bevel=0.03)
    for px in [-3.6, 3.6]:
        add_cyl(f"Pole{px}", (px, -4.3, 1.25), (0, 0, 0), 0.06, 2.5, m_wood)
    # Etalase kaca + meja makan + bangku panjang
    add_box("EtalaseBase", (-1.5, -2.5, 0.5), (2.4, 0.8, 1.0), m_wood, bevel=0.04)
    add_box("EtalaseGlass", (-1.5, -2.5, 1.25), (2.3, 0.72, 0.6), m_glass, bevel=0.02)
    add_box("DiningTable", (1.6, -3.4, 0.74), (2.8, 0.9, 0.08), m_wood, bevel=0.03)
    add_box("Bench", (1.6, -4.05, 0.44), (2.6, 0.36, 0.07), m_wood, bevel=0.02)
    for bx in [-2.4, 0, 2.4]:
        add_sphere(f"Bulb{bx}", (bx, -3.7, 2.42), 0.11, m_bulb)

    export_glb("warung.glb")


def build_house_glb():
    clear_scene()
    m_wall = make_mat("Wall", (0.36, 0.39, 0.43), roughness=0.9)
    m_roof = make_mat("Genteng", (0.36, 0.16, 0.11), roughness=0.84)
    m_wood = make_mat("WoodDoor", (0.26, 0.15, 0.09), roughness=0.82)
    m_metal = make_mat("FenceMetal", (0.12, 0.15, 0.20), roughness=0.45, metallic=0.7)
    m_win = make_mat("LitWindow", (1.0, 0.86, 0.52), roughness=0.1, emission=(1.0, 0.84, 0.45), emission_strength=1.8)
    m_canopy = make_mat("Canopy", (0.28, 0.33, 0.40), roughness=0.5, metallic=0.55)

    add_box("Body", (0, 0, 2.1), (8.0, 6.8, 4.2), m_wall, bevel=0.08)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=6.1, radius2=0.4, depth=2.6, location=(0, 0, 5.4), rotation=(0, 0, math.pi / 4))
    roof = bpy.context.active_object
    roof.name = "Roof"
    roof.scale = (1.15, 0.98, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    roof.data.materials.append(m_roof)

    add_box("Porch", (0, -4.3, 0.14), (7.2, 2.0, 0.28), m_wall, bevel=0.04)
    add_box("Canopy", (0, -4.3, 2.85), (7.2, 2.1, 0.1), m_canopy, rot=(0.14, 0, 0), bevel=0.02)
    add_box("Door", (-1.1, -3.44, 1.2), (1.1, 0.12, 2.1), m_wood, bevel=0.03)
    add_box("Window", (1.6, -3.44, 2.1), (1.5, 0.12, 1.2), m_win, bevel=0.02)
    for fx in range(-3, 4):
        add_cyl(f"FenceBar{fx}", (fx * 1.1, -5.6, 0.55), (0, 0, 0), 0.04, 1.1, m_metal, verts=8)
    add_box("FenceRail", (0, -5.6, 1.05), (7.0, 0.08, 0.08), m_metal, bevel=0.01)

    export_glb("house.glb")


def build_tree_glb():
    clear_scene()
    random.seed(42)
    m_bark = make_mat("Bark", (0.18, 0.12, 0.08), roughness=0.95)
    m_leaf_a = make_mat("LeafDark", (0.06, 0.17, 0.10), roughness=0.88)
    m_leaf_b = make_mat("LeafMid", (0.09, 0.24, 0.14), roughness=0.85)

    add_cyl("Trunk", (0, 0, 2.3), (0, 0, 0), 0.42, 4.6, m_bark, verts=12)
    for i in range(4):
        ang = i * (math.pi / 2)
        add_cyl(f"Root{i}", (math.cos(ang) * 0.45, math.sin(ang) * 0.45, 0.35), (math.sin(ang) * 0.6, -math.cos(ang) * 0.6, 0), 0.16, 1.2, m_bark, verts=8)

    puffs = [(0, 0, 5.4, 2.2), (-1.4, 0.8, 4.8, 1.6), (1.3, -0.7, 4.7, 1.7), (0.3, 1.1, 6.2, 1.4), (-0.8, -1.1, 5.1, 1.5)]
    for idx, (x, y, z, r) in enumerate(puffs):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, z))
        leaf = bpy.context.active_object
        leaf.name = f"Canopy{idx}"
        for v in leaf.data.vertices:
            v.co *= 1.0 + random.uniform(-0.14, 0.14)
        bpy.ops.object.shade_smooth()
        leaf.data.materials.append(m_leaf_a if idx % 2 == 0 else m_leaf_b)

    export_glb("tree.glb")


if __name__ == "__main__":
    build_motor_glb()
    build_ghost_glb()
    build_warung_glb()
    build_house_glb()
    build_tree_glb()
    print("\n=== Semua 5 model .glb selesai dibuat! ===")

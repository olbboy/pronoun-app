#!/usr/bin/env python3
"""
Vần Vui 3D V3 — High-Poly Sculpted Blender 5.2.0 LTS Asset Pipeline
Builds 8 smooth, subdivided, bevelled, UV-mapped .glb assets using Nano Banana 3 PBR textures:
  1. vietnamese-junk-ship.glb        (Hero sailboat for MengTo Ultra-Realistic Ocean)
  2. vietnamese-pavilion-diorama.glb (Kasumidera-inspired Vietnamese Pavilion Island Diorama)
  3-8. toys/toy-{chuong,trong,den,chong,dieu,thuyen}.glb (6 Museum Folk Toys)

Also renders studio raytraced preview PNGs to scratch/blender-previews/ for visual QA!
Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/build_vanvui_assets.py
"""

import math
import os
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

ROOT = Path(__file__).resolve().parent.parent.parent
MODELS_DIR = ROOT / "apps/web/public/3d/models"
TOYS_DIR = MODELS_DIR / "toys"
TEX_DIR = Path("/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/blender-textures")
PREVIEW_DIR = Path("/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/blender-previews")
TOY_THUMB_DIR = ROOT / "apps/web/public/3d/toy-thumbs"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
TOYS_DIR.mkdir(parents=True, exist_ok=True)
PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
TOY_THUMB_DIR.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# Scene & Material Utilities (Blender 5.2 Safe)
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Remove any orphan data
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for item in list(coll):
            if item.users == 0:
                coll.remove(item)


def set_bsdf_input(bsdf, name, value):
    sock = bsdf.inputs.get(name)
    if sock is not None:
        sock.default_value = value


def make_pbr_mat(
    name: str,
    tex_key: str | None = None,
    base_color=(0.7, 0.5, 0.3, 1.0),
    metallic: float = 0.0,
    roughness: float = 0.45,
    uv_scale=(1.0, 1.0),
    normal_strength: float = 0.75,
    emission=None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (180, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    set_bsdf_input(bsdf, "Base Color", base_color)
    set_bsdf_input(bsdf, "Metallic", metallic)
    set_bsdf_input(bsdf, "Roughness", roughness)
    if coat_weight > 0:
        set_bsdf_input(bsdf, "Coat Weight", coat_weight)
        set_bsdf_input(bsdf, "Coat Roughness", 0.08)

    if emission is not None and emission_strength > 0:
        set_bsdf_input(bsdf, "Emission Color", emission)
        set_bsdf_input(bsdf, "Emission Strength", emission_strength)

    if tex_key is not None:
        albedo_path = TEX_DIR / f"{tex_key}-albedo.jpg"
        normal_path = TEX_DIR / f"{tex_key}-normal.png"
        rough_path = TEX_DIR / f"{tex_key}-roughness.png"

        tc = nodes.new("ShaderNodeTexCoord")
        tc.location = (-750, 0)
        mapping = nodes.new("ShaderNodeMapping")
        mapping.location = (-550, 0)
        mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
        links.new(tc.outputs["UV"], mapping.inputs["Vector"])

        if albedo_path.exists():
            img = bpy.data.images.load(str(albedo_path), check_existing=True)
            img.colorspace_settings.name = "sRGB"
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = img
            tex.location = (-280, 220)
            links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
            links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

        if rough_path.exists():
            img_r = bpy.data.images.load(str(rough_path), check_existing=True)
            img_r.colorspace_settings.name = "Non-Color"
            tex_r = nodes.new("ShaderNodeTexImage")
            tex_r.image = img_r
            tex_r.location = (-280, -20)
            links.new(mapping.outputs["Vector"], tex_r.inputs["Vector"])
            links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

        if normal_path.exists():
            img_n = bpy.data.images.load(str(normal_path), check_existing=True)
            img_n.colorspace_settings.name = "Non-Color"
            tex_n = nodes.new("ShaderNodeTexImage")
            tex_n.image = img_n
            tex_n.location = (-280, -280)
            nmap = nodes.new("ShaderNodeNormalMap")
            nmap.location = (-20, -260)
            nmap.inputs["Strength"].default_value = normal_strength
            links.new(mapping.outputs["Vector"], tex_n.inputs["Vector"])
            links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
            links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_material_library():
    return {
        "teak": make_pbr_mat("Mat_Teak", "wood-teak", roughness=0.45, uv_scale=(1.5, 1.5), normal_strength=0.65, coat_weight=0.18),
        "dark_wood": make_pbr_mat("Mat_DarkWood", base_color=(0.16, 0.085, 0.045, 1.0), roughness=0.42, coat_weight=0.22),
        "bamboo": make_pbr_mat("Mat_Bamboo", "wood-teak", roughness=0.38, uv_scale=(2.2, 2.2), normal_strength=0.35, coat_weight=0.25),
        "lacquer_red": make_pbr_mat("Mat_LacquerRed", "lacquer-red", roughness=0.20, uv_scale=(1.2, 1.2), normal_strength=0.25, coat_weight=0.72),
        "brass": make_pbr_mat("Mat_Brass", "brass-hammered", metallic=0.92, roughness=0.26, uv_scale=(1.5, 1.5), normal_strength=0.55),
        "gold_trim": make_pbr_mat("Mat_GoldTrim", base_color=(0.88, 0.67, 0.24, 1.0), metallic=0.95, roughness=0.22),
        "roof_tiles": make_pbr_mat("Mat_RoofTiles", "roof-tiles", roughness=0.66, uv_scale=(2.4, 1.8), normal_strength=0.9),
        "stone_moss": make_pbr_mat("Mat_StoneMoss", "stone-moss", roughness=0.80, uv_scale=(2.2, 2.2), normal_strength=0.85),
        "sail_canvas": make_pbr_mat("Mat_SailCanvas", "sail-canvas", roughness=0.78, uv_scale=(1.4, 1.4), normal_strength=0.45),
        "parchment": make_pbr_mat("Mat_Parchment", "sail-canvas", roughness=0.65, uv_scale=(1.0, 1.0), normal_strength=0.25),
        "lantern_glow": make_pbr_mat(
            "Mat_LanternGlow",
            base_color=(1.0, 0.84, 0.42, 1.0),
            roughness=0.28,
            emission=(1.0, 0.68, 0.22, 1.0),
            emission_strength=3.6,
        ),
        "blossom_pink": make_pbr_mat("Mat_BlossomPink", base_color=(0.96, 0.63, 0.72, 1.0), roughness=0.68),
        "blossom_light": make_pbr_mat("Mat_BlossomLight", base_color=(0.99, 0.82, 0.86, 1.0), roughness=0.62),
        "grass_moss": make_pbr_mat("Mat_GrassMoss", base_color=(0.24, 0.39, 0.18, 1.0), roughness=0.88),
        "teal_lacquer": make_pbr_mat("Mat_TealLacquer", base_color=(0.11, 0.49, 0.54, 1.0), roughness=0.24, coat_weight=0.65),
        "jade_lacquer": make_pbr_mat("Mat_JadeLacquer", base_color=(0.20, 0.58, 0.40, 1.0), roughness=0.26, coat_weight=0.60),
        "amber_lacquer": make_pbr_mat("Mat_AmberLacquer", base_color=(0.90, 0.58, 0.14, 1.0), roughness=0.24, coat_weight=0.65),
        "silk_red": make_pbr_mat("Mat_SilkRed", base_color=(0.76, 0.16, 0.12, 1.0), roughness=0.52),
        "silk_teal": make_pbr_mat("Mat_SilkTeal", base_color=(0.18, 0.60, 0.62, 1.0), roughness=0.50),
        "rope": make_pbr_mat("Mat_Rope", base_color=(0.56, 0.44, 0.28, 1.0), roughness=0.88),
        "water_pond": make_pbr_mat("Mat_WaterPond", base_color=(0.12, 0.42, 0.46, 1.0), roughness=0.08, metallic=0.12, coat_weight=0.9),
    }


# ---------------------------------------------------------------------------
# Procedural High-Poly Geometry Builders (bmesh + Subsurf + Bevel + Box UVs)
# ---------------------------------------------------------------------------

def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def set_smooth(obj):
    mesh = obj.data
    if hasattr(mesh, "polygons"):
        for p in mesh.polygons:
            p.use_smooth = True


def box_project_uv(obj, scale=1.0):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(mesh)
    bm.free()


def add_modifiers(obj, bevel_width=0.0, bevel_segs=3, subsurf=0, solidify=0.0):
    if solidify > 0:
        m = obj.modifiers.new("Solidify", "SOLIDIFY")
        m.thickness = solidify
        m.offset = 0.0
    if bevel_width > 0:
        m = obj.modifiers.new("Bevel", "BEVEL")
        m.width = bevel_width
        m.segments = bevel_segs
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(32)
    if subsurf > 0:
        m = obj.modifiers.new("Subsurf", "SUBSURF")
        m.levels = subsurf
        m.render_levels = subsurf
    set_smooth(obj)


def make_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.015, subsurf=0, uv_scale=1.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    box_project_uv(obj, uv_scale)
    if mat:
        assign_mat(obj, mat)
    add_modifiers(obj, bevel_width=bevel, bevel_segs=3, subsurf=subsurf)
    return obj


def make_cylinder(name, r1, r2, height, segs=32, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.008, uv_scale=1.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=height,
    )
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    box_project_uv(obj, uv_scale)
    if mat:
        assign_mat(obj, mat)
    add_modifiers(obj, bevel_width=bevel, bevel_segs=2)
    return obj


def make_sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), segs=28, rings=18, mat=None, uv_scale=1.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    box_project_uv(obj, uv_scale)
    if mat:
        assign_mat(obj, mat)
    set_smooth(obj)
    return obj


def make_torus(name, major_r, minor_r, maj_seg=42, min_seg=16, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    ring_verts = []
    for i in range(maj_seg):
        theta = (i / maj_seg) * math.tau
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(min_seg):
            phi = (j / min_seg) * math.tau
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            ring.append(bm.verts.new((r * ct, r * st, minor_r * sp)))
        ring_verts.append(ring)
    for i in range(maj_seg):
        ni = (i + 1) % maj_seg
        for j in range(min_seg):
            nj = (j + 1) % min_seg
            bm.faces.new((ring_verts[i][j], ring_verts[ni][j], ring_verts[ni][nj], ring_verts[i][nj]))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    box_project_uv(obj, 1.5)
    if mat:
        assign_mat(obj, mat)
    set_smooth(obj)
    return obj


def make_lathe(name, profile_rz, segs=48, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, subsurf=1, uv_scale=1.0):
    """Build a revolved surface of revolution with clean cylindrical UVs."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(segs):
            ang = (i / segs) * math.tau
            ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
        rings.append(ring)

    uv_layer = bm.loops.layers.uv.verify()
    n_rings = len(rings)
    for k in range(n_rings - 1):
        v0 = k / max(1, n_rings - 1)
        v1 = (k + 1) / max(1, n_rings - 1)
        for i in range(segs):
            ni = (i + 1) % segs
            u0 = i / segs
            u1 = (i + 1) / segs
            f = bm.faces.new((rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i]))
            f.loops[0][uv_layer].uv = (u0 * uv_scale, v0 * uv_scale)
            f.loops[1][uv_layer].uv = (u1 * uv_scale, v0 * uv_scale)
            f.loops[2][uv_layer].uv = (u1 * uv_scale, v1 * uv_scale)
            f.loops[3][uv_layer].uv = (u0 * uv_scale, v1 * uv_scale)

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        assign_mat(obj, mat)
    add_modifiers(obj, subsurf=subsurf)
    return obj


def make_curve_tube(name, pts, radii, mat=None, resolution=12, bevel_res=8, loc=(0, 0, 0)):
    """Organic tapered smooth swept tube using Blender NURBS/Poly curve."""
    cu = bpy.data.curves.new(name=name, type="CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = resolution
    cu.bevel_depth = 1.0
    cu.bevel_resolution = bevel_res
    cu.use_fill_caps = True

    spline = cu.splines.new("NURBS")
    spline.points.add(len(pts) - 1)
    for i, (pt, rad) in enumerate(zip(pts, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = rad
    spline.use_endpoint_u = True
    spline.order_u = min(4, len(pts))

    obj = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if mat:
        assign_mat(obj, mat)
    return obj


def make_curved_surface(name, nx, ny, fn_xyz, mat=None, solidify=0.04, subsurf=1, uv_scale=(1.0, 1.0), loc=(0, 0, 0)):
    """Smooth parametric subdivided surface (billowing sails, upturned Vietnamese roofs, kite wings)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    grid = []
    for iy in range(ny + 1):
        v = iy / ny
        row = []
        for ix in range(nx + 1):
            u = ix / nx
            row.append(bm.verts.new(fn_xyz(u, v)))
        grid.append(row)

    uv_layer = bm.loops.layers.uv.verify()
    for iy in range(ny):
        v0, v1 = iy / ny, (iy + 1) / ny
        for ix in range(nx):
            u0, u1 = ix / nx, (ix + 1) / nx
            f = bm.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))
            f.loops[0][uv_layer].uv = (u0 * uv_scale[0], v0 * uv_scale[1])
            f.loops[1][uv_layer].uv = (u1 * uv_scale[0], v0 * uv_scale[1])
            f.loops[2][uv_layer].uv = (u1 * uv_scale[0], v1 * uv_scale[1])
            f.loops[3][uv_layer].uv = (u0 * uv_scale[0], v1 * uv_scale[1])

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if mat:
        assign_mat(obj, mat)
    add_modifiers(obj, solidify=solidify, subsurf=subsurf)
    return obj


def make_extruded_star(name, outer_r, inner_r, depth, points=5, mat=None, loc=(0, 0, 0), bevel=0.035):
    """High-poly bevelled 3D Vietnamese star lantern core."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    half_d = depth * 0.5
    front_c = bm.verts.new((0, half_d * 1.65, 0))
    back_c = bm.verts.new((0, -half_d * 1.65, 0))
    ring_f = []
    ring_b = []
    for i in range(points * 2):
        r = outer_r if i % 2 == 0 else inner_r
        ang = (i * math.pi) / points + math.pi / 2
        x = math.cos(ang) * r
        z = math.sin(ang) * r
        ring_f.append(bm.verts.new((x, half_d * 0.35, z)))
        ring_b.append(bm.verts.new((x, -half_d * 0.35, z)))
    n = len(ring_f)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((front_c, ring_f[i], ring_f[ni]))
        bm.faces.new((back_c, ring_b[ni], ring_b[i]))
        bm.faces.new((ring_f[i], ring_b[i], ring_b[ni], ring_f[ni]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    box_project_uv(obj, 1.2)
    if mat:
        assign_mat(obj, mat)
    add_modifiers(obj, bevel_width=bevel, bevel_segs=3, subsurf=1)
    return obj


# ---------------------------------------------------------------------------
# Studio Lighting, Raytraced Preview Renderer & GLB Exporter
# ---------------------------------------------------------------------------

def render_studio_preview(out_path: Path, cam_loc, cam_target, lens=45.0, res=(640, 480), bg_color=(0.06, 0.10, 0.14)):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(out_path)
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.exposure = 0.25

    world = bpy.data.worlds.new("PreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (*bg_color, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # 3-point warm studio lighting
    lights = []
    for lname, ltype, lloc, energy, col, size in [
        ("KeyLight", "AREA", (6.0, -7.0, 8.0), 900.0, (1.0, 0.92, 0.80), 4.0),
        ("FillLight", "AREA", (-7.0, -4.0, 5.0), 340.0, (0.72, 0.86, 1.0), 5.0),
        ("RimLight", "AREA", (-2.0, 8.0, 6.0), 520.0, (1.0, 0.80, 0.56), 3.5),
    ]:
        ldata = bpy.data.lights.new(lname, ltype)
        ldata.energy = energy
        ldata.color = col
        ldata.size = size
        lobj = bpy.data.objects.new(lname, ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = lloc
        direction = Vector(cam_target) - Vector(lloc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        lights.append(lobj)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = lens
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = cam_loc
    direction = Vector(cam_target) - Vector(cam_loc)
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    bpy.ops.render.render(write_still=True)

    # Remove preview lights & camera BEFORE exporting clean GLB!
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    for lo in lights:
        bpy.data.objects.remove(lo, do_unlink=True)


def export_clean_glb(filepath: Path):
    # Convert curve objects to meshes with UVs so GLB exports crisp smooth geometry
    for obj in list(bpy.context.collection.objects):
        if obj.type == "CURVE":
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            bpy.ops.object.convert(target="MESH")
            box_project_uv(obj, 1.2)
            set_smooth(obj)
            obj.select_set(False)

    bpy.ops.export_scene.gltf(
        filepath=str(filepath),
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
        export_image_format="JPEG",
        export_image_quality=85,
    )
    size_kb = filepath.stat().st_size / 1024.0
    print(f"  [GLB] {filepath.relative_to(ROOT)} ({size_kb:.1f} KB)")


# ---------------------------------------------------------------------------
# MODEL 1: Vietnamese Wooden Junk Sailboat ("Thuyền Buồm Vần Vui")
# Built along +Y forward (Blender Z up -> exported as Three.js Y up, -Z forward)
# ---------------------------------------------------------------------------

def build_vietnamese_junk_ship():
    clear_scene()
    M = make_material_library()

    # 1. Lofted curved Vietnamese junk hull (12 hull stations from stern y=-3.2 to bow y=+3.5)
    mesh = bpy.data.meshes.new("JunkHull")
    bm = bmesh.new()
    stations = [
        # (y, half_beam, keel_z, deck_z, belly_bulge)
        (-3.2, 0.52, 0.25, 1.15, 0.14),
        (-2.6, 0.88, -0.22, 0.92, 0.22),
        (-1.8, 1.16, -0.42, 0.76, 0.26),
        (-0.8, 1.28, -0.48, 0.68, 0.28),
        (0.2,  1.26, -0.46, 0.68, 0.28),
        (1.2,  1.10, -0.38, 0.76, 0.24),
        (2.2,  0.76, -0.20, 0.94, 0.16),
        (3.0,  0.34, 0.08,  1.18, 0.08),
        (3.55, 0.06, 0.42,  1.34, 0.02),
    ]
    profile_pts = 11  # port gunwale -> keel -> starboard gunwale
    rings = []
    for y, hb, kz, dz, bulge in stations:
        ring = []
        for k in range(profile_pts):
            t = k / (profile_pts - 1)  # 0..1 from port to starboard
            s = (t - 0.5) * 2.0        # -1..+1
            x = s * hb * (1.0 + bulge * (1.0 - s * s))
            z = kz + (dz - kz) * (abs(s) ** 1.65)
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        for k in range(profile_pts - 1):
            bm.faces.new((rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]))
    # Stern transom & deck closure
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    hull = bpy.data.objects.new("JunkHull", mesh)
    bpy.context.collection.objects.link(hull)
    box_project_uv(hull, 0.55)
    assign_mat(hull, M["teak"])
    add_modifiers(hull, solidify=0.11, subsurf=2)

    # Curved deck floor & red lacquer gunwale rails
    make_curved_surface(
        "JunkDeck", 10, 14,
        lambda u, v: (
            (u - 0.5) * 2.0 * (1.20 * math.sin(math.pi * (0.12 + 0.76 * v))),
            -2.95 + v * 6.05,
            0.52 + 0.34 * ((v - 0.46) * 2.0) ** 2,
        ),
        mat=M["teak"], solidify=0.08, subsurf=1, uv_scale=(2.0, 3.0),
    )
    for side in (-1, 1):
        pts = [
            (side * 0.56, -3.15, 1.18),
            (side * 1.24, -1.2, 0.76),
            (side * 1.24, 0.4, 0.74),
            (side * 0.84, 2.2, 0.98),
            (side * 0.14, 3.55, 1.38),
        ]
        make_curve_tube(f"Gunwale_{side}", pts, [0.065] * len(pts), mat=M["lacquer_red"])

    # Carved golden bowsprit & keel rudder
    make_curve_tube("Bowsprit", [(0, 3.2, 1.15), (0, 3.9, 1.48), (0, 4.45, 1.82)], [0.08, 0.06, 0.035], mat=M["gold_trim"])
    make_box("Rudder", (0.09, 0.65, 1.25), loc=(0, -3.35, 0.15), mat=M["dark_wood"], bevel=0.02)

    # Arched carved wooden cabin at aft deck with warm glowing lantern windows
    make_box("CabinBase", (1.58, 1.95, 0.86), loc=(0, -1.35, 1.04), mat=M["lacquer_red"], bevel=0.03)
    make_curved_surface(
        "CabinRoof", 14, 10,
        lambda u, v: (
            (u - 0.5) * 1.92,
            -2.45 + v * 2.20,
            1.44 + 0.34 * math.sin(math.pi * u) + 0.06 * ((v - 0.5) * 2.0) ** 2,
        ),
        mat=M["roof_tiles"], solidify=0.06, subsurf=1, uv_scale=(1.5, 1.5),
    )
    # Warm glowing cabin windows & front entry arch
    for side in (-1, 1):
        for wy in (-1.92, -1.35, -0.78):
            make_box(f"CabWin_{side}_{wy}", (0.06, 0.36, 0.42), loc=(side * 0.80, wy, 1.14), mat=M["lantern_glow"], bevel=0.01)
    make_box("CabDoorGlow", (0.58, 0.08, 0.62), loc=(0, -0.36, 1.06), mat=M["lantern_glow"], bevel=0.015)

    # Twin tapered wooden masts + 2 billowing curved bamboo-battened junk sails!
    masts = [
        ("MainMast", 0.38, 4.65, 0.11, 0.055, 2.35, 3.15, 1.12),
        ("ForeMast", 2.05, 3.45, 0.085, 0.045, 1.65, 2.25, 1.05),
    ]
    for mname, my, mh, r1, r2, sail_w, sail_h, z0 in masts:
        make_cylinder(mname, r1, r2, mh, segs=20, loc=(0, my, 0.55 + mh * 0.5), mat=M["dark_wood"], bevel=0.01)
        # Golden mast finial
        make_sphere(f"{mname}_Finial", r2 * 1.8, loc=(0, my, 0.58 + mh), mat=M["gold_trim"])
        # Billowing curved junk sail (slightly angled 18 deg to catch sunset light!)
        yaw = math.radians(16)
        cy, sy = math.cos(yaw), math.sin(yaw)

        def sail_fn(u, v, _my=my, _sw=sail_w, _sh=sail_h, _z0=z0):
            # u: 0..1 across width, v: 0..1 from bottom to top
            taper = 1.0 - 0.22 * v
            local_x = (u - 0.48) * _sw * taper
            belly = 0.36 * math.sin(math.pi * u) * math.sin(math.pi * (0.15 + 0.78 * v))
            # Rotate gently around Z so sail faces wind dynamically
            rx = local_x * cy - belly * sy
            ry = local_x * sy + belly * cy
            rz = _z0 + v * _sh + 0.18 * u * v
            return (rx, _my + 0.12 + ry, rz)

        make_curved_surface(
            f"{mname}_Sail", 14, 14, sail_fn, mat=M["sail_canvas"], solidify=0.025, subsurf=1, uv_scale=(1.2, 1.6)
        )
        # 5 curved bamboo batten ribs hugging the sail!
        for b in range(5):
            bv = 0.05 + b * 0.225
            bpts = [sail_fn(k / 8.0, bv) for k in range(9)]
            make_curve_tube(f"{mname}_Batten_{b}", bpts, [0.026] * len(bpts), mat=M["bamboo"], resolution=8, bevel_res=5)

    # Glowing brass stern lanterns
    for side in (-1, 1):
        lx, ly, lz = side * 0.56, -2.92, 1.55
        make_cylinder(f"SternPost_{side}", 0.03, 0.025, 0.65, segs=12, loc=(lx, ly, lz - 0.28), mat=M["dark_wood"])
        make_lathe(
            f"SternLantern_{side}",
            [(0.01, -0.14), (0.10, -0.11), (0.13, 0.0), (0.10, 0.12), (0.01, 0.15)],
            segs=20, loc=(lx, ly, lz + 0.08), mat=M["lantern_glow"], subsurf=1,
        )
        make_torus(f"SternCap_{side}", 0.11, 0.02, maj_seg=24, min_seg=10, loc=(lx, ly, lz + 0.20), mat=M["brass"])

    # Rigging ropes from mastheads to hull rails
    for side in (-1, 1):
        make_curve_tube(
            f"Shroud_{side}",
            [(side * 1.18, 0.1, 0.8), (side * 0.62, 0.25, 2.8), (0, 0.38, 4.95)],
            [0.016, 0.014, 0.012], mat=M["rope"], resolution=8, bevel_res=4,
        )
    make_curve_tube(
        "Forestay",
        [(0, 4.35, 1.78), (0, 3.25, 2.95), (0, 2.05, 3.92)],
        [0.016, 0.015, 0.014], mat=M["rope"], resolution=8, bevel_res=4,
    )

    render_studio_preview(PREVIEW_DIR / "vietnamese-junk-ship.png", (7.8, 6.2, 4.4), (0, 0.1, 1.8), lens=42, bg_color=(0.14, 0.11, 0.14))
    export_clean_glb(MODELS_DIR / "vietnamese-junk-ship.glb")


# ---------------------------------------------------------------------------
# MODEL 2: Kasumidera-Inspired Vietnamese Pavilion Island Diorama ("Đình Làng 3D")
# Sculpted organic island + upturned dual-tier curved roof + arched bridge + gnarled blossom tree!
# ---------------------------------------------------------------------------

def build_vietnamese_pavilion_diorama():
    clear_scene()
    M = make_material_library()

    # 1. Sculpted organic mossy stone floating island base with carved recessed creek channel
    base_mesh = bpy.data.meshes.new("IslandBase")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=4.8)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        ang = math.atan2(y, x)
        ripple = 0.16 * math.sin(ang * 3.0) + 0.10 * math.cos(ang * 5.0 + 0.7)
        if z > 0.0:
            creek_y = -2.05 + 0.38 * math.sin(x * 0.65)
            dist_creek = abs(y - creek_y)
            creek_dip = 0.34 * math.exp(-(dist_creek * dist_creek) / 0.52) * math.exp(-(x * x) / 11.5)
            v.co.z = 0.28 + 0.12 * math.exp(-((x + 0.4) ** 2 + (y - 0.5) ** 2) / 14.0) - creek_dip
            v.co.x *= 1.04 + ripple * 0.22
            v.co.y *= 0.92 + ripple * 0.20
        else:
            v.co.z *= 0.36 * (0.85 + 0.22 * math.sin(x * 1.1) * math.cos(y * 1.1))
            v.co.x *= 0.96 + ripple * 0.24
            v.co.y *= 0.88 + ripple * 0.22
    bm.to_mesh(base_mesh)
    bm.free()
    island = bpy.data.objects.new("IslandBase", base_mesh)
    bpy.context.collection.objects.link(island)
    box_project_uv(island, 0.35)
    assign_mat(island, M["grass_moss"])
    set_smooth(island)

    # Crystal koi creek recessed cleanly inside the mossy riverbanks
    make_curved_surface(
        "CreekWater", 18, 8,
        lambda u, v: (
            -3.05 + u * 6.45,
            -2.05 + 0.38 * math.sin((-3.05 + u * 6.45) * 0.65) + (v - 0.5) * 1.18 * math.sin(math.pi * (0.08 + 0.84 * u)),
            0.16,
        ),
        mat=M["water_pond"], solidify=0.04, subsurf=1,
    )

    # 2. Raised carved stone pavilion foundation & 4 stone entrance steps
    px, py = -0.35, 0.75
    make_box("PavilionPlinth", (4.5, 3.2, 0.42), loc=(px, py, 0.42), mat=M["stone_moss"], bevel=0.04, uv_scale=0.6)
    make_box("PavilionDeck", (4.3, 3.0, 0.10), loc=(px, py, 0.66), mat=M["teak"], bevel=0.02, uv_scale=0.8)
    for s in range(4):
        make_box(f"Step_{s}", (1.55, 0.32, 0.10), loc=(px, py - 1.65 - s * 0.26, 0.58 - s * 0.10), mat=M["stone_moss"], bevel=0.02)

    # 10 turned vermilion lacquer pillars with carved stone lotus bases & golden capitals
    col_xs = [-1.85, -0.92, 0.0, 0.92, 1.85]
    for cy_off in (-1.18, 1.18):
        for i, cx_off in enumerate(col_xs):
            cx, cy = px + cx_off, py + cy_off
            make_lathe(
                f"ColBase_{cy_off}_{i}",
                [(0.01, 0.0), (0.19, 0.0), (0.17, 0.09), (0.13, 0.16), (0.12, 0.22)],
                segs=20, loc=(cx, cy, 0.68), mat=M["stone_moss"], subsurf=1,
            )
            make_cylinder(f"Col_{cy_off}_{i}", 0.105, 0.095, 1.75, segs=24, loc=(cx, cy, 1.68), mat=M["lacquer_red"], bevel=0.01)
            make_box(f"ColCap_{cy_off}_{i}", (0.28, 0.28, 0.12), loc=(cx, cy, 2.58), mat=M["gold_trim"], bevel=0.02)

    # Inner carved timber walls & warm glowing silk lattice windows with mullions
    make_box("InnerCore", (3.25, 1.92, 1.78), loc=(px, py, 1.60), mat=M["dark_wood"], bevel=0.03)
    for wx in (-1.05, 0.0, 1.05):
        for wy_side in (-0.96, 0.96):
            make_box(f"GlowFB_{wx}_{wy_side}", (0.72, 0.06, 1.12), loc=(px + wx, py + wy_side, 1.62), mat=M["lantern_glow"], bevel=0.01)
            mul_y = py + wy_side + (-0.045 if wy_side < 0 else 0.045)
            make_box(f"MulV_{wx}_{wy_side}", (0.04, 0.04, 1.14), loc=(px + wx, mul_y, 1.62), mat=M["dark_wood"], bevel=0.005)
            for mz in (1.36, 1.62, 1.88):
                make_box(f"MulH_{wx}_{wy_side}_{mz}", (0.74, 0.04, 0.04), loc=(px + wx, mul_y, mz), mat=M["dark_wood"], bevel=0.005)
    for sx in (-1.64, 1.64):
        make_box(f"GlowSide_{sx}", (0.06, 1.10, 1.05), loc=(px + sx, py, 1.62), mat=M["lantern_glow"], bevel=0.01)
        mul_x = px + sx + (-0.045 if sx < 0 else 0.045)
        for my_m in (-0.28, 0.28):
            make_box(f"SMulV_{sx}_{my_m}", (0.04, 0.04, 1.06), loc=(mul_x, py + my_m, 1.62), mat=M["dark_wood"], bevel=0.005)
        for mz in (1.38, 1.62, 1.86):
            make_box(f"SMulH_{sx}_{mz}", (0.04, 1.12, 0.04), loc=(mul_x, py, mz), mat=M["dark_wood"], bevel=0.005)

    # Carved veranda railings
    for rx in (-1.38, 1.38):
        make_box(f"Rail_{rx}", (0.85, 0.08, 0.42), loc=(px + rx, py - 1.18, 0.94), mat=M["teak"], bevel=0.015)

    # 3. Traditional Vietnamese Dual-Tier Upturned Curved Roof ("Mái Đao Cong")!
    def build_vietnamese_roof_tier(tag, width, depth, base_z, ridge_h, corner_lift):
        def roof_fn(u, v):
            # u: -1..1 along length X, v: -1..1 across depth Y
            sx = (u - 0.5) * 2.0
            sy = (v - 0.5) * 2.0
            x = px + sx * (width * 0.5)
            y = py + sy * (depth * 0.5)
            # Graceful catenary roof slope from ridge (sy=0) down to eaves (|sy|=1)
            slope = (1.0 - abs(sy)) ** 1.38
            # Authentic Vietnamese upturned corner eaves ("đao cong")!
            upsweep = corner_lift * (sx ** 4) * (0.35 + 0.65 * (sy ** 2))
            z = base_z + ridge_h * slope + upsweep
            return (x, y, z)

        make_curved_surface(
            f"Roof_{tag}", 22, 18, roof_fn,
            mat=M["roof_tiles"], solidify=0.11, subsurf=1, uv_scale=(3.2, 2.2),
        )
        # Curved ridge beam + upturned dragon/lotus corner finials
        r_pts = [roof_fn(k / 12.0, 0.5) for k in range(13)]
        r_pts = [(p[0], p[1], p[2] + 0.09) for p in r_pts]
        make_curve_tube(f"Ridge_{tag}", r_pts, [0.085] * len(r_pts), mat=M["gold_trim"], resolution=10, bevel_res=6)
        for sx_end in (0.0, 1.0):
            ep = roof_fn(sx_end, 0.5)
            dir_x = -1.0 if sx_end == 0.0 else 1.0
            make_curve_tube(
                f"Finial_{tag}_{sx_end}",
                [(ep[0], ep[1], ep[2] + 0.06), (ep[0] + dir_x * 0.16, ep[1], ep[2] + 0.34), (ep[0] + dir_x * 0.06, ep[1], ep[2] + 0.52)],
                [0.08, 0.055, 0.03], mat=M["gold_trim"],
            )

    build_vietnamese_roof_tier("Lower", 5.55, 4.15, 2.52, 0.92, 0.42)
    # Upper clerestory lantern neck + upper curved roof tier
    make_box("UpperNeck", (2.65, 1.55, 0.55), loc=(px, py, 3.35), mat=M["lacquer_red"], bevel=0.02)
    make_box("UpperGlow", (2.20, 1.62, 0.32), loc=(px, py, 3.38), mat=M["lantern_glow"], bevel=0.01)
    build_vietnamese_roof_tier("Upper", 3.85, 2.75, 3.55, 0.88, 0.46)

    # 4 Hanging glowing silk lanterns under the front eaves
    for lx in (-1.42, -0.52, 0.52, 1.42):
        make_cylinder(f"LCord_{lx}", 0.012, 0.012, 0.32, segs=8, loc=(px + lx, py - 1.58, 2.48), mat=M["dark_wood"])
        make_lathe(
            f"Lantern_{lx}",
            [(0.01, -0.17), (0.11, -0.14), (0.145, 0.0), (0.11, 0.14), (0.01, 0.17)],
            segs=24, loc=(px + lx, py - 1.58, 2.22), mat=M["lantern_glow"], subsurf=1,
        )
        make_torus(f"LCap_{lx}", 0.10, 0.02, maj_seg=20, min_seg=8, loc=(px + lx, py - 1.58, 2.38), mat=M["lacquer_red"])

    # 4. Gracefully arched vermilion wooden bridge ("Cầu Đỏ") spanning the front creek!
    bx0, bx1, by_c = 0.45, 3.35, -1.95
    make_curved_surface(
        "BridgeDeck", 16, 6,
        lambda u, v: (
            bx0 + u * (bx1 - bx0),
            by_c + (v - 0.5) * 1.18,
            0.28 + 0.58 * math.sin(math.pi * u),
        ),
        mat=M["teak"], solidify=0.09, subsurf=1, uv_scale=(2.4, 1.0),
    )
    for side in (-1, 1):
        ry = by_c + side * 0.56
        arch_pts = [(bx0 + (k / 10.0) * (bx1 - bx0), ry, 0.88 + 0.58 * math.sin(math.pi * k / 10.0)) for k in range(11)]
        make_curve_tube(f"BridgeRail_{side}", arch_pts, [0.048] * len(arch_pts), mat=M["lacquer_red"], resolution=10, bevel_res=6)
        mid_pts = [(p[0], p[1], p[2] - 0.28) for p in arch_pts]
        make_curve_tube(f"BridgeMid_{side}", mid_pts, [0.028] * len(mid_pts), mat=M["teak"], resolution=8, bevel_res=5)
        for p_idx in (0, 2, 5, 8, 10):
            u = p_idx / 10.0
            px_p = bx0 + u * (bx1 - bx0)
            pz_p = 0.28 + 0.58 * math.sin(math.pi * u)
            make_cylinder(f"BPost_{side}_{p_idx}", 0.048, 0.044, 0.68, segs=14, loc=(px_p, ry, pz_p + 0.34), mat=M["lacquer_red"])
            make_sphere(f"BFin_{side}_{p_idx}", 0.072, loc=(px_p, ry, pz_p + 0.72), mat=M["gold_trim"])

    # 5. Gnarled Organic Peach Blossom Tree (Swept Bézier trunk + sculpted organic blossom clouds — ZERO pyramids!)
    tx, ty, tz = -3.05, -0.55, 0.26
    make_curve_tube(
        "BlossomTrunk",
        [(tx, ty, tz - 0.1), (tx + 0.12, ty + 0.08, tz + 0.9), (tx + 0.45, ty - 0.15, tz + 1.95), (tx + 0.95, ty - 0.25, tz + 2.85)],
        [0.34, 0.24, 0.16, 0.08], mat=M["dark_wood"], resolution=12, bevel_res=8,
    )
    branches = [
        [(tx + 0.32, ty - 0.06, tz + 1.55), (tx - 0.35, ty + 0.35, tz + 2.25), (tx - 0.95, ty + 0.55, tz + 2.65)],
        [(tx + 0.52, ty - 0.16, tz + 2.05), (tx + 1.25, ty - 0.55, tz + 2.45), (tx + 1.85, ty - 0.65, tz + 2.75)],
        [(tx + 0.42, ty - 0.12, tz + 1.85), (tx + 0.15, ty - 0.85, tz + 2.35), (tx - 0.15, ty - 1.35, tz + 2.55)],
    ]
    for bi, bpts in enumerate(branches):
        make_curve_tube(f"BlossomBranch_{bi}", bpts, [0.13, 0.085, 0.04], mat=M["dark_wood"], resolution=10, bevel_res=6)

    # Organic layered cherry-blossom puff clusters (14 varied puffs, soft natural silhouette)
    clouds = [
        ((tx + 0.95, ty - 0.25, tz + 3.12), (0.78, 0.66, 0.44), M["blossom_pink"]),
        ((tx + 1.48, ty - 0.48, tz + 2.95), (0.62, 0.56, 0.38), M["blossom_light"]),
        ((tx + 1.92, ty - 0.72, tz + 2.78), (0.52, 0.48, 0.34), M["blossom_pink"]),
        ((tx + 0.55, ty + 0.15, tz + 3.38), (0.66, 0.58, 0.40), M["blossom_light"]),
        ((tx - 0.35, ty + 0.40, tz + 2.96), (0.64, 0.58, 0.40), M["blossom_pink"]),
        ((tx - 0.98, ty + 0.58, tz + 2.76), (0.68, 0.58, 0.42), M["blossom_light"]),
        ((tx - 0.58, ty - 0.10, tz + 3.15), (0.54, 0.52, 0.36), M["blossom_pink"]),
        ((tx - 0.08, ty - 0.96, tz + 2.68), (0.58, 0.54, 0.38), M["blossom_light"]),
        ((tx - 0.22, ty - 1.45, tz + 2.52), (0.48, 0.46, 0.32), M["blossom_pink"]),
        ((tx + 0.42, ty - 0.78, tz + 2.86), (0.56, 0.50, 0.36), M["blossom_pink"]),
        ((tx + 1.15, ty + 0.12, tz + 2.95), (0.52, 0.48, 0.34), M["blossom_light"]),
        ((tx - 1.25, ty + 0.18, tz + 2.55), (0.46, 0.44, 0.32), M["blossom_pink"]),
    ]
    for ci, (cloc, cscl, cmat) in enumerate(clouds):
        cmesh = bpy.data.meshes.new(f"BlossomCloud_{ci}")
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        for v in bm.verts:
            p = v.co
            bump = 1.0 + 0.16 * math.sin(p.x * 4.2 + ci) * math.cos(p.y * 4.5) + 0.10 * math.sin(p.z * 5.0 + ci * 2)
            v.co = Vector((p.x * cscl[0] * bump, p.y * cscl[1] * bump, p.z * cscl[2] * bump))
        bm.to_mesh(cmesh)
        bm.free()
        cobj = bpy.data.objects.new(f"BlossomCloud_{ci}", cmesh)
        bpy.context.collection.objects.link(cobj)
        cobj.location = cloc
        assign_mat(cobj, cmat)
        set_smooth(cobj)

    # Mossy garden boulders along the creek bank
    for ri, (rx, ry, rz, rs) in enumerate([
        (-2.5, -1.65, 0.34, (0.58, 0.46, 0.32)),
        (-1.6, -2.35, 0.28, (0.44, 0.36, 0.26)),
        (3.55, -1.05, 0.34, (0.52, 0.42, 0.30)),
        (2.85, 1.65, 0.36, (0.62, 0.50, 0.38)),
    ]):
        make_sphere(f"Boulder_{ri}", 1.0, loc=(rx, ry, rz), scale=rs, segs=18, rings=12, mat=M["stone_moss"], uv_scale=1.2)

    render_studio_preview(PREVIEW_DIR / "vietnamese-pavilion-diorama.png", (7.4, -7.8, 5.2), (0, -0.2, 1.6), lens=44, bg_color=(0.14, 0.17, 0.18))
    export_clean_glb(MODELS_DIR / "vietnamese-pavilion-diorama.glb")


# ---------------------------------------------------------------------------
# MODELS 3-8: Six High-Poly Sculpted Vietnamese Museum Folk Toys
# ---------------------------------------------------------------------------

def build_toy_chuong():
    clear_scene()
    M = make_material_library()

    # Carved teak gong frame stand (like the Nano Banana workshop bell!)
    for side in (-1, 1):
        make_box(f"StandFoot_{side}", (0.28, 0.62, 0.12), loc=(side * 0.88, 0, -0.92), mat=M["dark_wood"], bevel=0.025)
        make_cylinder(f"StandPost_{side}", 0.075, 0.068, 1.92, segs=20, loc=(side * 0.88, 0, 0.05), mat=M["teak"], bevel=0.015)
    # Upturned carved top beam
    make_curved_surface(
        "StandBeam", 14, 4,
        lambda u, v: (
            (u - 0.5) * 2.35,
            (v - 0.5) * 0.16,
            0.98 + 0.14 * ((u - 0.5) * 2.0) ** 4,
        ),
        mat=M["dark_wood"], solidify=0.14, subsurf=1,
    )
    make_box("StandLowerBar", (1.76, 0.12, 0.14), loc=(0, 0, -0.72), mat=M["teak"], bevel=0.02)

    # Sculpted antique hammered-brass temple bell
    bell_profile = [
        (0.02, -0.58),
        (0.56, -0.58),
        (0.59, -0.52),
        (0.52, -0.44),
        (0.45, -0.22),
        (0.41, 0.08),
        (0.37, 0.34),
        (0.28, 0.48),
        (0.14, 0.56),
        (0.02, 0.58),
    ]
    make_lathe("TempleBell", bell_profile, segs=56, loc=(0, 0, 0.16), mat=M["brass"], subsurf=2, uv_scale=2.0)
    # Decorative raised lotus sound rings
    for rz, rad in [(-0.32, 0.53), (-0.02, 0.44), (0.34, 0.395)]:
        make_torus(f"BellRing_{rz}", rad, 0.024, maj_seg=48, min_seg=12, loc=(0, 0, rz), mat=M["gold_trim"])
    # Crown hanging loop + hook
    make_torus("BellLoop", 0.14, 0.038, maj_seg=32, min_seg=12, loc=(0, 0, 0.82), rot=(math.pi / 2, 0, 0), mat=M["brass"])
    make_cylinder("BellHook", 0.025, 0.025, 0.16, segs=12, loc=(0, 0, 0.94), mat=M["gold_trim"])
    # Clapper sphere peeking inside
    make_cylinder("ClapperRod", 0.018, 0.018, 0.92, segs=10, loc=(0, 0, 0.0), mat=M["gold_trim"])
    make_sphere("ClapperBall", 0.12, loc=(0, 0, -0.44), mat=M["gold_trim"])

    render_studio_preview(PREVIEW_DIR / "toy-chuong.png", (0.5, -4.4, 0.72), (0, 0, 0.06), lens=44)
    render_studio_preview(TOY_THUMB_DIR / "chuong.png", (0.5, -4.4, 0.72), (0, 0, 0.06), lens=44, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-chuong.glb")


def build_toy_trong():
    clear_scene()
    M = make_material_library()

    # Curved lacquered red festival barrel drum
    drum_profile = [
        (0.02, -0.60),
        (0.58, -0.60),
        (0.62, -0.55),
        (0.72, -0.28),
        (0.76, 0.0),
        (0.72, 0.28),
        (0.62, 0.55),
        (0.58, 0.60),
        (0.02, 0.60),
    ]
    make_lathe("DrumShell", drum_profile, segs=56, loc=(0, 0, 0.04), mat=M["lacquer_red"], subsurf=2, uv_scale=1.6)
    # Stretched ivory parchment heads
    make_cylinder("HeadTop", 0.585, 0.585, 0.04, segs=48, loc=(0, 0, 0.64), mat=M["parchment"], bevel=0.012)
    make_cylinder("HeadBot", 0.585, 0.585, 0.04, segs=48, loc=(0, 0, -0.56), mat=M["parchment"], bevel=0.012)
    make_torus("HeadGoldRing", 0.28, 0.014, maj_seg=42, min_seg=10, loc=(0, 0, 0.665), mat=M["gold_trim"])

    # 32 rounded brass tack studs around upper & lower rims
    for sz in (-0.50, 0.58):
        for i in range(16):
            ang = (i / 16.0) * math.tau
            make_sphere(f"Stud_{sz}_{i}", 0.036, loc=(math.cos(ang) * 0.635, math.sin(ang) * 0.635, sz), segs=12, rings=8, mat=M["brass"])
    # Twin bronze carrying rings
    for side in (-1, 1):
        make_torus(f"CarryRing_{side}", 0.12, 0.024, maj_seg=28, min_seg=10, loc=(side * 0.78, 0, 0.04), rot=(0, math.pi / 2, 0), mat=M["brass"])
        make_sphere(f"CarryMount_{side}", 0.05, loc=(side * 0.75, 0, 0.12), mat=M["gold_trim"])

    # Twin turned teak drumsticks resting across top
    for side, ang_z in [(-1, 0.42), (1, -0.42)]:
        make_cylinder(f"Stick_{side}", 0.026, 0.018, 1.05, segs=16, loc=(side * 0.14, -0.10, 0.74), rot=(math.pi / 2, 0, ang_z), mat=M["teak"], bevel=0.006)
        tip_x = side * 0.14 - math.sin(ang_z) * 0.54
        tip_y = -0.10 + math.cos(ang_z) * 0.54
        make_sphere(f"StickTip_{side}", 0.052, loc=(tip_x, tip_y, 0.74), mat=M["gold_trim"])

    render_studio_preview(PREVIEW_DIR / "toy-trong.png", (0.5, -3.1, 1.45), (0, 0, 0.06), lens=46)
    render_studio_preview(TOY_THUMB_DIR / "trong.png", (0.5, -3.1, 1.45), (0, 0, 0.06), lens=46, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-trong.glb")


def build_toy_den():
    clear_scene()
    M = make_material_library()

    # High-poly bevelled glowing 5-point Mid-Autumn Star Lantern ("Đèn Ông Sao")
    make_extruded_star("StarCore", 0.92, 0.36, 0.34, points=5, mat=M["lantern_glow"], loc=(0, 0, 0.16), bevel=0.03)
    # Outer lacquered red & brass bamboo hoops
    make_torus("OuterHoop", 0.98, 0.036, maj_seg=60, min_seg=14, loc=(0, 0, 0.16), rot=(math.pi / 2, 0, 0), mat=M["lacquer_red"])
    make_torus("InnerGoldF", 0.92, 0.018, maj_seg=54, min_seg=10, loc=(0, 0.14, 0.16), rot=(math.pi / 2, 0, 0), mat=M["gold_trim"])
    make_torus("InnerGoldB", 0.92, 0.018, maj_seg=54, min_seg=10, loc=(0, -0.14, 0.16), rot=(math.pi / 2, 0, 0), mat=M["gold_trim"])

    # Bamboo cross-spokes framing star tips
    for i in range(5):
        ang = (i * math.tau) / 5.0
        make_cylinder(f"Spoke_{i}", 0.018, 0.018, 1.92, segs=10, loc=(0, 0, 0.16), rot=(0, ang, 0), mat=M["bamboo"])
    # Brass suspension crown & silk tassel below
    make_torus("TopLoop", 0.12, 0.025, maj_seg=28, min_seg=10, loc=(0, 0, 1.24), rot=(math.pi / 2, 0, 0), mat=M["brass"])
    make_sphere("TasselKnot", 0.075, loc=(0, 0, -0.88), mat=M["gold_trim"])
    make_lathe(
        "SilkTassel",
        [(0.01, -0.42), (0.12, -0.40), (0.095, -0.16), (0.05, 0.0), (0.01, 0.02)],
        segs=24, loc=(0, 0, -0.92), mat=M["silk_red"], subsurf=1,
    )

    render_studio_preview(PREVIEW_DIR / "toy-den.png", (0.65, -4.75, 0.48), (0, 0, -0.04), lens=44)
    render_studio_preview(TOY_THUMB_DIR / "den.png", (0.65, -4.75, 0.48), (0, 0, -0.04), lens=44, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-den.glb")


def build_toy_chong():
    clear_scene()
    M = make_material_library()

    # Turned teak base & wooden stick (behind rotor at y=+0.18 so rotor faces -Y viewer!)
    make_box("PinBase", (0.56, 0.56, 0.16), loc=(0, 0.18, -1.04), mat=M["teak"], bevel=0.03)
    make_cylinder("PinStick", 0.046, 0.038, 1.32, segs=20, loc=(0, 0.18, -0.34), mat=M["bamboo"], bevel=0.008)
    make_cylinder("PinAxle", 0.038, 0.038, 0.36, segs=16, loc=(0, 0.02, 0.28), rot=(math.pi / 2, 0, 0), mat=M["brass"])

    # 4 twisted curved aerodynamic lacquer pinwheel blades facing -Y camera
    blade_mats = [M["lacquer_red"], M["amber_lacquer"], M["teal_lacquer"], M["jade_lacquer"]]
    for i in range(4):
        ang = (i * math.tau) / 4.0
        ca, sa = math.cos(ang), math.sin(ang)

        def blade_fn(u, v, _ca=ca, _sa=sa):
            r = 0.06 + u * 0.86
            width = math.sin(math.pi * u) ** 0.75 * 0.52
            lx = r
            lz = (v - 0.18) * width
            ly = -0.18 * math.sin(math.pi * u) * (v - 0.2) - 0.08 * (u ** 1.4)
            rx = lx * _ca - lz * _sa
            rz = lx * _sa + lz * _ca
            return (rx, -0.06 + ly, 0.28 + rz)

        make_curved_surface(
            f"Blade_{i}", 12, 10, blade_fn, mat=blade_mats[i], solidify=0.028, subsurf=1,
        )

    # Brass jewel hub cap proudly on front
    make_sphere("HubCap", 0.135, loc=(0, -0.18, 0.28), scale=(1.0, 0.65, 1.0), mat=M["gold_trim"])

    render_studio_preview(PREVIEW_DIR / "toy-chong.png", (0.65, -4.4, 0.45), (0, 0, 0.05), lens=44)
    render_studio_preview(TOY_THUMB_DIR / "chong.png", (0.65, -4.4, 0.45), (0, 0, 0.05), lens=44, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-chong.glb")


def build_toy_dieu():
    clear_scene()
    M = make_material_library()

    # Cambered crescent Vietnamese flute kite silk wing ("Diều Sáo")
    def wing_fn(u, v):
        sx = (u - 0.5) * 2.0  # -1..+1
        span = 1.25
        chord = 0.56 * math.sqrt(max(0.01, 1.0 - sx * sx * 0.96))
        x = sx * span
        z = 0.22 + 0.34 * (sx * sx) + (v - 0.5) * chord
        y = -0.18 * (1.0 - sx * sx) - 0.08 * math.sin(math.pi * v)
        return (x, y, z)

    make_curved_surface("KiteWing", 20, 10, wing_fn, mat=M["sail_canvas"], solidify=0.022, subsurf=1, uv_scale=(1.5, 1.0))

    # Red lacquer border spar & spine
    top_edge = [wing_fn(k / 14.0, 1.0) for k in range(15)]
    bot_edge = [wing_fn(k / 14.0, 0.0) for k in range(15)]
    make_curve_tube("KiteRimTop", top_edge, [0.024] * len(top_edge), mat=M["lacquer_red"], resolution=10, bevel_res=5)
    make_curve_tube("KiteRimBot", bot_edge, [0.022] * len(bot_edge), mat=M["bamboo"], resolution=10, bevel_res=5)
    make_cylinder("KiteSpine", 0.025, 0.025, 1.12, segs=12, loc=(0, -0.14, 0.14), mat=M["bamboo"])

    # Twin sculpted brass wind-flutes ("Sáo Diều") mounted proudly on top!
    for fz, flen, frad in [(0.62, 0.72, 0.078), (0.78, 0.50, 0.056)]:
        make_cylinder(f"Flute_{fz}", frad, frad, flen, segs=24, loc=(0, -0.05, fz), rot=(0, math.pi / 2, 0), mat=M["brass"], bevel=0.012)
        for side in (-1, 1):
            make_torus(f"FluteMouth_{fz}_{side}", frad * 1.05, 0.016, maj_seg=24, min_seg=8, loc=(side * flen * 0.5, -0.05, fz), rot=(0, math.pi / 2, 0), mat=M["gold_trim"])
        make_box(f"FluteSlot_{fz}", (0.14, 0.05, 0.02), loc=(0, -0.05, fz + frad * 0.92), mat=M["dark_wood"], bevel=0.005)

    # Flowing curved silk ribbon streamers anchored cleanly to kite wing edge
    for side, rmat in [(-1, M["silk_teal"]), (0, M["gold_trim"]), (1, M["silk_red"])]:
        s_pts = [
            (side * 0.14, -0.15, 0.04),
            (side * 0.22 + 0.08, -0.06, -0.40),
            (side * 0.28 - 0.08, 0.02, -0.78),
            (side * 0.32 + 0.10, 0.08, -1.10),
        ]
        make_curve_tube(f"Ribbon_{side}", s_pts, [0.036, 0.032, 0.026, 0.018], mat=rmat, resolution=10, bevel_res=5)

    render_studio_preview(PREVIEW_DIR / "toy-dieu.png", (0.5, -4.45, 0.35), (0, 0, -0.04), lens=44)
    render_studio_preview(TOY_THUMB_DIR / "dieu.png", (0.5, -4.45, 0.35), (0, 0, -0.04), lens=44, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-dieu.glb")


def build_toy_thuyen():
    clear_scene()
    M = make_material_library()

    # Miniature sculpted wooden sampan sailboat ("Thuyền Buồm")
    mesh = bpy.data.meshes.new("SampanHull")
    bm = bmesh.new()
    stations = [
        (-1.05, 0.14, 0.04, 0.30),
        (-0.72, 0.38, -0.14, 0.20),
        (-0.20, 0.48, -0.18, 0.16),
        (0.35,  0.44, -0.16, 0.18),
        (0.85,  0.26, -0.08, 0.26),
        (1.18,  0.04, 0.12,  0.38),
    ]
    rings = []
    for x, hb, kz, dz in stations:
        ring = []
        for k in range(9):
            s = (k / 8.0 - 0.5) * 2.0
            y = s * hb
            z = kz + (dz - kz) * (abs(s) ** 1.6)
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for k in range(8):
            bm.faces.new((rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    hull = bpy.data.objects.new("SampanHull", mesh)
    bpy.context.collection.objects.link(hull)
    box_project_uv(hull, 1.2)
    assign_mat(hull, M["teak"])
    add_modifiers(hull, solidify=0.05, subsurf=2)

    # Woven bamboo cabin canopy
    make_curved_surface(
        "SampanCanopy", 10, 10,
        lambda u, v: (
            -0.62 + u * 0.52,
            (v - 0.5) * 0.62,
            0.14 + 0.28 * math.sin(math.pi * v),
        ),
        mat=M["lacquer_red"], solidify=0.03, subsurf=1,
    )
    # Tapered mast + curved billowing bamboo-battened sail + golden flag
    make_cylinder("SampanMast", 0.035, 0.022, 1.48, segs=16, loc=(0.18, 0, 0.72), mat=M["dark_wood"])
    make_curved_surface(
        "SampanSail", 12, 12,
        lambda u, v: (
            0.18 + (u - 0.35) * (0.95 * (1.0 - 0.25 * v)),
            0.16 * math.sin(math.pi * u) * math.sin(math.pi * (0.15 + 0.75 * v)),
            0.34 + v * 0.96 + 0.12 * u * v,
        ),
        mat=M["sail_canvas"], solidify=0.02, subsurf=1, uv_scale=(1.2, 1.4),
    )
    for b in range(4):
        bv = 0.08 + b * 0.28
        pts = [
            (0.18 + (k / 6.0 - 0.35) * (0.95 * (1.0 - 0.25 * bv)), 0.16 * math.sin(math.pi * k / 6.0) * math.sin(math.pi * (0.15 + 0.75 * bv)), 0.34 + bv * 0.96 + 0.12 * (k / 6.0) * bv)
            for k in range(7)
        ]
        make_curve_tube(f"SBatten_{b}", pts, [0.015] * len(pts), mat=M["bamboo"], resolution=6, bevel_res=4)
    # Golden pennant & oar
    make_box("Pennant", (0.28, 0.02, 0.12), loc=(0.34, 0, 1.42), mat=M["gold_trim"], bevel=0.008)
    make_cylinder("Oar", 0.018, 0.016, 1.05, segs=10, loc=(-0.38, -0.44, 0.12), rot=(0.45, 1.15, 0.18), mat=M["bamboo"])

    render_studio_preview(PREVIEW_DIR / "toy-thuyen.png", (0.55, -4.15, 1.15), (0.05, 0, 0.52), lens=44)
    render_studio_preview(TOY_THUMB_DIR / "thuyen.png", (0.55, -4.15, 1.15), (0.05, 0, 0.52), lens=44, res=(360, 270))
    export_clean_glb(TOYS_DIR / "toy-thuyen.glb")


def main():
    print("=== Building Vần Vui High-Poly Sculpted Blender 5.2 GLB Assets ===")
    build_vietnamese_junk_ship()
    build_vietnamese_pavilion_diorama()
    build_toy_chuong()
    build_toy_trong()
    build_toy_den()
    build_toy_chong()
    build_toy_dieu()
    build_toy_thuyen()
    print("=== ALL 8 BLENDER 5.2 GLB MODELS + STUDIO PREVIEWS COMPLETE! ===")


if __name__ == "__main__":
    main()

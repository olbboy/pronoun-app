#!/usr/bin/env python3
"""
Vần Vui — Blender 5.2 Cycles Painterly Storybook Fallback Renderer
Renders 16:9 warm golden Vietnamese storybook scenes (`riddle7_luoi_cay_flat.png`
& `riddle8_hon_gach_flat.png`) using existing Nano Banana 3 PBR textures +
volumetric warm sun/kiln lighting & Cycles denoise, ready for Track A CoreML
depth slicing (`decompose_page.py`).
"""

from pathlib import Path
import math
import random
import bpy

ROOT = Path("/Users/leo/Workspace/Personal/pronoun-app")
TEX_DIR = ROOT / "apps/web/public/3d/textures"
OUT_DIR = Path(
    "/Users/leo/.gemini/antigravity/brain/00b89253-ae03-4005-818e-95402f4d734b/scratch/living-book-checks/blender-riddles"
)
OUT_DIR.mkdir(parents=True, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"


def make_mat(name, base_color, roughness=0.75, tex_prefix=None, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if tex_prefix:
        albedo_p = TEX_DIR / f"{tex_prefix}-albedo.webp"
        if albedo_p.exists():
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(str(albedo_p))
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.65
            mix.inputs["B"].default_value = (*base_color, 1.0)
            nt.links.new(tex.outputs["Color"], mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        norm_p = TEX_DIR / f"{tex_prefix}-normal.webp"
        if norm_p.exists():
            ntex = nt.nodes.new("ShaderNodeTexImage")
            ntex.image = bpy.data.images.load(str(norm_p))
            ntex.image.colorspace_settings.name = "Non-Color"
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = 0.6
            nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def set_gradient_sky(top_rgb, horizon_rgb, strength=1.25):
    world = bpy.data.worlds.new("StorySky")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*horizon_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.42
    ramp.color_ramp.elements[1].color = (*top_rgb, 1.0)
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def setup_camera(loc, target, lens=35):
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = lens
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = loc
    direction = (target[0] - loc[0], target[1] - loc[1], target[2] - loc[2])
    from mathutils import Vector

    rot_quat = Vector(direction).to_track_quat("-Z", "Y")
    cam.rotation_euler = rot_quat.to_euler()
    bpy.context.scene.camera = cam


def add_bamboo_clump(x, y, z, scale=1.0, mat_stem=None, mat_leaf=None):
    rng = random.Random(int(abs(x * 100 + y * 37)))
    for i in range(4):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10,
            radius=0.045 * scale,
            depth=2.8 * scale,
            location=(x + rng.uniform(-0.2, 0.2), y + rng.uniform(-0.2, 0.2), z + 1.3 * scale),
        )
        o = bpy.context.active_object
        o.rotation_euler = (rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14), 0)
        o.data.materials.append(mat_stem)
        for j in range(5):
            bpy.ops.mesh.primitive_ico_sphere_add(
                subdivisions=2,
                radius=rng.uniform(0.18, 0.34) * scale,
                location=(
                    o.location.x + rng.uniform(-0.35, 0.35) * scale,
                    o.location.y + rng.uniform(-0.25, 0.25) * scale,
                    z + rng.uniform(1.4, 2.7) * scale,
                ),
            )
            lf = bpy.context.active_object
            lf.scale = (1.4, 0.9, 0.55)
            lf.data.materials.append(mat_leaf)


def render_riddle7_field():
    clear_scene()
    set_gradient_sky((0.92, 0.85, 0.65), (1.0, 0.94, 0.78), strength=1.35)

    # Warm morning sun
    sun_d = bpy.data.lights.new("MorningSun", "SUN")
    sun_d.energy = 4.2
    sun_d.color = (1.0, 0.90, 0.68)
    sun = bpy.data.objects.new("MorningSun", sun_d)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(66), math.radians(12), math.radians(-35))

    mat_soil = make_mat("Soil", (0.34, 0.22, 0.13), roughness=0.78, tex_prefix="stone-moss")
    mat_grass = make_mat("Grass", (0.28, 0.52, 0.20), roughness=0.85)
    mat_grass_lt = make_mat("GrassLt", (0.45, 0.68, 0.24), roughness=0.82)
    mat_wood = make_mat("Wood", (0.52, 0.38, 0.22), roughness=0.7, tex_prefix="wood-teak")
    mat_hill = make_mat("Hill", (0.46, 0.60, 0.44), roughness=0.92)
    mat_daisy = make_mat("Daisy", (1.0, 0.96, 0.75), roughness=0.6)
    mat_egret = make_mat("Egret", (0.98, 0.97, 0.94), roughness=0.55)

    # Sweeping sculpted furrowed field (rich parallel brown plowed furrows)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=90, size=24, location=(0, 3.0, 0))
    grid = bpy.context.active_object
    for v in grid.data.vertices:
        wave = 0.16 * math.sin(v.co.x * 2.4 + math.sin(v.co.y * 0.35) * 1.1)
        slope = max(0.0, (v.co.y - 4.0) * 0.04)
        v.co.z = wave + slope
    bpy.ops.object.shade_smooth()
    grid.data.materials.append(mat_soil)

    # Grassy foreground dike mounds on left & right bottom corners
    for sx, sy, rx, ry in [(-3.6, -2.5, 2.6, 1.4), (3.8, -2.4, 2.7, 1.5)]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0, location=(sx, sy, -0.2))
        m = bpy.context.active_object
        m.scale = (rx, ry, 0.65)
        bpy.ops.object.shade_smooth()
        m.data.materials.append(mat_grass)

    # Wildflower daisies & grass blades in foreground corners
    rng = random.Random(77)
    for side in (-1, 1):
        for _ in range(28):
            fx = side * rng.uniform(2.0, 4.6)
            fy = rng.uniform(-3.6, -1.5)
            bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=0.05, depth=rng.uniform(0.4, 0.85), location=(fx, fy, 0.25))
            bl = bpy.context.active_object
            bl.rotation_euler = (rng.uniform(-0.25, 0.25), rng.uniform(-0.3, 0.3), 0)
            bl.data.materials.append(mat_grass_lt)
        for _ in range(10):
            fx = side * rng.uniform(2.2, 4.3)
            fy = rng.uniform(-3.3, -1.9)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.075, location=(fx, fy, 0.45))
            fl = bpy.context.active_object
            fl.data.materials.append(mat_daisy)

    # Rustic bamboo fence along left edge & two peaceful white egrets in midground
    for i in range(6):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.06, depth=1.1, location=(-4.2 + i * 0.45, -1.2 + i * 0.65, 0.45))
        p = bpy.context.active_object
        p.data.materials.append(mat_wood)

    for ex, ey in [(1.4, 1.8), (2.2, 2.6)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.22, location=(ex, ey, 0.58))
        body = bpy.context.active_object
        body.scale = (1.3, 0.75, 0.8)
        body.data.materials.append(mat_egret)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.11, location=(ex - 0.16, ey, 0.88))
        head = bpy.context.active_object
        head.data.materials.append(mat_egret)

    # Distant misty hills & bamboo hedgerow
    for hx, hy, sx, sz in [(-7, 13, 8, 2.2), (1, 14, 9, 2.5), (9, 13, 8, 2.3)]:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0, location=(hx, hy, -0.3))
        h = bpy.context.active_object
        h.scale = (sx, 3.2, sz)
        bpy.ops.object.shade_smooth()
        h.data.materials.append(mat_hill)

    for bx in (-6.5, -4.5, 4.8, 7.0):
        add_bamboo_clump(bx, 7.8, 0.0, scale=1.25, mat_stem=mat_wood, mat_leaf=mat_grass)

    setup_camera((0.0, -6.2, 1.85), (0.0, 2.8, 0.72), lens=34)
    out = OUT_DIR / "riddle7_luoi_cay_flat.png"
    bpy.context.scene.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {out}")


def render_riddle8_kiln():
    clear_scene()
    set_gradient_sky((0.12, 0.16, 0.30), (0.58, 0.38, 0.24), strength=0.85)

    # Warm twilight fill + glowing fire inside arched terracotta kiln
    sun_d = bpy.data.lights.new("DuskSun", "SUN")
    sun_d.energy = 1.6
    sun_d.color = (1.0, 0.72, 0.42)
    sun = bpy.data.objects.new("DuskSun", sun_d)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(74), math.radians(-10), math.radians(38))

    fire_d = bpy.data.lights.new("KilnFire", "POINT")
    fire_d.energy = 260.0
    fire_d.color = (1.0, 0.48, 0.12)
    fire_d.shadow_soft_size = 0.45
    fire = bpy.data.objects.new("KilnFire", fire_d)
    bpy.context.collection.objects.link(fire)
    fire.location = (0.0, 1.35, 0.85)

    mat_ground = make_mat("Ground", (0.32, 0.24, 0.18), roughness=0.88, tex_prefix="stone-moss")
    mat_kiln = make_mat("KilnClay", (0.62, 0.31, 0.18), roughness=0.82, tex_prefix="roof-tiles")
    mat_brick = make_mat("Brick", (0.72, 0.27, 0.15), roughness=0.74, tex_prefix="lacquer-red")
    mat_wood = make_mat("Wood", (0.42, 0.28, 0.16), roughness=0.72, tex_prefix="wood-teak")
    mat_glow = make_mat("EmberGlow", (1.0, 0.55, 0.16), roughness=0.3, emission=(1.0, 0.48, 0.10), emission_strength=9.5)
    mat_foliage = make_mat("Palm", (0.14, 0.28, 0.18), roughness=0.85)

    # Courtyard floor
    bpy.ops.mesh.primitive_plane_add(size=24, location=(0, 3, 0))
    fl = bpy.context.active_object
    fl.data.materials.append(mat_ground)

    # Arched traditional earthen kiln dome in center midground
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=2.1, location=(0, 2.8, 0.35))
    dome = bpy.context.active_object
    dome.scale = (1.15, 1.0, 1.05)
    bpy.ops.object.shade_smooth()
    dome.data.materials.append(mat_kiln)

    # Kiln chimney
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.42, depth=1.5, location=(0, 3.2, 2.7))
    chim = bpy.context.active_object
    chim.data.materials.append(mat_kiln)

    # Glowing fire arch opening at front of kiln
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.72, depth=0.45, location=(0, 1.08, 0.62))
    arch = bpy.context.active_object
    arch.rotation_euler = (math.radians(90), 0, 0)
    arch.data.materials.append(mat_glow)

    # Stacked artisan clay blocks beside kiln (left & right)
    for stack_x in (-2.6, 2.4):
        for row in range(4):
            for col in range(3):
                bpy.ops.mesh.primitive_cube_add(
                    size=1.0,
                    location=(stack_x + col * 0.42, 1.8 + (row % 2) * 0.08, 0.16 + row * 0.24),
                )
                b = bpy.context.active_object
                b.scale = (0.36, 0.22, 0.18)
                b.data.materials.append(mat_brick)

    # Wooden craft cart wheels & coiled straw in foreground bottom-left and bottom-right
    for wx, wy, rz in [(-3.1, -2.2, 0.35), (3.2, -2.1, -0.4)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=0.68, minor_radius=0.08, location=(wx, wy, 0.65))
        wh = bpy.context.active_object
        wh.rotation_euler = (math.radians(82), 0, rz)
        wh.data.materials.append(mat_wood)
        for sp in range(4):
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.035, depth=1.3, location=(wx, wy, 0.65))
            s = bpy.context.active_object
            s.rotation_euler = (math.radians(82), math.radians(sp * 45), rz)
            s.data.materials.append(mat_wood)

    # Distant silhouetted foliage & village palms
    for px in (-6.5, -4.8, 5.0, 6.8):
        add_bamboo_clump(px, 8.0, 0.0, scale=1.4, mat_stem=mat_wood, mat_leaf=mat_foliage)

    setup_camera((0.0, -5.8, 1.75), (0.0, 2.2, 1.15), lens=34)
    out = OUT_DIR / "riddle8_hon_gach_flat.png"
    bpy.context.scene.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {out}")


if __name__ == "__main__":
    render_riddle7_field()
    render_riddle8_kiln()

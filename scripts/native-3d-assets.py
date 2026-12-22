"""Converts the web app's GLB models to USDZ for RealityKit in the native iOS app.

Run with Blender (5.2 or newer), no window:
  /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/native-3d-assets.py

Meshes that share a material are joined first: the pavilion has 150 mesh parts but 11 materials,
and fewer parts means fewer draw calls on a phone.
"""
import os
import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "apps/web/public/3d/models")
TARGET = os.path.join(ROOT, "apps/native-ios/VanVui/Resources/Models")
MODELS = [
    "vietnamese-junk-ship", "vietnamese-pavilion-diorama",
    "toys/toy-chong", "toys/toy-den", "toys/toy-thuyen", "toys/toy-trong", "toys/toy-chuong", "toys/toy-dieu",
]


def join_by_material():
    groups = {}
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and len(obj.material_slots) == 1 and obj.material_slots[0].material:
            groups.setdefault(obj.material_slots[0].material.name, []).append(obj)
    for objects in groups.values():
        if len(objects) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.object.join()


os.makedirs(TARGET, exist_ok=True)
for model in MODELS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SOURCE, model + ".glb"))
    before = sum(1 for o in bpy.context.scene.objects if o.type == "MESH")
    join_by_material()
    after = sum(1 for o in bpy.context.scene.objects if o.type == "MESH")
    out = os.path.join(TARGET, os.path.basename(model) + ".usdz")
    bpy.ops.wm.usd_export(
        filepath=out, export_animation=True, export_materials=True,
        export_textures_mode="NEW", generate_preview_surface=True,
    )
    print(f"NATIVE3D {os.path.basename(out)}: {before} meshes joined into {after}, {os.path.getsize(out)} bytes")

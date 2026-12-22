import bpy, sys
argv = sys.argv[sys.argv.index("--") + 1:]
src, dst = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects]
meshes = [o for o in objs if o.type == 'MESH']
anims = len(bpy.data.actions)
print("SPIKE objects", len(objs), "meshes", len(meshes), "materials", len(bpy.data.materials), "images", len(bpy.data.images), "actions", anims)
props = set(bpy.ops.wm.usd_export.get_rna_type().properties.keys())
print("SPIKE texprops", sorted(k for k in props if "tex" in k or "preview" in k or "usdz" in k))
kw = dict(filepath=dst, export_animation=True, export_materials=True)
if "export_textures_mode" in props: kw["export_textures_mode"] = "NEW"
if "generate_preview_surface" in props: kw["generate_preview_surface"] = True
bpy.ops.wm.usd_export(**kw)
print("SPIKE exported", dst)

"""Blender: kecilkan semua GLB katalog (Decimate, tanpa Draco, tekstur maks 1024 px) dan ukur dimensinya.
Pakai: blender -b --python tools/lighten_batch.py -- build/catalog.json assets/models 12000"""
import bpy, sys, json, os, time, mathutils
manifest, outdir, target = sys.argv[sys.argv.index("--") + 1:][:3]
target = int(target)
items = json.load(open(manifest, encoding="utf-8"))
os.makedirs(outdir, exist_ok=True)
report = {}

def tris(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)

for n, it in enumerate(items, 1):
    dst = os.path.join(outdir, it["id"] + ".glb")
    if os.path.exists(dst) and os.path.getsize(dst) > 1000:
        continue
    t0 = time.time()
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=it["src"])
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        before = tris(meshes)
        # dimensi gabungan (meter, sumbu Blender: x lebar, y dalam, z tinggi)
        mn = mathutils.Vector((1e9,) * 3); mx = mathutils.Vector((-1e9,) * 3)
        for o in meshes:
            for c in o.bound_box:
                w = o.matrix_world @ mathutils.Vector(c)
                mn = mathutils.Vector((min(mn[i], w[i]) for i in range(3))); mx = mathutils.Vector((max(mx[i], w[i]) for i in range(3)))
        dims = [round(mx[i] - mn[i], 3) for i in range(3)]
        if before > target:
            ratio = target / before
            for o in meshes:
                if o.data.shape_keys:
                    continue
                bpy.context.view_layer.objects.active = o
                mod = o.modifiers.new("dec", "DECIMATE"); mod.ratio = max(0.02, ratio)
                bpy.ops.object.modifier_apply(modifier="dec")
        for img in bpy.data.images:
            if img.size[0] > 1024 or img.size[1] > 1024:
                k = 1024 / max(img.size)
                img.scale(max(1, int(img.size[0] * k)), max(1, int(img.size[1] * k)))
        bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_draco_mesh_compression_enable=False,
                                  export_image_format="JPEG", export_jpeg_quality=78, export_apply=True)
        report[it["id"]] = {"tris_before": before, "tris_after": tris([o for o in bpy.data.objects if o.type == "MESH"]), "dims_m": dims,
                            "mb": round(os.path.getsize(dst) / 1e6, 2), "sec": round(time.time() - t0, 1)}
        print("OK", n, it["id"], report[it["id"]], flush=True)
    except Exception as e:
        report[it["id"]] = {"error": str(e)[:200]}
        print("FAIL", n, it["id"], str(e)[:200], flush=True)
    json.dump(report, open(os.path.join(os.path.dirname(manifest), "lighten_report.json"), "w"), indent=1)
print("BATCH_DONE", len(report), flush=True)

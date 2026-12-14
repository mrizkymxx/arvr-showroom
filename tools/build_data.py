"""Membuat js/data.js dari build/catalog.json (94 produk, 7 koleksi). Jalankan setelah lighten_batch."""
import json, os
items = json.load(open("build/catalog.json", encoding="utf-8"))
ORDER = ["sienna", "hoi-an", "madison", "trianon", "wellington", "belgravia", "nantes"]
rank = {c: i for i, c in enumerate(ORDER)}
items.sort(key=lambda o: (rank[o["col"]], ["seating", "tables", "storage", "beds", "bedsides", "mirrors"].index(o["cat"])))
P = []
for o in items:
    f = "assets/models/%s.glb" % o["id"]
    if not os.path.exists(f):
        continue
    P.append({"id": o["id"], "name": o["name"], "sku": o["sku"], "dims": o["dims"], "cat": o["cat"], "catName": o["catName"],
              "col": o["col"], "colName": o["colName"], "src": f, "thumb": "assets/thumb/%s.webp" % o["id"]})
cols = []
for c in ORDER:
    l = [p for p in P if p["col"] == c]
    if l:
        cols.append({"id": c, "name": l[0]["colName"], "count": len(l), "cover": l[0]["id"]})
cats = [{"id": k, "name": n} for k, n in (("seating", "Kursi & sofa"), ("tables", "Meja"), ("storage", "Lemari & rak"), ("beds", "Tempat tidur"), ("bedsides", "Nakas"), ("mirrors", "Cermin"))]
js = "/* Dibuat oleh tools/build_data.py dari katalog proyek Rizky Atelier. Ukuran dalam milimeter (L x D x T). */\n"
js += "window.PRODUCTS = " + json.dumps(P, ensure_ascii=False) + ";\nwindow.COLLECTIONS = " + json.dumps(cols, ensure_ascii=False) + ";\nwindow.CATEGORIES = " + json.dumps(cats, ensure_ascii=False) + ";\n"
js += "window.PRODUCTS.forEach(function (p) { p.dimText = p.dims.join(\" × \") + \" mm\"; });\n"
open("js/data.js", "w", encoding="utf-8").write(js)
print(len(P), "produk,", len(cols), "koleksi")

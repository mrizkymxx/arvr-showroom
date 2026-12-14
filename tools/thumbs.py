"""Membuat thumbnail WebP transparan (480x360) untuk semua produk dari model GLB, lewat Chrome headless.
Server statis harus jalan di 127.0.0.1:8771 (python -m http.server 8771) dan js/data.js sudah dibuat."""
import asyncio, base64, io, json, os, sys
from PIL import Image
from cdp_test import session
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "thumb") + os.sep
os.makedirs(OUT, exist_ok=True)
ONLY = set(sys.argv[1:])
async def run(pg):
    await pg.send("Emulation.setDefaultBackgroundColorOverride", color={"r": 0, "g": 0, "b": 0, "a": 0})
    await pg.send("Page.navigate", url="http://127.0.0.1:8771/coba.html"); await asyncio.sleep(6)
    await pg.js("""(()=>{document.documentElement.style.background='transparent';document.body.style.background='transparent';
      document.querySelector('#scene').removeAttribute('spin');const s=document.querySelector('#stagebox');s.style.background='transparent';s.style.aspectRatio='4/3';s.style.maxHeight='none';
      document.querySelectorAll('.meta,.top,.pagehead,.action,.foot,.filters,#grid,#qrbox').forEach(n=>n.style.display='none')})()""")
    ids = json.loads(await pg.js("JSON.stringify(Coba.products.map(p=>p.id))"))
    done = fail = 0
    for pid in ids:
        if ONLY and pid not in ONLY: continue
        if not ONLY and os.path.exists(OUT + pid + ".webp"): continue
        await pg.js("Coba.select(Coba.byId['%s'], false)" % pid)
        ok = False
        for _ in range(50):
            await asyncio.sleep(0.4)
            if await pg.js("!!Coba.sizes()['%s']" % pid): ok = True; break
        if not ok: print("TIMEOUT", pid); fail += 1; continue
        await pg.js("document.querySelector('#preview').children[0].object3D.rotation.y = 0.62")   # sudut tetap: 3/4 dari depan (depan model = +Z)
        await asyncio.sleep(0.5)
        r = json.loads(await pg.js("JSON.stringify(document.querySelector('#stagebox').getBoundingClientRect())"))
        shot = await pg.send("Page.captureScreenshot", format="png", clip={"x": r["x"], "y": r["y"], "width": r["width"], "height": r["height"], "scale": 1}, fromSurface=True)
        im = Image.open(io.BytesIO(base64.b64decode(shot["data"]))).convert("RGBA")
        bb = im.getbbox()
        if not bb: print("EMPTY", pid); fail += 1; continue
        obj = im.crop(bb); W, H = 480, 360
        k = min(W * 0.84 / obj.width, H * 0.84 / obj.height)
        obj = obj.resize((max(1, int(obj.width * k)), max(1, int(obj.height * k))), Image.LANCZOS)
        out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); out.paste(obj, ((W - obj.width) // 2, (H - obj.height) // 2), obj)
        out.save(OUT + pid + ".webp", "WEBP", quality=82, method=6)
        done += 1
        if done % 10 == 0: print("progress", done, flush=True)
    print("THUMBS_DONE", done, "gagal", fail)
asyncio.run(session(run, w=1100, h=1100))

"""Membuat thumbnail produk (PNG transparan) dari model GLB lewat Chrome headless. Server statis di 127.0.0.1:8771."""
import asyncio, base64, json, sys
from PIL import Image
import io
from cdp_test import session
OUT = r"C:/Users/M RIZKY/Documents/arvr-showroom/assets/thumb/"
async def run(pg):
    await pg.send("Emulation.setDefaultBackgroundColorOverride", color={"r":0,"g":0,"b":0,"a":0})
    for pid in ["kursi-lounge","meja-kopi","sofa","meja-makan"]:
        await pg.send("Page.navigate", url="http://127.0.0.1:8771/coba.html?p=" + pid)
        for _ in range(60):
            await asyncio.sleep(0.5)
            if await pg.js("!!(window.Coba && Coba.sizes()['%s'])" % pid): break
        await asyncio.sleep(1.0)
        await pg.js("""(()=>{document.documentElement.style.background='transparent';document.body.style.background='transparent';
          document.querySelector('#scene').removeAttribute('spin');const s=document.querySelector('#stagebox');s.style.background='transparent';s.style.maxHeight='none';
          const e=document.querySelector('#preview').children[0];e.object3D.rotation.y=0.62;
          document.querySelectorAll('.meta,.top,.pagehead,.picker,.action,.foot').forEach(n=>n.style.visibility='hidden')})()""")
        await asyncio.sleep(1.2)
        r = json.loads(await pg.js("JSON.stringify(document.querySelector('#stagebox').getBoundingClientRect())"))
        shot = await pg.send("Page.captureScreenshot", format="png", clip={"x":r["x"],"y":r["y"],"width":r["width"],"height":r["height"],"scale":1}, fromSurface=True)
        im = Image.open(io.BytesIO(base64.b64decode(shot["data"]))).convert("RGBA")
        bb = im.getbbox(); print(pid, im.size, "bbox", bb, "alpha corner", im.getpixel((2,2)))
        obj = im.crop(bb)                         # potong ke objek, lalu tempatkan di kanvas 4:3 dengan margin 9%
        W, H = 720, 540
        k = min(W * 0.82 / obj.width, H * 0.82 / obj.height)
        obj = obj.resize((max(1, int(obj.width * k)), max(1, int(obj.height * k))), Image.LANCZOS)
        out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        out.paste(obj, ((W - obj.width) // 2, (H - obj.height) // 2), obj)
        out.save(OUT + pid + ".png", optimize=True)
asyncio.run(session(run, w=1100, h=1100))

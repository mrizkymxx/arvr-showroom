import asyncio, json, time
from cdp_test import session
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
async def proj(pg, expr):
    return json.loads(await pg.js("""(()=>{const sc=document.querySelector('a-scene');const e=%s;const v=new THREE.Vector3();e.object3D.getWorldPosition(v);v.project(sc.camera);const r=sc.canvas.getBoundingClientRect();return JSON.stringify([r.left+(v.x+1)/2*r.width, r.top+(1-v.y)/2*r.height])})()""" % expr))
async def tap(pg,x,y):
    await pg.send("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x":x,"y":y}]); await asyncio.sleep(0.08)
    await pg.send("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[]); await asyncio.sleep(0.2)
async def wait_room(pg, room, tmax=14):
    t0=time.time()
    while time.time()-t0<tmax:
        if await pg.js("Tour._state().cur")==room and await pg.js("!document.querySelector('#fade').classList.contains('on')"): return round(time.time()-t0,1)
        await asyncio.sleep(0.3)
async def run(pg):
    await pg.send("Emulation.setTouchEmulationEnabled", enabled=True)
    await pg.send("Emulation.setUserAgentOverride", userAgent=UA)
    await pg.send("Page.navigate", url="http://127.0.0.1:8000/#vr")
    print("tamu", await wait_room(pg,'tamu',25)); await asyncio.sleep(1)
    await pg.js("window.scrollTo(0,0)"); print(await pg.shot("m1_vr.png"))
    print("pano dipakai:", await pg.js("document.querySelector('#sky').getAttribute('material').src"))
    await pg.js("Tour.look(135,-4)"); await asyncio.sleep(1)
    x,y=await proj(pg,"document.querySelector('#hot > a-entity')"); print("tap portal",round(x),round(y)); await tap(pg,x,y)
    print("-> makan", await wait_room(pg,'makan')); await asyncio.sleep(1)
    await pg.js("Tour.look(0,-8)"); await asyncio.sleep(1)
    x,y=await proj(pg,"document.querySelectorAll('#hot > a-entity')[1]"); print("tap info meja makan",round(x),round(y)); await tap(pg,x,y); await asyncio.sleep(1.2)
    print(await pg.shot("m2_info.png"))
    # tutup panel dengan ketuk, lalu portal balik
    await pg.js("Tour.look(-124,-4)"); await asyncio.sleep(1)
    x,y=await proj(pg,"document.querySelector('#hot > a-entity')"); print("tap portal balik",round(x),round(y)); await tap(pg,x,y)
    print("-> tamu", await wait_room(pg,'tamu'))
    for l in pg.logs:
        if 'xception' in l: print("ERR", l[:600])
asyncio.run(session(run, w=390, h=844, mobile=True))

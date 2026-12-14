"""Alat uji: Chrome headless + CDP. Pakai: python cdp_test.py  (server di 127.0.0.1:8770)"""
import asyncio, json, subprocess, time, base64, sys, os, urllib.request
import websockets

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SC = r"C:/Users/M RIZKY/AppData/Local/hermes/cache/scratch/"
PORT = 9333


class Page:
    def __init__(self, ws):
        self.ws, self.i, self.logs = ws, 0, []

    async def send(self, method, **params):
        self.i += 1
        n = self.i
        await self.ws.send(json.dumps({"id": n, "method": method, "params": params}))
        while True:
            m = json.loads(await asyncio.wait_for(self.ws.recv(), 60))
            if m.get("id") == n:
                if "error" in m:
                    raise RuntimeError(m["error"])
                return m.get("result", {})
            if m.get("method") in ("Runtime.consoleAPICalled", "Runtime.exceptionThrown", "Log.entryAdded"):
                self.logs.append(json.dumps(m["params"])[:300])

    async def js(self, expr):
        r = await self.send("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
        if "exceptionDetails" in r:
            return "EXC " + json.dumps(r["exceptionDetails"])[:300]
        return r["result"].get("value")

    async def shot(self, name):
        r = await self.send("Page.captureScreenshot", format="png")
        p = SC + name
        open(p, "wb").write(base64.b64decode(r["data"]))
        return p


async def session(fn, w=1280, h=800, mobile=False):
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=2)
        raise SystemExit("Chrome uji lama masih hidup di port %d" % PORT)
    except OSError:
        pass
    prof = os.environ.get("TMPDIR", ".") + "/cdp_prof_%d" % int(time.time())
    proc = subprocess.Popen([CHROME, "--headless=new", f"--remote-debugging-port={PORT}", "--no-first-run", f"--user-data-dir={prof}",
                             "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist", f"--window-size={w},{h}", "about:blank"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try:
                tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
                tab = [t for t in tabs if t["type"] == "page"][0]
                break
            except Exception:
                time.sleep(0.5)
        async with websockets.connect(tab["webSocketDebuggerUrl"], max_size=50_000_000) as ws:
            pg = Page(ws)
            await pg.send("Network.enable"); await pg.send("Network.setCacheDisabled", cacheDisabled=True); await pg.send("Page.enable"); await pg.send("Runtime.enable"); await pg.send("Log.enable")
            await pg.send("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=mobile)
            try:
                await fn(pg)
            finally:
                try:
                    await pg.send("Browser.close")
                except Exception:
                    pass
    finally:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

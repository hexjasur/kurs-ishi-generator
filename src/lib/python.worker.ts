// Python kodini brauzer ichida (Pyodide, WebAssembly) alohida oqimda bajaradi. Kompyuterga Python o'rnatish shart emas.
let py: any;
const MANZIL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

self.onmessage = async (e: MessageEvent<{ kod: string; manzil?: string }>) => {
  const chiqish: string[] = [];
  try {
    if (!py) {
      const { loadPyodide } = await import(/* @vite-ignore */ (e.data.manzil ?? MANZIL) + "pyodide.mjs");
      py = await loadPyodide({ indexURL: e.data.manzil ?? MANZIL });
    }
    const yoz = { batched: (s: string) => { chiqish.push(s); } };
    py.setStdout(yoz); py.setStderr({ batched: () => {} });
    await py.loadPackagesFromImports(e.data.kod, { messageCallback: () => {} });
    self.postMessage({ tur: "boshlandi" });
    py.runPython("import os\nos.environ['MPLBACKEND'] = 'Agg'");
    const muhit = py.toPy({ __name__: "__main__" });
    await py.runPythonAsync(e.data.kod, { globals: muhit });
    const rasmlar = py.runPython(`
import sys, json
_r = []
if 'matplotlib.pyplot' in sys.modules:
    import io, base64
    import matplotlib.pyplot as _p
    for _n in _p.get_fignums()[:4]:
        _b = io.BytesIO()
        _p.figure(_n).savefig(_b, format='png', dpi=150, bbox_inches='tight')
        _r.append('data:image/png;base64,' + base64.b64encode(_b.getvalue()).decode())
    _p.close('all')
json.dumps(_r)`);
    self.postMessage({ tur: "tayyor", chiqish: chiqish.join("\n"), rasmlar: JSON.parse(rasmlar), xato: "" });
  } catch (x) {
    const s = String((x as Error).message ?? x);
    self.postMessage({ tur: "tayyor", chiqish: chiqish.join("\n"), rasmlar: [], xato: s.split("\n").slice(-12).join("\n").trim(), yuklanmadi: !py });
  }
};

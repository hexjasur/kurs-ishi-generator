{let e,t=`https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`;self.onmessage=async n=>{let r=[];try{if(!e){let{loadPyodide:r}=await import(
/* @vite-ignore */
(n.data.manzil??t)+`pyodide.mjs`);e=await r({indexURL:n.data.manzil??t})}e.setStdout({batched:e=>{r.push(e)}}),e.setStderr({batched:()=>{}}),await e.loadPackagesFromImports(n.data.kod,{messageCallback:()=>{}}),self.postMessage({tur:`boshlandi`}),e.runPython(`import os
os.environ['MPLBACKEND'] = 'Agg'`);let i=e.toPy({__name__:`__main__`});await e.runPythonAsync(n.data.kod,{globals:i});let a=e.runPython(`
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
json.dumps(_r)`);self.postMessage({tur:`tayyor`,chiqish:r.join(`
`),rasmlar:JSON.parse(a),xato:``})}catch(t){let n=String(t.message??t);self.postMessage({tur:`tayyor`,chiqish:r.join(`
`),rasmlar:[],xato:n.split(`
`).slice(-12).join(`
`).trim(),yuklanmadi:!e})}}}
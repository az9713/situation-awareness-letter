"""Build a standalone, offline HTML view from the canonical analysis IR."""
from pathlib import Path
import json, html, re, hashlib, base64
ROOT=Path(__file__).resolve().parent.parent
SRC=ROOT/'src'
data=json.loads((ROOT/'analysis-ir.json').read_text(encoding='utf-8'))
e=lambda x:html.escape(str(x),quote=True)
def cites(refs):
 return '<span class="inline-cites">'+''.join(f'<a href="#source-{e(i)}" aria-label="Source {e(i)}">[{e(i)}]</a>' for i in refs)+'</span>' if refs else ''
def classes(s):
 return {'Supported in scope':'supported','Qualified':'qualified','Plausible, unproven':'plausible','Overextended':'overextended','Not independently verified':'unverified'}[s]
summary='<dl class="summary-list">'+''.join(f'<div class="summary-row"><dt>{e(t)}<span>Letter {e(p)}</span></dt><dd>{e(d)}</dd></div>' for t,p,d in data['summary'])+'</dl>'
rubric=''.join(f'<article class="axis" id="axis-{a["id"]}"><h3><span class="axis-letter">{a["id"]}</span>{e(a["name"])}</h3><p class="question">{e(a["question"])}</p><p><strong>Measure:</strong> {e(a["measure"])}</p><p><strong>Boundary:</strong> {e(a["boundary"])}</p><p>{e(a["assessment"])}</p><p class="rating">Evidence strength: {e(a["score"])}</p></article>' for a in data['rubric'])
claim_html=[]
for c in data['claims']:
 body=''.join(f'<p><strong>{label}.</strong> {e(c[key])}</p>' for key,label in [('statement','Letter’s position'),('assessment','Assessment'),('assumptions','Decisive assumption'),('test','What would change this')])
 refs='<div class="source-chips">'+''.join(f'<a href="#source-{i}">Source {i}</a>' for i in dict.fromkeys(['S00']+c['sources']))+'</div>'
 claim_html.append(f'<details class="claim" id="claim-{c["id"]}" data-axis="{c["axis"]}" data-status="{e(c["status"])}"><summary><span class="claim-id">{c["id"]}</span><span class="claim-title">{e(c["title"])}</span><span class="status {classes(c["status"])}">{e(c["status"])}</span></summary><div class="claim-body"><div class="claim-meta"><span>Axis {c["axis"]}</span><span>Evidence {c["score"]}/3</span><span>Letter pp. {e(c["pages"])}</span></div>{body}{refs}</div></details>')
analysis=''
for chapter in data['analyses']:
 blocks=''.join(f'<div class="analysis-block"><h4>{e(title)}</h4><p>{e(text)}{cites(refs)}</p></div>' for title,text,refs in chapter['blocks'])
 analysis+=f'<article class="analysis-chapter" id="{e(chapter["id"])}"><p class="small">Axis {chapter["axis"]}</p><h3>{e(chapter["title"])}</h3><p class="chapter-lede">{e(chapter["lede"])}</p>{blocks}</article>'
source_html=''
for s in data['sources']:
 users=[c['id'] for c in data['claims'] if s['id'] in c['sources'] or s['id']=='S00']
 backlinks=''.join(f'<a href="#claim-{i}">{i}</a>' for i in users)
 source_title=(f'<a href="{e(s["url"])}" target="_blank" rel="noopener noreferrer">{e(s["title"])}</a>' if s.get("url") else e(s["title"]))
 source_html+=f'<article class="source" id="source-{s["id"]}"><div class="source-meta"><span>{s["id"]}</span><span>{e(s["date"])}</span></div><h3>{source_title}</h3><p class="source-kind">{e(s["kind"])}</p><p>{e(s["coverage"])}</p><div class="backlinks">Claims: {backlinks or "Analytical context"}</div></article>'
coverage=''.join(f'<div><strong>{e(k.capitalize())}</strong>{e(v)}</div>' for k,v in data['coverage'].items())
monitor=''.join(f'<tr><th scope="row">{e(axis)} — {e(title)}</th><td>{e(measure)}</td><td>{e(yes)}</td><td>{e(no)}</td></tr>' for axis,title,measure,yes,no in data['monitor'])
helps={
 'p':'Assumed share of research work; not the fraction of the economy automated.',
 'speed':'Speedup within the automated portion, before bottlenecks.',
 'elasticity':'How strongly total workflow speedup raises algorithmic progress.',
 'feedback':'How quickly research progress closes the remaining automation gap.',
 'cap':'A hard ceiling from experiments, verification, ideas or other limits.',
 'pacing':'Applied after the rate ceiling; not an estimated regulatory effect.',
 'threshold':'A freely chosen milestone; not an AGI or ASI definition.',
 'lag':'Affects deployment after the milestone, not the research curve.',
 'demand':'Independent of the research sliders; not implied by ECI.',
 'supply':'One simplified supply index; not a company-specific forecast.',
 'cliff':'Cash flows cease after this year; 8 means no cutoff in the seven-year horizon.',
 'reinvest':'Subtracts a chosen charge; see archetype-specific equations.',
 'dilution':'Simplified terminal ownership haircut, applied over seven years.'
}
# The controls are generated from the same metadata used by the model.
spec_json=SRC/'model-specs.json'
if not spec_json.exists():
 raise SystemExit('Run node src/export_specs.cjs before building.')
specs=json.loads(spec_json.read_text(encoding='utf-8'))
def control(k):
 s=specs[k];unit=s['unit'];value=f'{s["value"]}{unit}'
 if k=='cliff':value=f'Year {s["value"]}'
 return f'<div class="control"><div class="control-top"><label for="param-{k}">{e(s["label"])}</label><output id="out-{k}" for="param-{k}">{e(value)}</output></div><input type="range" id="param-{k}" data-param="{k}" min="{s["min"]}" max="{s["max"]}" step="{s["step"]}" value="{s["value"]}" aria-describedby="help-{k}"><p class="control-help" id="help-{k}">{e(helps.get(k,"Educational assumption; adjust independently."))}</p></div>'
preset_names=[('scarcity','Scarcity boom'),('assistance','Bottlenecked assistance'),('abundance','Abundance boom'),('policy','Delayed realization')]
presets=''.join(f'<button type="button" data-preset="{k}" aria-pressed="{str(k=="scarcity").lower()}">{e(n)}</button>' for k,n in preset_names)
css=(SRC/'report.css').read_text(encoding='utf-8')
models=(SRC/'scenarios.js').read_text(encoding='utf-8')
app=(SRC/'report.js').read_text(encoding='utf-8')
hashes=['sha256-'+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() for s in [models,app]]
csp="default-src 'none'; script-src "+' '.join("'"+s+"'" for s in hashes)+"; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
replacements={
 'TITLE':e(data['title']),'VERDICT':e(data['verdict']),'METHOD':e(data['method']),
 'COUNTS':f'{len(data["claims"])} assessed claims. {len(data["sources"])} source records, including 22 public links.',
 'SUMMARY':summary,'RUBRIC':rubric,'PRESETS':presets,
 'PRESET_DESCRIPTION':'Fast research and paid demand; physical supply lags. Educational assumptions, not a reconstruction of SALP’s private forecast.',
 'RSI_CONTROLS':''.join(control(k) for k in ['p','speed','elasticity','feedback','cap','pacing']),
 'RSI_ADVANCED':''.join(control(k) for k in ['compute','threshold','lag']),
 'INVEST_CONTROLS':''.join(control(k) for k in ['demand','supply','cliff','entryLab','entryCompute','entryMemory']),
 'INVEST_ADVANCED':''.join(control(k) for k in ['priceElasticity','labMargin','erosion','reinvest','discount','debt','interest','dilution','terminal']),
 'CLAIMS':''.join(claim_html),'ANALYSIS':analysis,'MONITOR':monitor,'COVERAGE':coverage,'SOURCES':source_html,
 'CSS':css,'MODELS':models,'APP':app,'CSP':e(csp),
 'DATA':json.dumps(data,ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
}
template=(SRC/'template.html.in').read_text(encoding='utf-8')
result=re.sub(r'@@([A-Z_]+)@@',lambda m:replacements[m[1]],template)
assert not re.search(r'@@[A-Z_]+@@',result)
(ROOT/'index.html').write_text(result,encoding='utf-8',newline='\n')
manifest={
 'primary':'index.html','research_as_of':data['as_of'],
 'artifacts':[
  {'path':'index.html','primary':True,'purpose':'Offline detailed report, claim ledger, source library and interactive scenarios','dependencies':['analysis-ir.json','src/template.html.in','src/report.css','src/scenarios.js','src/report.js'],'source_dependencies':[s['id'] for s in data['sources']]},
  {'path':'analysis-ir.json','primary':False,'purpose':'Canonical attributed claims and analysis','dependencies':['source-manifest.json'],'source_dependencies':[s['id'] for s in data['sources']]},
  {'path':'source-manifest.json','primary':False,'purpose':'Source locations, coverage, primary PDF hash and research cutoff','dependencies':[],'source_dependencies':[s['id'] for s in data['sources']]},
  {'path':'src/scenarios.js','primary':False,'purpose':'Inspectable reusable sensitivity-model equations','dependencies':[],'source_dependencies':[]}
 ],
 'standalone_html_sha256':hashlib.sha256(result.encode()).hexdigest(),
 'validation':'See qa-results.json after verification.'
}
(ROOT/'artifact-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(f'Built {ROOT / "index.html"} ({len(result.encode()):,} bytes)')

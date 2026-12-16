"""WHICH STEPS FOLLOW EACH INPUT, across the worked examples at the commits widgets/examples.json pins (docs/audits/
which-steps-follow-an-input.md). Reads each example's checkout beside this repository; prints the inputs, the steps that
follow them directly or further on, and how many kinds of input each step follows.
python3 -I scripts/audit-steps-after-inputs.py"""
import gzip,json,subprocess,collections,sys,os
FW=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EX=json.load(open(f'{FW}/widgets/examples.json'));L=EX if isinstance(EX,list) else EX['examples']
cls={w['nodeType']:w for w in json.load(open(f'{FW}/widgets/classification.json'))['widgets']}
rows=[];missing=[]
for e in L:
  repo=(e.get('repository') or {}) if isinstance(e.get('repository'),dict) else {}
  url=e.get('repository') if isinstance(e.get('repository'),str) else repo.get('url','')
  name=(url or '').rstrip('/').split('/')[-1].removesuffix('.git')
  path=f'{FW}/../{name}'
  bundle=next((f.get('path') or f.get('name') for f in e.get('files',[]) if (f.get('path') or f.get('name','')).endswith('fieldwork-project.json.gz')),None)
  if not name or not os.path.isdir(path) or not bundle: missing.append((e['id'],name,bool(bundle)));continue
  b=subprocess.run(['git','-C',path,'show',f"{e['commit']}:{bundle}"],capture_output=True).stdout
  d=json.loads(gzip.decompress(b))
  for w in d['workflows']:
    doc=w['document'];nodes={n['id']:n['type'] for n in doc['nodes']}
    rows.append((e['id'].split(':')[-1],w['key'],nodes,[(x['from'],x['to']) for x in doc.get('edges',[])]))
print(len(rows),'workflows from',len({r[0] for r in rows}),'examples; not read:',missing)

inputs=collections.defaultdict(set)        # input type -> workflows
after=collections.defaultdict(lambda:collections.defaultdict(set))  # input -> step -> workflows
step_inputs=collections.defaultdict(set); step_examples=collections.defaultdict(set); step_wf=collections.defaultdict(set)
alltypes=collections.Counter()
for ex,key,nodes,edges in rows:
  wf=f'{ex}/{key}'
  into={t for _,t in edges}; out=collections.defaultdict(list)
  for a,b in edges: out[a].append(b)
  for t in nodes.values(): alltypes[t]+=1
  for nid,t in nodes.items():
    if nid in into: continue
    if not out[nid]: continue              # a lone node (a note, an unconnected step)
    inputs[t].add(wf)
    seen=set();stack=list(out[nid])
    while stack:
      x=stack.pop()
      if x in seen: continue
      seen.add(x);stack+=out[x]
    for x in seen:
      s=nodes.get(x)
      if s is None: continue
      after[t][s].add(wf);step_inputs[s].add(t);step_examples[s].add(ex);step_wf[s].add(wf)
isout=lambda t:t.endswith('_output')
print('INPUTS (start of a chain):',len(inputs))
for t,w in sorted(inputs.items(),key=lambda x:-len(x[1])):
  ex={x.split('/')[0] for x in w}
  top=sorted(((len(v),s) for s,v in after[t].items() if not isout(s)),reverse=True)[:6]
  print(f'  {t:32} {len(w):3} wf {len(ex):2} ex | '+', '.join(f'{s} {n}' for n,s in top))
steps=[s for s in step_inputs if not isout(s) and s not in inputs]
print('\nPROCESS STEPS by how many kinds of input they follow:')
for s in sorted(steps,key=lambda s:(-len(step_inputs[s]),-len(step_examples[s]))):
  print(f'  {s:32} after {len(step_inputs[s]):2} inputs, in {len(step_examples[s]):2} examples, {len(step_wf[s]):3} wf')
both=[s for s in step_inputs if s in inputs and not isout(s)]
print('\nBOTH AN INPUT AND A STEP:',both)
print('\nOUTPUTS:',{s:len(step_inputs[s]) for s in step_inputs if isout(s)})

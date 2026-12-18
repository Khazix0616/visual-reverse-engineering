"""Read a pinned preview catalog, restore exact authorized packs and verify their members."""
from pathlib import Path
import argparse,hashlib,json,os,re,tempfile,zipfile,shutil
from recover import require,download,pathcheck,digest,safe
ROOT=Path(__file__).resolve().parent
def index():
 data=json.loads((ROOT/'catalog.json').read_text(encoding='utf8'))
 require(data['repository']=='Khazix0616/visual-reverse-engineering','repository')
 return data
def resolve(query):
 q=query.lower().strip();has=lambda r:bool(re.search(r,q))
 data=index()
 if q in data['examples']:return data['examples'][q]
 if has('变形|形变|翻卷|shader|塑料|deform|gpu|飘动'):raise ValueError('FABRIC_CAPABILITY_UNAVAILABLE')
 if has('文字|字体|标题|标语|轮换|数字|排版|typography|slogan'):raise ValueError('Typography is outside this preview. Background selection refused.')
 s12=has('2022|s12');s13=has('2023|s13')
 require(s12!=s13,'Specify S12 fabric or S13 lighting explicitly. Spatial S15 is not included.')
 if s12:
  require(has('布|织物|fabric|粒子|particle'),'Specify material')
  require(not has('纯金|金色布|gold only'),'Gold-only fabric unavailable')
  variant=next((v for r,v in [('蓝白金|blue.white.gold','blue-white-gold'),('黑金|black.gold','black-gold'),('蓝金|blue.gold','blue-gold'),('金红|gold.red','gold-red'),('白蔚蓝|white.azure','white-azure'),('蓝白|blue.white','blue-white'),('白|white','white'),('蓝|blue','blue')] if has(r)),'black')
  if has('粒子|particle'):variant+='-particles'
  elif has('染光|atmosphere') and variant in ['blue','black','white']:variant='atmosphere-'+variant
  key='s12-'+variant
 else:
  require(has('光|照明|背景|light|ember|余烬'),'Specify lighting')
  require(not (has('静态|static') and has('动态|dynamic')),'Choose one mode')
  color=next((v for r,v in [('金银|gold.silver','gold-silver'),('蓝金|blue.gold','blue-gold'),('金|gold','gold'),('琥珀|amber','amber'),('青|cyan','cyan'),('紫|purple','purple'),('蓝|blue','blue'),('银|silver','silver')] if has(r)),'red')
  if has('余烬|ember|particles|粒子'):mode='combined'
  elif has('动态|dynamic'):mode='dynamic'
  elif has('静态|static'):mode='static'
  else:raise ValueError('Specify static or dynamic lighting')
  key='s13-'+mode+'-'+color
 require(key in data['examples'],'Preset outside the preview')
 return data['examples'][key]
def verify(base,pack):
 pathcheck(base)
 for name,m in pack['files'].items():
  safe(name);p=pathcheck(base/name)
  require(p.is_file() and p.stat().st_size==m['bytes'] and digest(p)==m['sha256'],'invalid '+name)
def restore(pack_id,target,cache,offline=None):
 data=index();pack=data['packs'][pack_id];h=pack['sha256']
 require(re.fullmatch('[0-9a-f]{64}',h) and pack['license']=='CC-BY-4.0','metadata')
 root=pathcheck(target/pack_id)
 if root.exists():verify(root,pack);return 'verified existing tree'
 pathcheck(cache);cache.mkdir(exist_ok=True,parents=True);obj=pathcheck(cache/h)
 if not obj.exists():
  with tempfile.TemporaryDirectory(dir=cache) as t:
   tmp=Path(t)/'payload'
   if offline:shutil.copyfile(pathcheck(offline/(pack_id+'.zip')),tmp)
   else:download('https://github.com/'+data['repository']+'/releases/download/'+data['tag']+'/'+pack_id+'.zip',tmp,pack['bytes'])
   require(tmp.stat().st_size==pack['bytes'] and digest(tmp)==h,'archive verification failed')
   os.link(tmp,obj)
 require(obj.stat().st_size==pack['bytes'] and digest(obj)==h,'cache corrupt')
 root.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(dir=root.parent) as t:
  dest=Path(t)/'tree';dest.mkdir()
  with zipfile.ZipFile(obj) as z:
   require(sorted(z.namelist())==sorted(pack['files']),'wrong archive members')
   for info in z.infolist():
    name=info.filename;safe(name)
    require(info.file_size==pack['files'][name]['bytes'] and (info.external_attr>>28)!=10,'invalid member')
    p=dest/name;p.parent.mkdir(parents=True,exist_ok=True)
    with z.open(info) as src,p.open('xb') as dst:shutil.copyfileobj(src,dst)
  verify(dest,pack);require(not root.exists(),'destination occupied');dest.rename(root)
 return 'verified restore'
def main():
 p=argparse.ArgumentParser()
 p.add_argument('action',choices=['list','route','fetch','verify','doctor'])
 p.add_argument('query',nargs='?',default='')
 p.add_argument('--target',type=Path,default=Path('assets'))
 p.add_argument('--cache',type=Path,default=Path('.vpi-cache'))
 p.add_argument('--offline',type=Path)
 a=p.parse_args();d=index()
 if a.action=='list':print('\n'.join(d['examples']));return
 if a.action=='doctor':
  for f,h in d['code'].items():safe(f);require(digest(pathcheck(ROOT/f))==h,'code changed '+f)
  print(json.dumps(dict(code='verified',tools={n:bool(shutil.which(n)) for n in ['node','ffmpeg','ffprobe']},edge=bool(os.getenv('VISUAL_EDGE_EXE')),playwright=bool(os.getenv('PLAYWRIGHT_ENTRY')))));return
 if a.action=='route':print(json.dumps(resolve(a.query),indent=2));return
 packs=[a.query] if a.query in d['packs'] else list(d['packs']) if a.query=='all' else [resolve(a.query)['pack']]
 for key in packs:
  if a.action=='fetch':print(key,restore(key,a.target,a.cache,a.offline))
  else:verify(a.target/key,d['packs'][key]);print(key,'verified')
if __name__=='__main__':
 try:main()
 except (ValueError,OSError,KeyError,zipfile.BadZipFile) as e:raise SystemExit(str(e))

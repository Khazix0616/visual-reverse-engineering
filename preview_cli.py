"""Read a pinned preview catalog, restore exact authorized packs and verify their members."""
from pathlib import Path
import argparse,hashlib,json,os,re,tempfile,zipfile,shutil
from recover import require,download,pathcheck,digest,safe
ROOT=Path(__file__).resolve().parent
def index():
 data=json.loads((ROOT/'catalog.json').read_text(encoding='utf8'))
 require(data['repository']=='Khazix0616/visual-reverse-engineering','repository')
 return data
def choose(q,catalog):
 s=q.lower().strip()
 if re.fullmatch(r'(?:采用)?s13黑底暖金静态光场',s):return 's13-static-gold'
 if s in catalog:return s
 is12=bool(re.search('s12|2022',s));is13=bool(re.search('s13|2023',s))
 if is12==is13:raise ValueError('指定一个系列')
 if re.search('不要|禁止|除了|换成|排除|无粒子|without|no |不要|不含|而非|或|还是|非静态|动态布|动态织|变形|3d|翻卷|物理|shader|飘|模拟|形变|视频布',s):raise ValueError('请拆分复合限制并指定已登记的精确 ID')
 colors=dict(蓝='blue',白='white',黑='black',金='gold',银='silver',红='red',紫='purple',青='cyan',琥珀='amber',蔚蓝='azure')
 pat='|'.join(sorted([*colors,*colors.values()],key=len,reverse=True))
 t=s.replace('暖金','金').replace('金色','金').replace('蔚蓝色','蔚蓝')
 tokens=re.findall(pat,t)
 rest=re.sub(pat,'',t)
 common=r's12|2022|布料|布面|布|织物|布面|静态|背景|粒子|叠层|染光|氛围|色|版|fabric|static|cloth|atmospheric|particles?|atmosphere|overlay' if is12 else r's13|2023|静态|静帧|动态|环境|光场|光照|照明|余烬|粒子|合成|光|背景|色|版|static|dynamic|light(?:ing)?|embers?|particles?|combined'
 if re.sub(common+r'|[\s\-_]','',rest):raise ValueError('条件未识别，请指定已登记的精确 ID')
 if is12 and not re.search('布|织物|fabric|cloth|粒子|particle',s):raise ValueError('指定布面或独立粒子')
 if is13 and not re.search('光|照明|余烬|粒子|light|ember|particle',s):raise ValueError('指定光场或余烬')
 if not tokens:raise ValueError('请明确颜色')
 variant='-'.join(colors.get(t,t) for t in tokens)
 particles=re.search('粒子|particle|余烬|ember|combined',s)
 static=re.search('静态|静帧|static',s)
 if is12:
  ambient=re.search('染光|氛围|atmosphere|atmospheric',s)
  if re.search('overlay|叠层',s) and not particles:raise ValueError('请明确粒子层')
  if particles and (ambient or static):raise ValueError('粒子和静态布面分开选')
  key='s12-'+('atmosphere-' if ambient else '')+variant+('-particles' if particles else '')
 else:
  dynamic=re.search('动态|dynamic',s)
  if static and (particles or dynamic) or not (particles or dynamic or static):raise ValueError('指定静态、动态或余烬合成')
  key='s13-'+('combined' if particles else 'dynamic' if dynamic else 'static')+'-'+variant
 if key not in catalog:raise ValueError('颜色与模式未登记，拒绝自动代替')
 return key


def resolve(query):
 items=index()['examples']
 return items[choose(query,items)]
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
   else:
    require(re.fullmatch(r'v[0-9.]+-preview[.][0-9]+',pack.get('tag','')),'Unexpected pack tag')
    download('https://github.com/'+data['repository']+'/releases/download/'+pack['tag']+'/'+pack_id+'.zip',tmp,pack['bytes'])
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
 p.add_argument('action',choices=['reverse','list','route','fetch','verify','doctor'])
 p.add_argument('query',nargs='?',default='')
 p.add_argument('--target',type=Path,default=Path('assets'))
 p.add_argument('--cache',type=Path,default=Path('.vpi-cache'))
 p.add_argument('--offline',type=Path)
 a=p.parse_args();d=index()
 if a.action=='reverse':
  require(Path(a.query).is_file(),'Choose a local gallery image or original pack member')
  h=digest(pathcheck(Path(a.query)))
  ids=[x for x in d['examples'].values() if x['preview_sha256']==h or any(d['packs'][x['pack']]['files'][n]['sha256']==h for n in x['files'])]
  require(ids,'Unknown bytes. Use an original gallery file or a verified member.')
  print(json.dumps(ids,indent=2));return
 if a.action=='list':print('\n'.join(d['examples']));return
 if a.action=='doctor':
  for f,h in d['code'].items():safe(f);require(digest(pathcheck(ROOT/f))==h,'code changed '+f)
  print(json.dumps(dict(code='verified',tools={n:bool(shutil.which(n)) for n in ['node','ffmpeg','ffprobe']},edge=Path(os.getenv('VISUAL_EDGE_EXE','')).is_file(),playwright=Path(os.getenv('PLAYWRIGHT_ENTRY','')).is_file())));return
 if a.action=='route':print(json.dumps(resolve(a.query),indent=2));return
 packs=[a.query] if a.query in d['packs'] else list(d['packs']) if a.query=='all' else [resolve(a.query)['pack']]
 for key in packs:
  if a.action=='fetch':print(key,restore(key,a.target,a.cache,a.offline))
  else:verify(a.target/key,d['packs'][key]);print(key,'verified')
if __name__=='__main__':
 try:main()
 except (ValueError,OSError,KeyError,zipfile.BadZipFile) as e:raise SystemExit(str(e))

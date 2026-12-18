"""Restore exact GitHub release objects or local rehearsal bytes to a clean directory."""
from pathlib import Path
import os,hashlib,re,sys,json,urllib.request,urllib.parse,tempfile,shutil,stat
def require(ok,reason):
 if not ok:raise ValueError(reason)
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def pathcheck(p):
 p=p.absolute()
 for t in [p,*p.parents]:
  if os.path.lexists(t):
   s=t.lstat();require(not stat.S_ISLNK(s.st_mode) and not getattr(s,'st_file_attributes',0)&1024,'unsafe link')
 return p
def child(p,key):
 require(re.fullmatch('[a-f0-9]{64}',key),'object id')
 return pathcheck(p/key)
def safe(s):
 require(isinstance(s,str) and s and len(s)<512,'name')
 for part in s.split('/'):
  require(re.fullmatch(r'[\w .()+-]+',part) and not part.endswith(('.',' ')) and not re.match(r'(?i)^(con|prn|aux|nul|com\d|lpt\d)(\.|$)',part),'unsafe path')
 return s.casefold()
def download(url,dest,n):
 u=urllib.parse.urlsplit(url)
 require(u.scheme=='https' and u.netloc=='github.com' and re.fullmatch(r'/[\w.-]+/[\w.-]+/releases/download/[\w.-]+/[\w.-]+',u.path) and not(u.fragment or u.query),'release link')
 class OnlyRelease(urllib.request.HTTPRedirectHandler):
  def redirect_request(self,req,fp,code,msg,headers,newurl):
   t=urllib.parse.urlsplit(newurl);require(t.scheme=='https' and t.netloc in ['release-assets.githubusercontent.com','objects.githubusercontent.com'],'redirect')
   return super().redirect_request(req,fp,code,msg,headers,newurl)
 with urllib.request.build_opener(OnlyRelease).open(url,timeout=45) as src,dest.open('xb') as dst:
  while b:=src.read(1048576):
   n-=len(b);require(n>=0,'oversize');dst.write(b)
  require(n==0,'truncated')
def restore(lock,commitment,pool,cache,target):
 require(digest(lock)==commitment,'untrusted lock')
 m=json.loads(lock.read_text('utf8'));public=pool=='github'
 require(m['mode']==('public' if public else 'local') and m['files'],'scope')
 if public:require(re.fullmatch('[0-9a-f]{40}',m['commit']),'commit')
 pathcheck(target);pathcheck(cache);cache.mkdir(parents=True,exist_ok=True)
 require(not target.exists(),'target occupied')
 names=set();staged=[];stats={'hits':0,'restored':0}
 for row in m['files']:
  name=safe(row['path']);require(name not in names,'collision');names.add(name)
  if public:require(row['rights']=='APPROVED' and row['notice'],'license')
  h=row['sha256'];obj=child(cache,h);size=row['bytes']
  require(type(size)==int and 0<=size<=2147483648,'size')
  if obj.exists():stats['hits']+=1
  else:
   with tempfile.TemporaryDirectory(dir=cache) as td:
    tmp=Path(td)/'object'
    if public:download(row['url'],tmp,size)
    else:shutil.copyfile(child(Path(pool),h),tmp)
    require(tmp.stat().st_size==size and digest(tmp)==h,'hash');os.link(tmp,obj)
   stats['restored']+=1
  require(obj.stat().st_size==size and digest(obj)==h,'corrupt cache')
  staged.append((row['path'],obj,h))
 target.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(dir=target.parent) as td:
  tmp=Path(td)/'tree';tmp.mkdir()
  for k,obj,h in staged:
   dst=tmp/k;dst.parent.mkdir(parents=True,exist_ok=True)
   with obj.open('rb') as source,dst.open('xb') as dest:shutil.copyfileobj(source,dest)
   require(digest(dst)==h,'changed')
  require(not target.exists(),'occupied');tmp.rename(target)
 return stats
if __name__=='__main__':
 lock,commitment,pool,cache,target=sys.argv[1:]
 print(json.dumps(restore(Path(lock),commitment,pool,Path(cache),Path(target))))

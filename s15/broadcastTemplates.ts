/** MIT. Original broadcast graphics adapter. One createIdentity clock, no extra RAF.
 * This is an editable graphics surface, not Vizrt / Barracks / SDI / NDI / game API.
 */
import {createIdentity,type IdentityOptions,type MotionState} from './identityEngine'
import {identityTokens as tokens} from './designTokens'
export const broadcastKinds=['lower-third','player','matchup','score','champion','banner','title','transition'] as const
export type BroadcastKind=typeof broadcastKinds[number]
export type BroadcastData={title:string;subtitle:string;event:string;left:string;right:string;leftScore:number;rightScore:number;name:string;role:string;stat:string;championLabel?:string;image?:string}
export const defaultBroadcastData:BroadcastData={title:'THE NEXT CHAPTER',subtitle:'Independent ideas. Lasting impact.',event:'ATLAS / INVITATIONAL 26',left:'NORTH',right:'SOUTH',leftScore:2,rightScore:1,name:'ALEX RIVERA',role:'DESIGN / CAPTAIN',stat:'ROUND 03 · SERIES 05'}
export type BroadcastOptions={kind:BroadcastKind;data:BroadcastData;identity:Partial<IdentityOptions>}
type Scene={kind:BroadcastKind;data:BroadcastData}
type Cue={at:number;from:Scene;to:Scene;initialCover:number}
const clamp=(x:number)=>Math.max(0,Math.min(1,x)),smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x)}
const css=`.s15b-overlay{position:absolute;inset:0;z-index:4;color:${tokens.colors.ink};padding:5%;font-family:${tokens.utilityFont};pointer-events:none;display:flex;flex-direction:column;justify-content:center}.s15b-overlay *{box-sizing:border-box}.s15b-event{font-size:clamp(8px,1.3cqw,18px);letter-spacing:.14em;text-transform:uppercase}.s15b-content{display:flex;flex-direction:column;gap:2cqw;width:100%;min-width:0}.s15b-title{font:400 clamp(24px,9cqw,130px)/.9 ${tokens.displayFont};text-transform:uppercase;margin:0;overflow-wrap:anywhere;max-width:100%}.s15b-subtitle{font-size:clamp(10px,2cqw,25px);line-height:1.3;overflow-wrap:anywhere}.s15b-rule{height:2px;width:12%;background:${tokens.colors.goldEdge}}.s15b-teams{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:3cqw;align-items:center}.s15b-team{font:400 clamp(18px,7.5cqw,110px)/1 ${tokens.displayFont};text-transform:uppercase;overflow-wrap:anywhere}.s15b-team:last-child{text-align:right}.s15b-score{font:400 8cqw/1 ${tokens.displayFont};color:${tokens.colors.goldEdge};white-space:nowrap}.s15b-meta{font-size:clamp(9px,1.5cqw,20px);letter-spacing:.08em;overflow-wrap:anywhere}.s15b-image{position:absolute;right:0;bottom:0;width:50%;height:85%;object-fit:contain;object-position:bottom;z-index:-1}.s15b-cover{position:absolute;inset:0;z-index:6;background:${tokens.colors.goldEdge};pointer-events:none}.s15b-overlay[data-kind=lower-third]{justify-content:flex-end;padding-bottom:7%;background:linear-gradient(0deg,#07080af0,transparent 42%)}.s15b-overlay[data-kind=lower-third] .s15b-content{border-left:5px solid ${tokens.colors.gold};padding:2% 3%;gap:1cqw;width:80%;background:#101114e8}.s15b-overlay[data-kind=lower-third] .s15b-title{font-size:5cqw}.s15b-overlay[data-kind=player] .s15b-content,.s15b-overlay[data-kind=champion] .s15b-content{max-width:62%}.s15b-overlay[data-kind=player] .s15b-title,.s15b-overlay[data-kind=champion] .s15b-title{font-size:8cqw}.s15b-overlay[data-kind=score]{justify-content:flex-start}.s15b-overlay[data-kind=score] .s15b-content{gap:1cqw;border-bottom:1px solid ${tokens.colors.gold};padding:1cqw;background:#07080ae8}.s15b-overlay[data-kind=score] .s15b-team,.s15b-overlay[data-kind=score] .s15b-score{font-size:4cqw}.s15b-overlay[data-kind=score] .s15b-event{font-size:1cqw}.s15b-overlay[data-kind=banner]{justify-content:flex-end}.s15b-overlay[data-kind=banner] .s15b-content{flex-direction:row;align-items:center;border-top:2px solid ${tokens.colors.gold};padding:2%;background:#07080af0}.s15b-overlay[data-kind=banner] .s15b-title{font-size:4cqw}.s15b-overlay[data-kind=banner] .s15b-event{max-width:25%}.s15b-overlay[data-kind=transition]{align-items:center;text-align:center}.s15b-overlay[data-kind=transition] .s15b-rule{align-self:center}.s15b-overlay[data-portrait=true] .s15b-teams{grid-template-columns:1fr;text-align:left}.s15b-overlay[data-portrait=true] .s15b-team:last-child{text-align:left}.s15b-overlay[data-portrait=true] .s15b-team,.s15b-overlay[data-portrait=true] .s15b-score{font-size:12cqw}.s15b-overlay[data-portrait=true] .s15b-title{font-size:12cqw}.s15b-overlay[data-portrait=true][data-kind=banner] .s15b-content{flex-direction:column;align-items:flex-start}.s15b-overlay[data-portrait=true][data-kind=banner] .s15b-event{max-width:100%}`
const championCSS = `
.s15b-overlay[data-kind=champion]{justify-content:flex-end;padding-bottom:8%}
.s15b-overlay[data-kind=champion] .s15b-content{max-width:76%;gap:1.2cqw}
.s15b-overlay[data-kind=champion] .s15b-title{font-size:clamp(24px,10cqw,156px)}
.s15b-winner-label{font-weight:bold;font-size:clamp(12px,2.2cqw,32px);letter-spacing:.12em;text-transform:uppercase;color:${tokens.colors.goldEdge};overflow-wrap:anywhere}
.s15b-overlay[data-kind=champion][data-portrait=true] .s15b-content{max-width:96%}
.s15b-overlay[data-kind=champion][data-portrait=true] .s15b-title{font-size:13cqw}
`
export function createBroadcast(host:HTMLElement,partial:Partial<BroadcastOptions>={}){
 const checkedKind=(value:BroadcastKind):BroadcastKind=>{if(!broadcastKinds.includes(value))throw new RangeError('Unknown broadcast kind');return value}
 let scene:Scene={kind:checkedKind(partial.kind??'matchup'),data:{...defaultBroadcastData,...partial.data}},disposed=false
 let overlay:HTMLElement|null=null,cover:HTMLElement|null=null,lastKey='',cues:Cue[]=[],lastState:MotionState|null=null,coverValue=0
 function pick(time:number){let current=scene,coverage=0;for(const cue of cues){if(time<cue.at)break;const p=(time-cue.at)/tokens.broadcast.coverSeconds;current=p<.5?cue.from:cue.to;coverage=p<.5?cue.initialCover+(1-cue.initialCover)*smooth(p*2):1-smooth((p-.5)*2)}return {scene:current,coverage}}
 function node(tag:string,klass:string,text:string){const n=document.createElement(tag);n.className=klass;n.textContent=text;return n}
 function draw(s:MotionState){
  lastState=s;if(!overlay||!cover||disposed)return
  const reduced=runtime?.root.dataset.reduced==='true'
  const selected=pick(s.time),current=selected.scene,d=current.data
  const key=JSON.stringify(current);if(key!==lastKey){lastKey=key;overlay.replaceChildren();const content=node('div','s15b-content','');content.append(node('span','s15b-event',d.event),node('span','s15b-rule',''))
   if(current.kind==='champion'){
    content.append(node('span','s15b-winner-label',d.championLabel?.trim() || 'Champion'))
   }
   if(current.kind==='matchup'||current.kind==='score'){
    const teams=node('div','s15b-teams','');teams.append(node('span','s15b-team',d.left),node('span','s15b-score',`${Number.isFinite(d.leftScore)?d.leftScore:0} : ${Number.isFinite(d.rightScore)?d.rightScore:0}`),node('span','s15b-team',d.right));content.append(teams,node('span','s15b-meta',d.stat))
   }else{content.append(node('h3','s15b-title',['player','champion','lower-third'].includes(current.kind)?d.name:d.title),node('span','s15b-subtitle',['player','champion','lower-third'].includes(current.kind)?d.role:d.subtitle),node('span','s15b-meta',d.stat))}
   if(d.image&&['player','champion'].includes(current.kind)){const img=document.createElement('img');img.className='s15b-image';img.alt='';if(/^https?:/.test(d.image))img.crossOrigin='anonymous';img.onload=()=>{if(img.src.startsWith('data:'))return;try{const raster=document.createElement('canvas');raster.width=img.naturalWidth;raster.height=img.naturalHeight;raster.getContext('2d')!.drawImage(img,0,0);img.src=raster.toDataURL('image/png')}catch{img.dataset.exportStatus='external-image-not-embedded'}};img.src=d.image;overlay.append(img)}
   overlay.append(content)
  }
  overlay.dataset.kind=current.kind;overlay.dataset.portrait=String(host.clientWidth<host.clientHeight);overlay.dataset.compact=String(host.clientWidth<600)
  const entry=smooth(s.time/tokens.broadcast.enterSeconds),exit=smooth((s.duration-s.time)/tokens.broadcast.exitSeconds),reveal=reduced?1:Math.min(entry,exit)
  overlay.style.opacity=String(reveal);overlay.style.transform=`translateY(${(1-reveal)*5}%)`;overlay.style.clipPath=`inset(0 ${(1-reveal)*100}% 0 0)`
  coverValue=reduced?0:selected.coverage;cover.style.clipPath=`inset(0 ${100-coverValue*100}% 0 0)`
  overlay.dataset.cover=String(coverValue);overlay.dataset.time=String(s.time)
 }
 // Constructor may call onFrame synchronously before overlay is appended.
 let runtime:ReturnType<typeof createIdentity>|undefined
 runtime=createIdentity(host,{materialDuringWords:true,...partial.identity,title:'ORIGINAL BROADCAST',kicker:'',logo:'',metadata:'',onFrame:s=>{draw(s);partial.identity?.onFrame?.(s)}})
 runtime.root.querySelector<HTMLElement>('.s15a-title')!.style.visibility='hidden'
 for(const n of runtime.root.querySelectorAll<HTMLElement>('.s15a-kicker,.s15a-logo,.s15a-meta,.s15a-wipe'))n.style.display='none'
 const style=document.createElement('style');style.textContent=css+championCSS+`.s15b-overlay[data-compact=true][data-portrait=false] .s15b-team{font-size:4cqw}.s15b-overlay[data-compact=true][data-portrait=false] .s15b-score{font-size:6cqw}.s15b-overlay[data-compact=true][data-portrait=false] .s15b-content{gap:1.5cqw}.s15b-overlay[data-compact=true][data-portrait=false] .s15b-meta{font-size:2.5cqw}`;overlay=node('div','s15b-overlay','');overlay.setAttribute('aria-label','Original editable broadcast graphics');cover=node('div','s15b-cover','');cover.setAttribute('aria-hidden','true');runtime.root.append(style,overlay,cover);runtime.seek(1)
 return {
  root:runtime.root,play:runtime.play,pause:runtime.pause,seek:runtime.seek,exportFrame:runtime.exportFrame,
  getState(){return {...runtime!.getState(),broadcastKind:overlay?.dataset.kind,cover:coverValue,cues:cues.length}},
  update(next:Partial<BroadcastOptions>){if(disposed)return;scene={kind:checkedKind(next.kind??scene.kind),data:{...scene.data,...next.data}};cues=[];lastKey='';if(next.identity)runtime!.update(next.identity);else draw(lastState!)},
  transitionTo(kind:BroadcastKind,data:Partial<BroadcastData>={}){if(disposed)return;const at=runtime!.getState().time,from=pick(at).scene,to={kind:checkedKind(kind),data:{...from.data,...data}};cues=cues.filter(c=>c.at<at);cues.push({at,from,to,initialCover:coverValue});draw(lastState!)},
  dispose(){if(disposed)return;disposed=true;runtime!.dispose();overlay=null;cover=null;cues=[]},
 }
}
export type BroadcastRuntime=ReturnType<typeof createBroadcast>

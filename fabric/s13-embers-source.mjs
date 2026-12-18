/* Original deterministic emission/age/velocity-field reconstruction. No source pixels. */
export const EMBER_DEFAULTS={count:540,speed:1,depth:1,brightness:1,color:'#ff8a37',seed:23,route:'web',background:'#070202',width:1280,height:720,turbulence:1,emission:1,shutter:.055,clustering:.72,smoke:.65,focus:.9,aperture:.7};
const frac=x=>x-Math.floor(x),hash=(i,s)=>frac(Math.sin(i*127.1+s*311.7)*43758.5453);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,+x));
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
function lattice(i,s){let n=Math.imul(i|0,374761393)^Math.imul(s|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y,s){const a=Math.floor(x),b=Math.floor(y),u=smooth(frac(x)),v=smooth(frac(y));return mix(mix(lattice(a+b*157,s),lattice(a+1+b*157,s),u),mix(lattice(a+(b+1)*157,s),lattice(a+1+(b+1)*157,s),u),v);}
function fbm(x,y,s){let n=0,w=.55;for(let k=0;k<4;k++){n+=noise(x,y,s+k)*w;x=x*2.03+13.1;y=y*2.01-7.3;w*=.5;}return n;}
function field(x,y,t,s){const e=.015,p=(x,y)=>fbm(x*2+t*.09,y*2-t*.06,s);return {x:(p(x,y+e)-p(x,y-e))/(2*e),y:-(p(x+e,y)-p(x-e,y))/(2*e)};}
export class EmberField{
 constructor(canvas,input={}){this.canvas=canvas;this.dead=false;this.running=false;this.raf=0;this.reduced=false;this.set(input);}
 set(input={}){this.p={...EMBER_DEFAULTS,...this.p,...input};const p=this.p;for(const k of ['count','speed','depth','brightness','turbulence','emission','shutter','seed','width','height','clustering','smoke','focus','aperture'])if(!Number.isFinite(+p[k]))throw new Error('Nonfinite ember parameter');p.clustering=clamp(p.clustering,0,1);p.smoke=clamp(p.smoke,0,2);p.focus=clamp(p.focus,.2,2);p.aperture=clamp(p.aperture,0,3);p.count=clamp(p.count,0,5000);p.speed=clamp(p.speed,0,4);p.depth=clamp(p.depth,0,2);p.brightness=clamp(p.brightness,0,3);p.width=clamp(p.width,240,4096);p.height=clamp(p.height,240,4096);p.emission=clamp(p.emission,0,2);p.shutter=clamp(p.shutter,0,.1);p.turbulence=clamp(p.turbulence,0,3);if(!/^#[a-f\d]{6}$/i.test(p.background))throw new Error('Use #rrggbb background');if(!/^#[a-f\d]{6}$/i.test(p.color))throw new Error('Use #rrggbb ember color');this.canvas.width=p.width;this.canvas.height=p.height;this.time=this.time||0;return this.seek(this.time);}
 particle(i,t){
  const p=this.p,s=p.seed;if(this.randomSeed!==s){this.randomSeed=s;this.randomCache=[];}const values=this.randomCache[i]||(this.randomCache[i]=Array.from({length:23},(_,k)=>hash(i*19+k,s)));const rand=k=>values[k],life=2.1+rand(1)**.5*6.9,cycle=t*p.speed/life+rand(2),age=frac(cycle),birth=Math.floor(cycle),z=.2+rand(3)*1.8*p.depth;
  const cluster=Math.floor(rand(4)*4),centers=[[-.3,.88],[-.12,1.04],[.42,.9],[-.1,.35]],center=centers[cluster];
  const gaussian=(a,b)=>Math.sqrt(-2*Math.log(Math.max(.0001,a)))*Math.cos(2*Math.PI*b);
  const spread=.06+.06*rand(20),cx=center[0]+gaussian(rand(5),rand(6))*spread,cy=center[1]+gaussian(rand(7),rand(8))*spread;
  let px=mix(rand(9)*1.4-.2,cx,p.clustering),py=mix(rand(10)*1.5-.05,cy,p.clustering);
  const elapsed=age*life,bornAt=(birth-rand(2))*life,steps=p.route==='cinematic'?10:4,dt=elapsed/steps;
  const vx=.07+rand(11)*.13,vy=-.025-rand(12)*.07;let v={x:vx,y:vy};
  for(let k=0;k<steps;k++){const f=field(px,py,bornAt+k*dt,s);v={x:vx+f.x*.036*p.turbulence,y:vy+f.y*.03*p.turbulence};px+=v.x*dt;py+=v.y*dt;}
  const front=.55+z*.55,density=.35+.65*fbm(px*3,py*3+t*.08,s+40),envelope=smooth(Math.min(age*7,1))*smooth(Math.min((1-age)*5,1));
  const heat=.4+.6*rand(16),flicker=.82+.18*Math.sin(t*(2+rand(17)*3)+rand(18)*6.28);
  return {x:px*p.width,y:py*p.height,z,age,life,vx:v.x,vy:v.y,size:(rand(13)>.7?2.1+rand(13)**3*2.8:.3+rand(13)*.9)*front,alpha:envelope*density*flicker,angle:Math.atan2(v.y*p.height,v.x*p.width)+Math.sin(t*.7+rand(19)*6)*.18,hot:heat>.65&&age<.76,heat,shape:rand(21),defocus:Math.abs(z-p.focus)*p.aperture};
 }
 smokeFrame(t){
  const p=this.p,w=160,h=Math.round(w*p.height/p.width),c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),color=p.color.match(/../g).slice(1);
  const rgb=[parseInt(p.color.slice(1,3),16),parseInt(p.color.slice(3,5),16),parseInt(p.color.slice(5,7),16)];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,warp=fbm(u*2+t*.025,v*3-t*.035,p.seed+71);const d=fbm(u*5+warp*.8-t*.07,v*5+warp*.6+t*.045,p.seed+31),veil=fbm(u*2+t*.02,v*2,p.seed+90);const light=Math.exp(-((u-.25)**2/.2+(v-.5)**2/.65));const intensity=Math.max(0,d-.24)*p.smoke*light*(.45+veil)*.7;const i=(y*w+x)*4;img.data[i]=rgb[0]*intensity;img.data[i+1]=rgb[1]*intensity*.22;img.data[i+2]=rgb[2]*intensity*.18;img.data[i+3]=255;}
  ctx.putImageData(img,0,0);return c;
 }
 seek(t){
  if(this.dead)return;this.time=Math.max(0,+t||0);const p=this.p,x=this.canvas.getContext('2d'),cinematic=p.route==='cinematic',count=Math.floor(p.count*p.emission),sampleT=this.reduced?0:this.time;
  x.globalCompositeOperation='source-over';x.globalAlpha=1;x.fillStyle=p.background;x.fillRect(0,0,p.width,p.height);
  if(cinematic&&p.smoke){const tick=Math.floor(sampleT*8),key=[tick,p.seed,p.color,p.smoke,p.width,p.height].join(':');if(this.smokeKey!==key){this.smokePair=[this.smokeFrame(tick/8),this.smokeFrame((tick+1)/8)];this.smokeKey=key;}
   x.globalCompositeOperation='lighter';x.globalAlpha=1-frac(sampleT*8);x.drawImage(this.smokePair[0],0,0,p.width,p.height);x.globalAlpha=frac(sampleT*8);x.drawImage(this.smokePair[1],0,0,p.width,p.height);x.globalAlpha=1;}
  if(!this.glow||this.glowColor!==p.color){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff3c8');r.addColorStop(.16,p.color+'e0');r.addColorStop(.4,p.color+'45');r.addColorStop(1,p.color+'00');g.fillStyle=r;g.fillRect(0,0,64,64);this.glow=c;this.glowColor=p.color;}
  const arr=Array.from({length:count},(_,i)=>this.particle(i,sampleT)).sort((a,b)=>a.z-b.z);x.globalCompositeOperation='lighter';let visible=0;
  for(const a of arr){if(a.x<-40||a.y<-40||a.x>p.width+40||a.y>p.height+40)continue;visible++;
   const occlusion=cinematic?1-p.smoke*.18*fbm(a.x/p.width*5,a.y/p.height*5+sampleT*.04,p.seed+31):1,intensity=a.alpha*p.brightness*occlusion*(.7+2.8*a.heat**3);
   const velocity=Math.hypot(a.vx*p.width,a.vy*p.height),trail=Math.min(18,velocity*p.speed*p.shutter),blur=cinematic?a.defocus*a.defocus*2.8:0;
   x.save();x.translate(a.x,a.y);x.rotate(a.angle);
   if(cinematic){x.globalAlpha=Math.min(1,intensity*(.24+a.heat*.22));const gw=a.size*3+trail+blur*3,gh=a.size*2+blur*3;x.drawImage(this.glow,-gw/2,-gh/2,gw,gh);}
   // Defocused particles have no crisp identical core. Focused flakes are tapered, asymmetric shards.
   x.globalAlpha=Math.min(1,intensity/(1+blur*blur*.32));x.fillStyle=a.hot?'#ffe3a0':p.color;
   if(blur<1.6){const len=Math.max(a.size*1.4,trail),thick=Math.max(.35,a.size*.35);x.beginPath();x.moveTo(-len*.65,-thick*.4);x.lineTo(-len*.1,-thick*(.4+a.shape));x.lineTo(len*.5,0);x.lineTo(len*.1,thick*.65);x.lineTo(-len*.4,thick*.35);x.closePath();x.fill();}
   x.restore();
  }
  x.globalCompositeOperation='source-over';x.globalAlpha=1;this.stats={emitted:count,visible,route:p.route,time:sampleT,smoke:cinematic?p.smoke:0};return this.stats;
 }
 play(){if(this.dead||this.running||this.reduced)return;this.running=true;let prev=performance.now();const tick=n=>{if(!this.running||this.dead)return;this.seek(this.time+Math.min(.1,(n-prev)/1000));prev=n;this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);}
 pause(){this.running=false;cancelAnimationFrame(this.raf);}
 reducedMotion(v){this.reduced=!!v;if(v)this.pause();this.seek(this.time);}
 dispose(){this.pause();this.dead=true;this.smokePair=null;this.glow=null;this.randomCache=[];}
}

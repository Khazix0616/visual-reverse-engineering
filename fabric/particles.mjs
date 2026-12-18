/** MIT. Transparent Fabric adapter over the project's original S13 v2 sampler.
 * 2.5D layered flakes; not a recovered 3D simulation. No source image pixels.
 */
import {EmberField} from './s13-embers-source.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const PARTICLE_PRESETS={
 black:{count:178,brightness:1.59,color:'#f6c768',accent:'#ac511b',accentRatio:.04,ash:false,seed:37},
 blue:{count:178,brightness:1.64,color:'#f8d183',accent:'#8c3029',accentRatio:.13,ash:false,seed:37},
 white:{count:81,brightness:.60,color:'#282c30',accent:'#42454a',accentRatio:.20,ash:true,seed:43},
 gold:{count:165,brightness:1.69,color:'#ffe2a5',accent:'#862c24',accentRatio:.12,ash:false,seed:37}
};
export const DENSITY_LEVELS={
 low:{countScale:.72,emission:1,glow:.68,haloSize:29,coreGain:1.05,brightRatio:.18},
 balanced:{countScale:1,emission:1.03,glow:1.02,haloSize:33,coreGain:1.21,brightRatio:.245},
 cinematic:{countScale:1.28,emission:1.04,glow:1.16,haloSize:35,coreGain:1.28,brightRatio:.28}
};
export function particlePreset(variant='black',densityLevel='balanced'){
 const base=variant.split('-')[0];if(!PARTICLE_PRESETS[base])throw Error('Unknown particle base '+base);
 const level=DENSITY_LEVELS[densityLevel];if(!level)throw Error('Unknown density level '+densityLevel);
 const particleVariant=variant.replace(/-particles$/,'').replace(/^blue-white$/,'blue-white-gold');
 const seedByVariant={blue:110,'black-gold':61,'gold-red':118,'blue-white-gold':86,'blue-gold':69,'white-azure':59};
 const seed=seedByVariant[particleVariant]??PARTICLE_PRESETS[base].seed;
 return {...PARTICLE_PRESETS[base],...level,particleVariant,seed,count:Math.round(PARTICLE_PRESETS[base].count*level.countScale),base,densityLevel,speed:.20,depth:1,focus:1.05,aperture:1.4,turbulence:.42,clustering:.12,smoke:0,shutter:.035,route:'cinematic',fadeIn:.12,fadeOut:.22,microSparkRatio:.22,bloomThreshold:.64,bloomSoftness:.72,farShare:.45,midShare:.40};
}
// Stable per-flake traits, independent of canvas size and draw order.
function trait(id,seed,salt){
 let bits=Math.imul(id+1,0x9e3779b1)^Math.imul(seed+salt,0x85ebca6b);
 bits=Math.imul(bits^(bits>>>16),0x7feb352d);
 return ((bits^(bits>>>15))>>>0)/4294967296;
}
function sprite(color,hot,ash,shape,blur,rim,p,heat,micro){
 const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.translate(48,48);
 // Local sprite bloom approximation; threshold is normalized heat, not HDR radiance.
 if(!ash){
  const warmth=clamp((heat-p.bloomThreshold)/(1-p.bloomThreshold),0,1);
  x.save();x.scale(1.08,blur>=1?.76:.92);
  const glow=x.createRadialGradient(-1,0,0,-1,0,p.haloSize);
  glow.addColorStop(0,color+'c8');glow.addColorStop(.16,color+'78');
  glow.addColorStop(p.bloomSoftness,color+'0e');glow.addColorStop(1,color+'00');
  x.globalAlpha=clamp(p.glow*(.22+.78*warmth),0,1);
  x.fillStyle=glow;x.fillRect(-44,-44,88,88);x.restore();
 }
 x.filter=blur>0?`blur(${blur}px)`:'none';
 const fill=rim&&!ash?x.createLinearGradient(-10,0,8,0):color;if(typeof fill!=='string'){fill.addColorStop(0,rim);fill.addColorStop(.55,color);fill.addColorStop(1,'#ffe4a4');}x.fillStyle=fill;
 x.beginPath();
 if(ash&&shape<.33){x.moveTo(-10,2);x.lineTo(-5,-2);x.lineTo(-2,-1);x.lineTo(1,-4);x.lineTo(7,-1);x.lineTo(2,-.5);x.lineTo(0,2);x.lineTo(-6,1);x.lineTo(-7,4);}
 else if(ash&&shape<.66){x.moveTo(-6,-2);x.lineTo(-2,-6);x.lineTo(5,-3);x.lineTo(7,2);x.lineTo(1,4);x.lineTo(-3,2);}
 else if(ash){x.moveTo(-8,-2);x.lineTo(-3,-4-shape*3);x.lineTo(1,-1);x.lineTo(7,-2);x.lineTo(5,3+shape*2);x.lineTo(-2,2);x.lineTo(-6,4);}
 else if(shape>.65){x.moveTo(-12,1);x.lineTo(-6,-1.6);x.lineTo(-4,-.6);x.lineTo(1,-3);x.lineTo(8,-1.1);x.lineTo(4,1);x.lineTo(-1,.7);x.lineTo(-5,2.3);}
 else if(shape>.32){x.moveTo(-12,0);x.lineTo(-3,-2);x.lineTo(9,-1);x.lineTo(2,1.4);x.lineTo(-8,2);}
 else{x.moveTo(-10,-1.2);x.lineTo(-3,-3.5-shape*1.2);x.lineTo(8,0);x.lineTo(2,2.2);x.lineTo(-7,1.4);}
 x.closePath();x.fill();
 if(hot&&!ash&&blur<1.4){x.globalAlpha=clamp(p.coreGain*.8,0,1);x.fillStyle='#fff1d5';x.beginPath();x.ellipse(0,0,micro?1.8:3.8,micro?.7:1.15,0,0,6.283);x.fill();x.globalAlpha=1;}
 return c;
}
export class FabricParticles extends EmberField{
 constructor(canvas,input={}){super(canvas,{...particlePreset(input.base||'black',input.densityLevel||'balanced'),...input});this.running=false;}
 set(input={}){if(input.densityLevel!==undefined)input={...particlePreset(input.particleVariant||input.base||this.p?.particleVariant||this.p?.base||'black',input.densityLevel),...input};if(input.count!==undefined && (!Number.isFinite(+input.count)||+input.count<0||+input.count>240))throw Error('Fabric particle budget is 0..240');for(const [k,lo,hi]of [['glow',0,2],['haloSize',20,40],['coreGain',0,2],['brightRatio',0,.5],['bloomThreshold',.1,.95],['bloomSoftness',.4,.9]])if(input[k]!==undefined&&(!Number.isFinite(+input[k])||input[k]<lo||input[k]>hi))throw Error('Invalid '+k);this.sprites?.clear();return super.set(input);}
 seek(time){
  if(this.dead)return;this.time=Math.max(0,Number(time)||0);const p=this.p,t=this.reduced?0:this.time,x=this.canvas.getContext('2d');
  x.clearRect(0,0,p.width,p.height);x.globalCompositeOperation='source-over';this.sprites??=new Map();
  const scale=p.width/1280,items=[];
  for(let i=0;i<Math.floor(p.count*p.emission);i++){
   const a=super.particle(i,t);a.id=i;
   const u=clamp((a.z-.2)/Math.max(.001,1.8*p.depth),0,1);
   a.z=(u<p.farShare?.28+u/p.farShare*.45:u<p.farShare+p.midShare?.9+(u-p.farShare)/p.midShare*.5:1.6+(u-p.farShare-p.midShare)/Math.max(.01,1-p.farShare-p.midShare)*.4)*(.45+.55*p.depth);
   const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},oldEnvelope=smooth(a.age*7)*smooth((1-a.age)*5),envelope=smooth(a.age/p.fadeIn)*smooth((1-a.age)/p.fadeOut);
   a.alpha*=envelope/Math.max(.000001,oldEnvelope);
   // Layered parallax relative to the quiet cloth. Stable IDs, no per-frame randomness.
   const layer=a.z<.8?'far':a.z<1.5?'mid':'near';a.layer=layer;
   a.phase=trait(i,p.seed,13)*Math.PI*2;
   const floatPhase=a.phase+t*p.speed*(.7+trait(i,p.seed,31));
   a.x+=scale*(5*a.z*Math.sin(floatPhase)+8*Math.sin(a.y/p.height*7));
   a.y+=scale*(8*a.z*Math.cos(floatPhase)+5*Math.sin(a.x/p.width*9));
   a.x+=(a.z-1)*Math.sin(t*.07+i)*7*scale;a.y+=(a.z-1)*Math.cos(t*.065+i)*4*scale;
   if(a.x<-40||a.y<-40||a.x>p.width+40||a.y>p.height+40)continue;items.push(a);
  }
  items.sort((a,b)=>a.z-b.z);const counts={far:0,mid:0,near:0};let visible=0,red=0;
  for(const a of items){
   const accent=a.shape<p.accentRatio,color=p.ash&&accent?p.accent:p.color,near=a.layer==='near';
   const blur=Math.max(0,Math.abs(a.z-p.focus)*p.aperture)*(p.ash&&near?2.2:1.25);
   const opacity=clamp(a.alpha*p.brightness*(p.ash?.72:(.30+.70*a.heat))*(near?.7:1),0,.85);
   if(opacity<.012)continue;
   const rank=trait(a.id,p.seed,7);
   const sizeFactor=rank<.60?.79+.39*rank:rank<.91?1.03+.48*(rank-.60):1.22+2.2*(rank-.91);
   const size=scale*(a.layer==='far'?.65:near?(p.ash?2.2:2.1):1.2)*(1.1+Math.pow(a.size,.8)*.7)*sizeFactor;
   const hot=a.heat>1-p.brightRatio*.6&&a.layer!=='near'&&a.age<.85,micro=a.shape<p.microSparkRatio,bucket=Math.round(blur*2)/2,heat=Math.round(a.heat*5)/5,key=[color,hot,p.ash,bucket,Math.floor(a.shape*3),accent,heat,micro].join(':');
   if(!this.sprites.has(key))this.sprites.set(key,sprite(color,hot,p.ash,(Math.floor(a.shape*3)+.5)/3,bucket,accent?p.accent:null,p,heat,micro));
   const aspect=.85+.32*trait(a.id,p.seed,23);
   const roll=a.phase+t*p.speed*(.6+trait(a.id,p.seed,41));
   const face=p.ash?.65+.46*Math.abs(Math.cos(roll)):.84+.18*Math.abs(Math.cos(roll));
   const spriteImage=this.sprites.get(key),sw=size*11*aspect,sh=size*(near?10:8)*face/aspect,speed=Math.hypot(a.vx*p.width,a.vy*p.height)*p.speed;
   const trail=Math.min(size*2.8,speed*p.shutter);
   x.save();x.translate(a.x,a.y);x.rotate(a.angle+Math.sin(roll)*(p.ash?1.1:.42));x.globalAlpha=opacity;
   x.drawImage(spriteImage,-(sw+trail)/2,-sh/2,sw+trail,sh);x.restore();counts[a.layer]++;visible++;if(accent)red++;
  }
  x.globalAlpha=1;this.stats={emitted:Math.floor(p.count*p.emission),visible,depthLayers:counts,accentParticles:red,time:t,base:p.base,densityLevel:p.densityLevel,glow:p.ash?0:p.glow,route:'transparent S13 sampler adapter / 2.5D'};return this.stats;
 }
 dispose(){super.dispose();this.sprites?.clear();this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);}
}

/** Owns only its canvas. The host retains content, scroll, router and typography. */
export function mountParticles(host,{variant='black',autoplay=true,...input}={}){
 const canvas=document.createElement('canvas');canvas.dataset.fabricParticles='';canvas.setAttribute('aria-hidden','true');Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'1'});host.append(canvas);
 const mq=matchMedia('(prefers-reduced-motion: reduce)');let active=autoplay,dead=false,visible=true;
 const field=new FabricParticles(canvas,{...particlePreset(variant,input.densityLevel||'balanced'),width:Math.max(240,Math.min(1920,Math.round(host.clientWidth*devicePixelRatio))),height:Math.max(240,Math.min(1200,Math.round(host.clientHeight*devicePixelRatio))),...input});
 const sync=()=>{field.reducedMotion(mq.matches);if(active&&visible&&!document.hidden&&!mq.matches)field.play();else field.pause();};
 const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting!==false;sync();});io.observe(host);
 const ro=new ResizeObserver(()=>{if(dead)return;field.set({width:Math.max(240,Math.min(1920,Math.round(host.clientWidth*devicePixelRatio))),height:Math.max(240,Math.min(1200,Math.round(host.clientHeight*devicePixelRatio)))});});ro.observe(host);
 mq.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
 return {canvas,field,seek:t=>{field.pause();active=false;return field.seek(t)},play(){active=true;sync()},pause(){active=false;sync()},update:options=>{if(dead)throw Error('Particles disposed');if(options.variant){variant=options.variant;field.set({...particlePreset(variant),...options});}else field.set(options);sync();return field.stats},dispose(){if(dead)return;dead=true;ro.disconnect();io.disconnect();mq.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);field.dispose();canvas.remove();}};
}

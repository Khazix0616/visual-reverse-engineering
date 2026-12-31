/** MIT. Original editable motion system. No Riot/BUCK assets or recovered code.
 * Integration: mount in an empty owned host; host retains routes/focus/scroll.
 * Dependency: three (materialRenderer); zero React or global CSS dependency. */
import { createPbrMaterial, materialPresets, type MaterialPreset } from './materialRenderer'

export type IdentityOptions = {
  title: string; logo: string; kicker: string; metadata: string; attribution?: string; preset: MaterialPreset
  roughness: number; exposure: number; blue: number; intensity: number; duration: number
  layout: 'split' | 'center'; reducedMotion: boolean; staticMode: boolean; forceFallback: boolean
  motionProfile: 'expressive' | 'native-paint'; geometry: 'ribbon' | 'facet-spire'; lightMotion: number; cameraMotion: number
  materialDuringWords: boolean
  pairAdjustments: Record<string,number>
  onFrame?: (state: MotionState) => void
}
export type MotionState = { time: number; duration: number; phase: 'word' | 'lockup' | 'handoff';
  word: number; reveal: number; tracking: number; stretch: number; maskCoverage: number; materialTime: number; playing: boolean }
export const defaultIdentity: IdentityOptions = { title: 'MAKE YOUR MARK', logo: 'ATLAS / 26', kicker: 'INDEPENDENT IDEAS. LASTING IMPACT.',
  metadata: 'RESEARCH / DESIGN / MOTION', attribution: 'ORIGINAL / ATLAS', preset: 'warm-metal', roughness: .28, exposure: .8, blue: .12,
  intensity: 1, duration: 8, layout: 'split', reducedMotion: false, staticMode: false, forceFallback: false,
  motionProfile:'expressive',geometry:'facet-spire',lightMotion:1,cameraMotion:1,materialDuringWords:false,pairAdjustments:{} }
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(n) ? n : a))
// Match update's established numeric domain before any DOM or renderer ownership.
function normalizeIdentityOptions(options: IdentityOptions): IdentityOptions {
  if (typeof options.preset !== 'string' || !Object.hasOwn(materialPresets, options.preset)) {
    throw new RangeError('Unsupported material preset: ' + String(options.preset))
  }
  return { ...options, duration: clamp(options.duration, .5, 60), intensity: clamp(options.intensity, 0, 1.5) }
}
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 4)
/** Original interpolation of observed clipped-paint tops (legacy99–108).
 * Coordinates normalized within source image after22px browser crop, height330.
 * A visible bound is not an unoccluded glyph position or recovered author spline. */
export const nativeYourPaint = [[0,.521212],[.0333,.521212],[.0667,.506061],[.1,.478788],[.1333,.445455],[.1667,.418182],[.2,.409091],[.2333,.40303],[.2667,.390909],[.3,.327273]] as const
/** MEASURED legacy cycle93–182 elapsed PTS, not nominal frame-count fractions.
 * This opt-in profile describes that recorded cycle only; other cycles include page scroll. */
export const nativeLegacyTiming = { cycle:3.033367, your:.216700, lastYour:.516734, legacy:.550067, lockup:.883400 } as const
export function sampleNativePaint(progress:number) {
 const t=clamp(progress)*.3
 for(let i=1;i<nativeYourPaint.length;i++){const a=nativeYourPaint[i-1],b=nativeYourPaint[i];if(t<=b[0])return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
 return nativeYourPaint.at(-1)![1]
}
export function sampleMotion(time: number, duration = 8, reduced = false, intensity = 1, profile: IdentityOptions['motionProfile'] = 'expressive'): MotionState {
  duration = clamp(duration, .5, 60); intensity = clamp(intensity, 0, 1.5)
  const t = clamp(time, 0, duration), local = t / duration
  const native=profile==='native-paint', recordedTime=local*nativeLegacyTiming.cycle+1e-9
  // Count-based shares and quartic wipe remain the original expressive candidate.
  // Native mode uses measured VFR events; frames118→119 show a cut, no gold panel.
  const word = native ? recordedTime < nativeLegacyTiming.your ? 0 : recordedTime < nativeLegacyTiming.legacy ? 1 : 2 : local < 6/90 ? 0 : local < 16/90 ? 1 : 2
  const start = word === 0 ? 0 : word === 1 ? 6/90 : 16/90
  // The recorded first word frames already show type; do not add a hidden-to-visible stagger.
  const p = native ? 1 : clamp((local - start) / .065)
  const ending = native ? recordedTime >= nativeLegacyTiming.lockup : local >= 26/90
  const hand = local >= .26 && local <= .318 ? (local - .26) / .058 : -1
  const maskCoverage = reduced || native ? 0 : hand >= 0 ? hand < .45 ? ease(hand/.45) : hand < .55 ? 1 : 1-ease((hand-.55)/.45) : 0
  return { time: t, duration, phase: reduced || ending ? 'lockup' : maskCoverage > .98 ? 'handoff' : 'word', word,
    reveal: reduced || ending ? 1 : ease(p), tracking: reduced || ending ? 0 : (1-ease(p)) * .16 * intensity,
    stretch: reduced || ending ? 1 : 1+(1-ease(p)) * 1.8 * intensity, maskCoverage,
    materialTime: reduced ? 0 : t, playing: false }
}

const css = `.s15a-root{width:100%;height:100%;position:relative;isolation:isolate;overflow:hidden;background:#07080a;color:#eeeae0;container-type:inline-size;font-family:Arial,sans-serif}.s15a-root *{box-sizing:border-box}.s15a-material,.s15a-fallback,.s15a-veil,.s15a-wipe{position:absolute;inset:0;width:100%;height:100%}.s15a-material{display:block}.s15a-fallback{background:linear-gradient(140deg,#07080a 15%,#252421 36%,#776445 36.4%,#101111 38%,#08090b 50%,#373536 66%,#ad9364 66.5%,#0c0d10 68%);opacity:.8}.s15a-veil{background:linear-gradient(90deg,#07080ae8,transparent 65%);pointer-events:none}.s15a-kicker,.s15a-logo,.s15a-meta{position:absolute;z-index:3;font:500 clamp(8px,1.15cqw,15px)/1.3 Arial,sans-serif;letter-spacing:.14em}.s15a-kicker{top:5%;left:5%;max-width:67%;overflow-wrap:anywhere}.s15a-logo{right:5%;top:5%;font-weight:700;max-width:25%;text-align:right;overflow-wrap:anywhere}.s15a-meta{left:5%;right:5%;bottom:5%;border-top:1px solid #bbb6a640;padding-top:1.5%;display:flex;justify-content:space-between;gap:15px;overflow-wrap:anywhere}.s15a-title{position:absolute;inset:16% 5% 14%;margin:0;display:flex;flex-direction:column;justify-content:center;font-family:S15Anton,Impact,'Arial Narrow',sans-serif;font-weight:400;line-height:.86;text-transform:uppercase;pointer-events:none}.s15a-row{display:block;overflow:hidden;padding-bottom:.04em}.s15a-letters{display:inline-flex;white-space:pre;transform-origin:0 100%;max-width:none;will-change:transform}.s15a-glyph{display:inline-block;transform-origin:50% 100%}.s15a-title[data-lockup=false]{inset:17% 5% 12%}.s15a-wipe{z-index:5;background:#d1bc91;pointer-events:none;clip-path:inset(0 100% 0 0)}.s15a-root[data-layout=center] .s15a-title{align-items:center;text-align:center}.s15a-root[data-layout=center] .s15a-letters{transform-origin:50% 100%}.s15a-root[data-layout=center] .s15a-veil{background:linear-gradient(0deg,#07080a7a,transparent 65%)}.s15a-static .s15a-title{inset:16% 5% 14%}.s15a-root[data-portrait=true] .s15a-meta{font-size:9px;flex-direction:column;gap:4px}.s15a-root[data-portrait=true] .s15a-kicker{max-width:55%;font-size:9px}.s15a-root[data-portrait=true] .s15a-logo{font-size:10px}`

export function createIdentity(host: HTMLElement, partial: Partial<IdentityOptions> = {}) {
  let options = normalizeIdentityOptions({ ...defaultIdentity, ...partial }), disposed = false, playing = false, frameId = 0, time = 0, clock = 0, last = 0
  const root = document.createElement('section'); root.className = 's15a-root'; root.setAttribute('aria-label', 'Original identity motion')
  const style = document.createElement('style'); style.textContent = css; root.append(style)
  let canvas = document.createElement('canvas'); canvas.className = 's15a-material'; canvas.setAttribute('aria-hidden','true')
  const fallback = document.createElement('div'); fallback.className = 's15a-fallback'
  const veil = document.createElement('div'); veil.className = 's15a-veil'
  const kicker = document.createElement('span'); kicker.className = 's15a-kicker'
  const logo = document.createElement('span'); logo.className = 's15a-logo'
  const title = document.createElement('h2'); title.className = 's15a-title'
  const meta = document.createElement('div'); meta.className = 's15a-meta'
  const wipe = document.createElement('div'); wipe.className = 's15a-wipe'; wipe.setAttribute('aria-hidden','true')
  root.append(fallback, canvas, veil, kicker, logo, title, meta, wipe); host.append(root)
  let material: ReturnType<typeof createPbrMaterial> | null = null
  let rendererKind = 'fallback', pbrError = ''
  if (!options.forceFallback) try { material = createPbrMaterial(canvas); rendererKind = 'webgl-pbr' } catch (error) { pbrError = String(error) }
  canvas.hidden = !material; fallback.hidden = !!material
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  let rows: { element: HTMLSpanElement; letters: HTMLSpanElement; glyphs: HTMLSpanElement[] }[] = []
  const measure = document.createElement('canvas').getContext('2d')!
  let words: string[] = [], width = 1, height = 1
  const isReduced = () => options.reducedMotion || options.staticMode || motionQuery.matches
  function content() {
    const text = options.title.trim() || 'UNTITLED'
    // Word grouping stays bounded; arbitrary CJK and long tokens remain semantic text.
    let tokens = text.split(/\s+/)
    if (tokens.length===1 && /[\u3400-\u9fff]/.test(text) && Array.from(text).length>8) {
      const glyphs=Array.from(text),count=Math.ceil(glyphs.length/3)
      tokens=[glyphs.slice(0,count).join(''),glyphs.slice(count,count*2).join(''),glyphs.slice(count*2).join('')].filter(Boolean)
    }
    words = tokens.length <= 3 ? tokens : [tokens.slice(0, Math.ceil(tokens.length/3)).join(' '), tokens.slice(Math.ceil(tokens.length/3), Math.ceil(tokens.length*2/3)).join(' '), tokens.slice(Math.ceil(tokens.length*2/3)).join(' ')]
    title.setAttribute('aria-label', text); title.replaceChildren(); rows = []
    for (const word of words) {
      const element = document.createElement('span'); element.className = 's15a-row'; element.setAttribute('aria-hidden','true')
      const letters = document.createElement('span'); letters.className = 's15a-letters'
      const glyphs = Array.from(word).map(char => { const glyph = document.createElement('span'); glyph.className='s15a-glyph'; glyph.textContent=char; letters.append(glyph); return glyph })
      element.append(letters); title.append(element); rows.push({ element, letters, glyphs })
    }
    kicker.textContent = options.kicker; logo.textContent = options.logo; meta.replaceChildren()
    for (const text of [options.metadata, options.attribution ?? defaultIdentity.attribution ?? '']) { const span=document.createElement('span'); span.textContent=text; meta.append(span) }
  }
  function render() {
    if (disposed) return
    const state = sampleMotion(time, options.duration, isReduced(), options.intensity, options.motionProfile); state.playing = playing
    root.dataset.layout = options.layout; root.dataset.portrait = String(width < height)
    root.dataset.renderer = rendererKind; root.dataset.phase = state.phase; root.dataset.time = String(time)
    root.dataset.reduced=String(isReduced())
    const lockup = state.phase === 'lockup'; title.dataset.lockup = String(lockup)
    const nativeProfile=options.motionProfile==='native-paint'&&!lockup
    const maxWidth = width * (lockup ? options.layout === 'split' && width > height ? .61 : .90 : state.word===1 ? nativeProfile?.672:.70 : 1.18)
    const maxHeight = height * .66
    const baseFont = lockup ? Math.min(width * .28,maxHeight / words.length / .94) : height*(state.word===1?.72:.95)
    title.style.justifyContent=lockup?'center':'flex-end'
    title.style.inset=lockup?'16% 5% 14%':'0'
    title.style.clipPath=nativeProfile?'inset(0 0 4.167% 0)':''
    const showMaterial=lockup||options.materialDuringWords
    canvas.style.opacity=showMaterial?'1':'0';fallback.style.opacity=showMaterial?'.8':'0'
    for (const [i,row] of rows.entries()) {
      row.element.style.display = lockup || i === Math.min(state.word, rows.length-1) ? 'block' : 'none'
      row.element.style.flexShrink=lockup?'1':'0'
      row.element.style.position=lockup?'static':'absolute';row.element.style.left=lockup?'':nativeProfile&&i===1?'1.1%':'0'
      const wordProgress=clamp((time/options.duration-6/90)/(10/90))
      const measuredProfile=options.motionProfile==='native-paint'&&!lockup
      const nativeProgress=clamp((time/options.duration*nativeLegacyTiming.cycle-nativeLegacyTiming.your)/(nativeLegacyTiming.lastYour-nativeLegacyTiming.your))
      // Map330px crop into360px contain image: retain15px top letterbox.
      // This is visible-paint calibration; it does not recover glyph paths.
      row.element.style.top=lockup?'':`${height*(i===1?(measuredProfile?(sampleNativePaint(nativeProgress)*330+15)/360:.30+.18*(1-wordProgress*wordProgress)):.05)}px`
      measure.font = `${baseFont}px S15Anton, Impact, sans-serif`
      const measured = Math.max(1, measure.measureText(words[i]).width)
      const fontSize = baseFont * Math.min(1, maxWidth / measured)
      row.letters.style.fontSize = `${fontSize}px`
      row.letters.style.letterSpacing = `${measuredProfile&&i===1?.005:state.tracking}em`
      row.letters.style.transform = `translateY(${!lockup&&i===1?0:(1-state.reveal)*115}%)`
      row.glyphs.forEach((g,j) => {
        const pair=Array.from(words[i]).slice(j,j+2).join('')
        g.style.marginInlineEnd=j<row.glyphs.length-1?`${clamp(options.pairAdjustments[pair]??0,-.12,.12)}em`:'0'
        const stagger = isReduced() || lockup || measuredProfile&&i===1 ? 1 : ease(clamp(state.reveal * 1.25 - j / Math.max(1,row.glyphs.length) * .20))
        g.style.transform = `scaleY(${measuredProfile&&i===1?1:1+(state.stretch-1)*(1-stagger*.35)})`
        g.style.clipPath = `inset(${(1-stagger)*100}% 0 0 0)`
      })
    }
    const coverage = state.maskCoverage
    // Expressive mode covers before lockup; native mode has zero panel coverage.
    const half = time/options.duration < .289
    wipe.style.clipPath = half ? `polygon(${100-coverage*115}% 0,100% 0,100% 100%,${100-coverage*100}% 100%)` : `polygon(0 0,${coverage*100}% 0,${coverage*115}% 100%,0 100%)`
    if(showMaterial) material?.render(state.materialTime, options, width, height)
    options.onFrame?.(state)
    return state
  }
  function pause() { playing = false; cancelAnimationFrame(frameId); frameId = 0 }
  function tick(now: number) {
    if (!playing || disposed) return
    const delta = Math.max(0,now-last) / 1000; last = now
    // Visibility pause avoids jumping across an unseen transition after a hidden tab.
    if (delta < .25) time = Math.min(options.duration,time+delta)
    render(); if (time >= options.duration) { pause(); render() } else frameId=requestAnimationFrame(tick)
  }
  function play() { if (disposed || isReduced()) { time=options.duration; render(); return }
    if (playing) return; if(time>=options.duration) time=0; playing=true; clock=last=performance.now(); frameId=requestAnimationFrame(tick); render() }
  function resize() { const rect=host.getBoundingClientRect(); width=Math.max(1,Math.round(rect.width)); height=Math.max(1,Math.round(rect.height)); render() }
  let lastReduced=isReduced()
  function motionChange() { lastReduced=isReduced(); if (lastReduced) { pause(); time=options.duration } render() }
  const observer = new ResizeObserver(resize); observer.observe(host)
  const visibility = () => { if (document.hidden) pause(); else motionChange() }
  // Verified host showed matches changing without event delivery while paused.
  // A 4Hz preference-only watchdog renders only when the preference actually changes.
  const preferenceWatchdog=window.setInterval(()=>{if(!disposed&&!document.hidden&&isReduced()!==lastReduced)motionChange()},250)
  const contextLost = (event: Event) => { event.preventDefault(); const old=material; material=null; rendererKind='fallback-context-lost'; canvas.hidden=true;fallback.hidden=false;pause();old?.dispose();render() }
  canvas.addEventListener('webglcontextlost',contextLost)
  document.addEventListener('visibilitychange',visibility); motionQuery.addEventListener('change',motionChange)
  content(); time=isReduced()?options.duration:0; resize()
  return {
    root, rendererKind, pbrError,
    play, pause,
    restoreMaterial(){if(disposed||options.forceFallback)return false;canvas.removeEventListener('webglcontextlost',contextLost);const fresh=document.createElement('canvas');fresh.className='s15a-material';fresh.setAttribute('aria-hidden','true');canvas.replaceWith(fresh);canvas=fresh;material?.dispose();material=null;try{material=createPbrMaterial(canvas);rendererKind='webgl-pbr';pbrError=''}catch(error){rendererKind='fallback';pbrError=String(error)}canvas.hidden=!material;fallback.hidden=!!material;canvas.addEventListener('webglcontextlost',contextLost);render();return !!material},
    seek(seconds: number) { if(disposed)return; time=clamp(seconds,0,options.duration); last=performance.now(); return render() },
    update(next: Partial<IdentityOptions>) { if(disposed)return; const textChanged=next.title!==undefined; options=normalizeIdentityOptions({...options,...next}); options.roughness=clamp(options.roughness,.06,1); if(textChanged)content(); else {kicker.textContent=options.kicker;logo.textContent=options.logo;meta.firstElementChild!.textContent=options.metadata;meta.lastElementChild!.textContent=options.attribution ?? defaultIdentity.attribution ?? ''} if(isReduced()){pause();time=options.duration} render() },
    getState() { return { ...sampleMotion(time,options.duration,isReduced(),options.intensity,options.motionProfile), playing, disposed, rendererKind, pbrError, clockOrigin:clock, width,height } },
    exportFrame() { if(disposed)throw new Error('Runtime disposed'); render(); const clone=root.cloneNode(true) as HTMLElement;
      const image=document.createElement('img'); image.className='s15a-material'; image.src=material?canvas.toDataURL('image/png'):''; image.style.display=material?'block':'none'; clone.querySelector('canvas')!.replaceWith(image);
      clone.style.width=`${width}px`;clone.style.height=`${height}px`;clone.setAttribute('xmlns','http://www.w3.org/1999/xhtml');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>` },
    dispose() { if(disposed)return; pause(); disposed=true; clearInterval(preferenceWatchdog); observer.disconnect(); canvas.removeEventListener('webglcontextlost',contextLost); material?.dispose(); motionQuery.removeEventListener('change',motionChange); document.removeEventListener('visibilitychange',visibility); root.remove() },
  }
}
export type IdentityRuntime = ReturnType<typeof createIdentity>

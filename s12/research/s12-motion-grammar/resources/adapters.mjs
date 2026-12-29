/** MIT. Owned-host adapters, no router or scroll takeover. */
import {createAdvancedScene,fromLegacyFabric} from './sceneController.mjs'
export {createAdvancedScene,fromLegacyFabric}
export const createFabricBanner=(host,THREE,options={})=>createAdvancedScene(host,THREE,{preset:'banner',kind:'banner',...options})
export const createFabricHero=(host,THREE,options={})=>createAdvancedScene(host,THREE,{preset:'hero',kind:'hero',...options})
export const createLegacyFabricAdapter=(host,THREE,legacy={},options={})=>createAdvancedScene(host,THREE,{...options,fabric:{...fromLegacyFabric(legacy),...options.fabric}})
/** Set legacy15 engine.onFrame to returned callback, keep both engines paused while seeking.
 * Existing MotionEngine constructor/render invokes onFrame(snapshot); no source code mutation. */
export function legacyFrameAdapter(runtime,{offset=0,scale=1}={}){return snapshot=>{runtime.pause();runtime.seek((snapshot.time-offset)*scale)}}
/** Actual HTMLMediaElement time owns the clock. Native requestVideoFrameCallback where available.
 * Host supplies its own media; source footage is not an implementation asset. */
export function bindMediaClock(media,runtime,{offset=0,scale=1}={}){
 let active=true,callback=0,raf=0;runtime.pause()
 function sample(){if(active)runtime.seek((media.currentTime-offset)*scale)}
 function tick(){sample();if(!active)return;if(media.requestVideoFrameCallback)callback=media.requestVideoFrameCallback(tick);else raf=requestAnimationFrame(tick)}
 const events=['timeupdate','seeked','loadedmetadata','pause','play'];events.forEach(k=>media.addEventListener(k,sample));tick()
 return ()=>{active=false;if(callback&&media.cancelVideoFrameCallback)media.cancelVideoFrameCallback(callback);if(raf)cancelAnimationFrame(raf);events.forEach(k=>media.removeEventListener(k,sample))}
}
/** Explicit frame renderer: useful for PNG/own-video export. Does not start an extra clock. */
export function renderNativeTimeline(runtime,pts,origin=0){runtime.pause();return pts.map(t=>{runtime.seek(Number(t)-origin);return runtime.getState()})}

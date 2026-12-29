# 跨项目接入：输入、输出、运行与验收

输入host HTMLElement、THREE namespace、新title/heading/subtitle、合法font/颜色、fabric参数与scene时长。host设position:relative与明确宽高。输出runtime：seek/play/pause/reverse/update/transitionTo/exportFrame/dispose；getState分离route/时间/减少动态/字形phase。

最小示例：
```js
import * as THREE from 'three';
import {mount} from './resources/invoke.mjs';
const r=mount(stage,THREE,{title:'LOCAL IDEAS',heading:'OPEN STUDIO',typography:{font:'Impact, sans-serif'}});
r.seek(1);r.play();
// 路由卸载或组件effect cleanup
// r.dispose();
```

复杂示例：
```js
const r=mount(stage,THREE,{title:'NEW SPACES',subtitle:'STUDIO / 26',fabric:{text:'OWN FIELD',amplitude:.2,roughness:.86},duration:8});
r.pause();r.seek(2);r.transitionTo({kind:'matchup',title:'NORTH / SOUTH'},.6,-1);
r.seek(2.3);const png=r.exportFrame().png;
r.seek(0);r.play();
```

默认preset:hero, kind:hero；own copy/palette/font/intensity/stage bounds。fabric.mode可shader/physical/lightweight，具体分工由调用目的决定。参数范围：amplitude0–.65、frequency.5–8、motionIntensity0–1.5、loopDuration1–30、roughness.1–1，均是原创实现范围。physical固定60Hz、左边整条固定，未实现自碰撞/厚度；反向seek重算、20s上限，不声明无缝loop。seed当前保留元数据，不改变画面。Canvas补丁回退画质较低。WebGL丢失后自动回退，显式update forceFallback:false可重试。

测试：在实际浏览器依次seek0/.2/.5/1/2并截图，参数amplitude改变应改变像素；暂停后时间不变；倒退再seek同time像素一致；mobile无横向溢出；动态系统减少动画立即静止；销毁两次无节点/监听残留。从正式manifest取最小闭包；检查host CSS、router、scroll、mobile、reduced和资源0源像素。源比对需要匹配尺寸与原生PTS；只看编译/截图数量不能给视觉PASS。完整证据和修正记录从正式S12 manifest的s12-advanced-motion specialist读取。

跨项目只复制该Skill资源或从16/manifest列出的5个canonical modules，不复制素材/缓存/依赖。现有导航/数据/正文保留DOM，Canvas为视觉层。media.currentTime与旧15 onFrame适配见adapters.mjs；绑定外部clock时pause内部clock。PPT可取exportFrame().png或自行导出原创序列，文字需编辑则叠加原生文本框；Mask逐字/真实布料不由PPT原生等效。

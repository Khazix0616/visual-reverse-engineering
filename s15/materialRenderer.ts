/** MIT. Original PBR study; source case worlds-2025-visual-system.
 * Environment, mesh and normal texture are generated locally. No source art. */
import * as THREE from 'three'

export type MaterialPreset = 'warm-metal' | 'dark-alloy' | 'ice-crystal'
export type MaterialSettings = { preset: MaterialPreset; roughness: number; exposure: number; blue: number;
  geometry?: 'ribbon' | 'facet-spire'; lightMotion?: number; cameraMotion?: number }
export const materialPresets: Record<MaterialPreset, { color: number; metalness: number; roughness: number }> = {
  'warm-metal': { color: 0xb19463, metalness: 1, roughness: .28 },
  'dark-alloy': { color: 0x32343a, metalness: .95, roughness: .24 },
  'ice-crystal': { color: 0xdce6ee, metalness: 0, roughness: .16 },
}

export function createPbrMaterial(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, .1, 60)
  camera.position.set(0, 0, 8.2)
  // Original studio environment: broad key, thin warm rim, cool fill.
  const studio = new THREE.Scene()
  studio.background = new THREE.Color('#08090b')
  const panels: THREE.Mesh[] = []
  for (const [x, y, z, w, h, color, power] of [
    [-3, 4, 2, 5, 2, 0xffffff, 5], [4, 1, 0, .45, 7, 0xffd599, 8],
    [-4, -1, 2, 2, 5, 0x98b9ff, 2.4], [0, -4, 1, 3, .3, 0xffffff, 2],
  ]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))
    ;(panel.material as THREE.MeshBasicMaterial).color.multiplyScalar(power)
    panel.position.set(x, y, z); panel.lookAt(0, 0, 0); studio.add(panel); panels.push(panel)
  }
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio, .025)
  scene.environment = environment.texture
  const bytes = new Uint8Array(128 * 128 * 4)
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const n = Math.sin(x * 17.13 + y * 43.7) * Math.sin(x * .4 + y * 1.7)
    const i = (y * 128 + x) * 4
    bytes[i] = 128 + n * 9; bytes[i + 1] = 128 + Math.sin(y * 4) * 6; bytes[i + 2] = 254; bytes[i + 3] = 255
  }
  const normal = new THREE.DataTexture(bytes, 128, 128, THREE.RGBAFormat)
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.repeat.set(2, 7); normal.needsUpdate = true
  const material = new THREE.MeshPhysicalMaterial({ color: 0xb19463, metalness: 1, roughness: .28,
    envMapIntensity: 2.2, normalMap: normal, normalScale: new THREE.Vector2(.025, .025),
    clearcoat: .16, clearcoatRoughness: .25, flatShading: true, side: THREE.DoubleSide })
  const group = new THREE.Group()
  const ribbon = new THREE.Group(), spire = new THREE.Group(); group.add(ribbon,spire)
  const geometries: THREE.BufferGeometry[] = []
  for (let j = 0; j < 3; j++) {
    const points = [new THREE.Vector3(-2.5, -1.8 + j * .25, -.5), new THREE.Vector3(-.5, -1.1, .3 + j * .12),
      new THREE.Vector3(.5 + j * .3, .5, -.25), new THREE.Vector3(1.6 + j * .4, 2.2, -.8)]
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, .33 + j * .08, 3, false)
    geometries.push(geometry); const mesh = new THREE.Mesh(geometry, material)
    mesh.rotation.z = j * .35 - .35; mesh.position.z = -j * .6; ribbon.add(mesh)
  }
  // Original chamfered facets. Macro silhouette and bevels precede micro normal.
  // Does not reproduce the source trophy, emblem, glaive or a copyrighted model.
  const edgeMaterial=material.clone(); edgeMaterial.roughness=.42;edgeMaterial.envMapIntensity=1.1
  for(let j=0;j<5;j++) {
    const shape=new THREE.Shape();shape.moveTo(-.5,-2.4);shape.lineTo(.38,-1.6);shape.lineTo(.26,1.25);shape.lineTo(-.12,2.8);shape.lineTo(-.42,.8);shape.closePath()
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.16+j*.04,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:1,steps:1,curveSegments:1})
    geo.computeVertexNormals();geometries.push(geo)
    const mesh=new THREE.Mesh(geo,[material,edgeMaterial]);mesh.position.set((j-2)*.46,(j%2)*.25,-j*.22);mesh.rotation.z=-.35+(j-2)*.09;spire.add(mesh)
  }
  scene.add(group)
  const key = new THREE.DirectionalLight(0xfff3df, 4); key.position.set(1, 3, 5); scene.add(key)
  const cool = new THREE.PointLight(0x2e67ff, 6, 12); cool.position.set(-2, -1, 3); scene.add(cool)
  let width = 0, height = 0, disposed = false
  return {
    render(time: number, settings: MaterialSettings, widthPx: number, heightPx: number) {
      if (disposed) return
      if (width !== widthPx || height !== heightPx) {
        width = Math.max(1, widthPx); height = Math.max(1, heightPx)
        renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix()
      }
      const preset = materialPresets[settings.preset]
      material.color.setHex(preset.color); material.metalness = preset.metalness
      material.roughness = settings.roughness; renderer.toneMappingExposure = settings.exposure
      material.clearcoat = settings.preset === 'ice-crystal' ? .65 : .16
      material.transmission=settings.preset==='ice-crystal'?.88:0
      material.thickness=settings.preset==='ice-crystal'?.65:0
      material.ior=1.48
      edgeMaterial.color.copy(material.color).multiplyScalar(.58);edgeMaterial.metalness=preset.metalness
      edgeMaterial.roughness=Math.min(1,settings.roughness+.18)
      ribbon.visible=settings.geometry==='ribbon';spire.visible=!ribbon.visible
      cool.intensity = settings.blue * 7
      const cameraMotion=settings.cameraMotion??1,lightMotion=settings.lightMotion??1
      group.rotation.y = -.42 + Math.sin(time * .62) * .22*cameraMotion
      group.rotation.x = .16 + Math.cos(time * .44) * .09*cameraMotion
      group.rotation.z = -.3; group.position.set(.8, -.1, 0)
      key.position.x = Math.sin(time * .9) * 3*lightMotion
      camera.position.z = 8.2 + Math.sin(time * .25) * .3*cameraMotion
      renderer.render(scene, camera)
    },
    dispose() {
      if (disposed) return
      disposed = true; geometries.forEach(g => g.dispose()); material.dispose();edgeMaterial.dispose(); normal.dispose()
      panels.forEach(p => { p.geometry.dispose(); (p.material as THREE.Material).dispose() })
      environment.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss()
    },
  }
}

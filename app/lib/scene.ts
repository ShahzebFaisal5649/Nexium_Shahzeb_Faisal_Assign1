/** Materials and props shared by the three.js scenes: a clay plaster wall, wood and a glazed pot. */
import * as THREE from 'three'

export const CLAY = 0xa8503a

/** A repeatable pseudo-random run, so the plaster and grain look the same on every visit. */
function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

function texture(size: number, paint: (c: CanvasRenderingContext2D, rnd: () => number) => void, repeat: number, colour: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!, random(7919))
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(repeat, repeat)
  map.anisotropy = 8
  if (colour) map.colorSpace = THREE.SRGBColorSpace
  return map
}

/** Lime plaster over clay: trowel marks and pits, used as relief so the light catches it. */
export function plaster(width: number, height: number, z: number, colour = CLAY) {
  const relief = texture(512, (c, rnd) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) {
      c.save()
      c.translate(rnd() * 512, rnd() * 512)
      c.rotate(rnd() * Math.PI)
      c.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.05 + rnd() * 0.07})`
      c.beginPath()
      c.ellipse(0, 0, 20 + rnd() * 60, 4 + rnd() * 14, 0, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${rnd() > 0.6 ? '255,255,255' : '0,0,0'},${rnd() * 0.3})`
      c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2)
    }
  }, 3, false)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.96, bumpMap: relief, bumpScale: 2.2 }))
  wall.position.z = z
  wall.receiveShadow = true
  return wall
}

export function wood(colour = '#6f432a', repeat = 1) {
  const map = texture(512, (c, rnd) => {
    c.fillStyle = colour
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 190; i++) {
      const y = rnd() * 512
      c.strokeStyle = `rgba(${rnd() > 0.65 ? '255,220,180' : '30,12,4'},${0.06 + rnd() * 0.18})`
      c.lineWidth = 0.6 + rnd() * 2.6
      c.beginPath()
      c.moveTo(0, y)
      const bend = (rnd() - 0.5) * 26
      c.bezierCurveTo(170, y + bend, 340, y - bend, 512, y)
      c.stroke()
    }
  }, repeat, true)
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55 })
}

/** A thrown pot in peacock glaze with a few dry stems of grass. */
export function pot() {
  const group = new THREE.Group()
  const profile = [[0, 0], [0.3, 0], [0.42, 0.16], [0.48, 0.45], [0.4, 0.74], [0.2, 0.93], [0.17, 1.08], [0.23, 1.15], [0.19, 1.16], [0.13, 1.06]].map(([x, y]) => new THREE.Vector2(x, y))
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), new THREE.MeshPhysicalMaterial({ color: 0x0f6e8c, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide }))
  body.castShadow = body.receiveShadow = true
  group.add(body)
  const straw = new THREE.MeshStandardMaterial({ color: 0xd9bd8a, roughness: 0.9 })
  const rnd = random(31)
  for (let i = 0; i < 9; i++) {
    const lean = (rnd() - 0.5) * 0.9
    const height = 0.8 + rnd() * 0.75
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.95, 0), new THREE.Vector3(lean * 0.25, 1.25 + height * 0.5, (rnd() - 0.5) * 0.2), new THREE.Vector3(lean, 1.1 + height, (rnd() - 0.5) * 0.3))
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.008, 5), straw)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), straw)
    head.scale.y = 2.6
    head.position.copy(curve.getPoint(1))
    head.rotation.z = -lean * 0.6
    stem.castShadow = head.castShadow = true
    group.add(stem, head)
  }
  return group
}

/** Glazing bars just out of sight, so the sun falls on the wall as if through a window. */
export function windowBars(sun: THREE.Vector3, at: THREE.Vector3) {
  const group = new THREE.Group()
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const toSun = sun.clone().sub(at).normalize()
  const centre = at.clone().addScaledVector(toSun, 5)
  const bar = (w: number, h: number, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), unseen)
    mesh.position.set(x, y, 0)
    mesh.castShadow = true
    group.add(mesh)
  }
  for (const x of [-1, 0, 1]) bar(0.09, 2.6, x, 0)
  for (const y of [-1.3, 0, 1.3]) bar(2.1, 0.09, 0, y)
  group.position.copy(centre)
  group.lookAt(sun)
  return group
}

/** Frees every geometry, material and texture in a scene. */
export function dispose(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    for (const material of [o.material].flat() as THREE.MeshStandardMaterial[]) {
      material.map?.dispose()
      material.bumpMap?.dispose()
      material.dispose()
    }
  })
}

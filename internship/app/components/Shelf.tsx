'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { ERAS } from '../lib/search.mjs'
import { AUTHORS, type Author } from '../lib/quotes'
import { dispose, plaster, windowBars, wood as timber } from '../lib/scene'

export const ERA_COLOURS: Record<string, string> = { Ancient: '#8a5c17', '1500 to 1799': '#6e2a3a', '19th century': '#0f6e8c', '1900 onwards': '#2e1b16' }
const BOOKS = [...AUTHORS].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))

// Spine thickness grows with the number of quotes, so the shelf is also a chart of the library.
const thickness = (a: Author) => 0.3 + a.quotes.length * 0.055
const height = (i: number) => 2.15 + ((i * 7) % 5) * 0.11

function spine(author: Author, w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * 200)
  canvas.height = Math.round(h * 200)
  const c = canvas.getContext('2d')!
  c.fillStyle = ERA_COLOURS[author.era]
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#eadfce'
  for (const y of [26, 38, canvas.height - 42, canvas.height - 30]) c.fillRect(0, y, canvas.width, 4)
  c.translate(canvas.width / 2, canvas.height / 2)
  c.rotate(Math.PI / 2)
  c.fillStyle = '#fdf6ea'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  let size = Math.min(46, canvas.width * 0.62)
  do c.font = `${size--}px "Libre Caslon Text", Georgia, serif`
  while (c.measureText(author.name).width > canvas.height - 110 && size > 14)
  c.fillText(author.name, 0, 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A bookshelf of every author, oldest first. Point at a book to draw it out; click to open it. */
export default function Shelf() {
  const host = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [picked, setPicked] = useState<Author | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setFailed(true)
      return
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100)
    scene.add(new THREE.HemisphereLight(0xffeeda, 0x5a2c1e, 1.6))
    const sun = new THREE.DirectionalLight(0xffe9c4, 1.6)
    sun.position.set(-4, 6, 9)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 })
    sun.shadow.normalBias = 0.03
    sun.shadow.radius = 4
    scene.add(sun)
    const wall = plaster(60, 44, -0.95)
    scene.add(wall, windowBars(sun.position, new THREE.Vector3(8.5, 3, -0.95)))

    const shelf = new THREE.Group()
    scene.add(shelf)
    const wood = timber('#6f432a')
    const pages = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.95 })
    const unit = new THREE.BoxGeometry(1, 1, 1)
    let meshes: THREE.Mesh[] = []
    let textures: THREE.Texture[] = []
    let materials: THREE.Material[] = []
    let size = { w: 10, h: 6 }
    let rowsBuilt = 0
    let visible = false
    let frame = 0
    let born = 0
    let hovered: THREE.Mesh | null = null
    const look = { x: 0, y: 0, tx: 0, ty: 0 }

    const plank = (w: number, x: number, y: number) => {
      const mesh = new THREE.Mesh(unit, wood)
      mesh.scale.set(w, 0.16, 1.7)
      mesh.position.set(x, y, 0)
      mesh.castShadow = mesh.receiveShadow = true
      shelf.add(mesh)
    }

    const build = (rows: number) => {
      shelf.clear()
      textures.forEach((t) => t.dispose())
      materials.forEach((m) => m.dispose())
      textures = []
      materials = []
      meshes = []
      rowsBuilt = rows
      const total = BOOKS.reduce((n, a) => n + thickness(a) + 0.035, 0)
      const lines: Author[][] = [[]]
      let used = 0
      for (const a of BOOKS) {
        if (used > total / rows && lines.length < rows) { lines.push([]); used = 0 }
        lines[lines.length - 1].push(a)
        used += thickness(a) + 0.035
      }
      const width = Math.max(...lines.map((l) => l.reduce((n, a) => n + thickness(a) + 0.035, 0))) + 0.6
      const rowHeight = 3.1
      let i = 0
      lines.forEach((line, row) => {
        const floor = ((lines.length - 1) / 2 - row) * rowHeight - 1.3
        plank(width, 0, floor - 0.08)
        let x = -line.reduce((n, a) => n + thickness(a) + 0.035, 0) / 2
        for (const author of line) {
          const w = thickness(author)
          const h = height(i)
          const cloth = new THREE.MeshStandardMaterial({ color: ERA_COLOURS[author.era], roughness: 0.7 })
          const texture = spine(author, w, h)
          const face = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 })
          textures.push(texture)
          materials.push(cloth, face)
          const mesh = new THREE.Mesh(unit, [cloth, cloth, pages, cloth, face, cloth])
          mesh.scale.set(w, h, 1.3)
          mesh.position.set(x + w / 2, floor + h / 2, 0)
          mesh.castShadow = mesh.receiveShadow = true
          mesh.userData = { author, y: floor + h / 2, delay: i * 28 }
          shelf.add(mesh)
          meshes.push(mesh)
          x += w + 0.035
          i += 1
        }
      })
      size = { w: width + 0.2, h: lines.length * rowHeight }
      born = still.matches ? -1e6 : 0
    }

    const draw = (now: number) => {
      frame = 0
      let busy = false
      born ||= now
      for (const mesh of meshes) {
        // Books drop onto the shelf one after another, then slide forward when pointed at.
        const k = Math.min(1, Math.max(0, (now - born - mesh.userData.delay) / 500))
        const drop = Math.pow(1 - k, 3) * 2.2
        mesh.visible = k > 0
        const z = mesh === hovered ? 0.65 : 0
        const lean = mesh === hovered ? 0.1 : 0
        mesh.position.z += (z - mesh.position.z) * 0.16
        mesh.rotation.x += (lean - mesh.rotation.x) * 0.16
        mesh.position.y = mesh.userData.y + drop
        if (k < 1 || Math.abs(z - mesh.position.z) > 0.002) busy = true
      }
      look.x += (look.tx - look.x) * 0.06
      look.y += (look.ty - look.y) * 0.06
      if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.002) busy = true
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(size.h / 2 / half, size.w / 2 / (half * camera.aspect)) + 0.8
      camera.position.set(look.x * 2.2, look.y * 1.4 + 0.9, distance)
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
      if (busy) request()
    }
    const request = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }

    let ready = false
    const resize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h || !ready) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const rows = w < 560 ? 5 : w < 900 ? 3 : 2
      if (rows !== rowsBuilt) build(rows)
      request()
    }
    const sizes = new ResizeObserver(resize)
    sizes.observe(el)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    }, { threshold: 0.15 })
    seen.observe(el)
    document.fonts.load('40px "Libre Caslon Text"').finally(() => {
      ready = true
      resize()
    })

    const ray = new THREE.Raycaster()
    const point = new THREE.Vector2()
    const under = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect()
      point.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(point, camera)
      return (ray.intersectObjects(meshes, false)[0]?.object as THREE.Mesh | undefined) ?? null
    }
    const show = (mesh: THREE.Mesh | null, e?: PointerEvent) => {
      if (mesh !== hovered) {
        hovered = mesh
        setPicked(mesh ? mesh.userData.author : null)
        el.style.cursor = mesh ? 'pointer' : 'default'
      }
      if (mesh && e && tag.current) {
        const r = el.getBoundingClientRect()
        tag.current.style.transform = `translate(${Math.min(r.width - 230, Math.max(0, e.clientX - r.left - 110))}px, ${Math.max(0, e.clientY - r.top - 92)}px)`
      }
      request()
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      if (!still.matches) {
        look.tx = (e.clientX - r.left) / r.width - 0.5
        look.ty = -((e.clientY - r.top) / r.height - 0.5)
      }
      show(under(e), e)
    }
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      look.tx = look.ty = 0
      show(null)
    }
    // With a finger, the first tap draws the book out and the second opens it.
    let touch = false
    const down = (e: PointerEvent) => { touch = e.pointerType !== 'mouse' }
    const click = (e: MouseEvent) => {
      const mesh = under(e)
      if (!mesh) return show(null)
      if (touch && mesh !== hovered) return show(mesh, e as PointerEvent)
      router.push(`/authors/${(mesh.userData.author as Author).slug}`)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointerdown', down)
    el.addEventListener('click', click)

    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('click', click)
      textures.forEach((t) => t.dispose())
      materials.forEach((m) => m.dispose())
      dispose(scene)
      wood.map?.dispose()
      wood.dispose()
      pages.dispose()
      unit.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [router])

  return (
    <div className="shelf">
      {!failed && (
        <div className="shelf-frame">
          <div ref={host} className="shelf-stage" aria-hidden />
          <div ref={tag} className="shelf-tag" hidden={!picked} aria-live="polite">
            {picked && <><strong>{picked.name}</strong><span>{picked.about}</span><span>{picked.quotes.length} {picked.quotes.length === 1 ? 'quote' : 'quotes'}</span></>}
          </div>
        </div>
      )}
      <ul className="legend" aria-label="Spine colours">
        {ERAS.map((era) => <li key={era}><i style={{ background: ERA_COLOURS[era] }} />{era}</li>)}
        <li className="muted">Thicker spine, more quotes</li>
      </ul>
    </div>
  )
}

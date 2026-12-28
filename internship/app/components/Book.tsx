'use client'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Quote } from '../lib/quotes'

const W = 2.2 // page width in scene units
const H = 3
const TEX_W = 704
const TEX_H = 960
const REST = -0.62

function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (c.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

function paint(canvas: HTMLCanvasElement, quote: Quote, side: 'left' | 'right') {
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fbf8f1'
  c.fillRect(0, 0, TEX_W, TEX_H)
  c.textAlign = 'center'
  const mid = TEX_W / 2
  if (side === 'left') {
    c.fillStyle = '#1f5c46'
    c.fillRect(mid - 40, 270, 80, 6)
    c.fillStyle = '#1d1b18'
    c.font = 'italic 64px Newsreader, Georgia, serif'
    const author = wrap(c, quote.author, 580)
    author.forEach((l, i) => c.fillText(l, mid, 370 + i * 72))
    c.fillStyle = '#5c574e'
    c.font = '34px "Public Sans", Arial, sans-serif'
    wrap(c, quote.source, 540).forEach((l, i) => c.fillText(l, mid, 390 + author.length * 72 + i * 48))
    c.fillText((quote.topic ?? 'your own').toUpperCase(), mid, TEX_H - 70)
  } else {
    let size = 76
    let lines: string[]
    for (;;) {
      c.font = `${size}px Newsreader, Georgia, serif`
      lines = wrap(c, quote.text, 580)
      if (lines.length * size * 1.3 <= 720 || size <= 30) break
      size -= 3
    }
    c.fillStyle = '#1d1b18'
    const top = (TEX_H - lines.length * size * 1.3) / 2
    lines.forEach((l, i) => c.fillText(l, mid, top + size + i * size * 1.3))
  }
}

/** Bends a page around the spine. p = 0 lies flat on the right, p = 1 flat on the left. */
function bend(mesh: THREE.Mesh, p: number, lift: number) {
  const geo = mesh.geometry as THREE.PlaneGeometry
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  const curl = Math.sin(p * Math.PI) * 0.9
  for (let i = 0; i < pos.count; i++) {
    const t = mesh.userData.mirrored ? 1 - uv.getX(i) : uv.getX(i)
    const angle = Math.PI * p - curl * (1 - t) * 0.5 + curl * t * 0.5
    const gutter = 0.09 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) - 0.07
    pos.setX(i, Math.cos(angle) * t * W)
    pos.setZ(i, Math.sin(angle) * t * W + gutter + lift)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
}

/** An open book. The current quote is printed on it, and changing the quote turns a leaf. */
export default function Book({ quote, onTurn }: { quote: Quote; onTurn: (by: number) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const show = useRef<(q: Quote) => void>(() => {})
  const latest = useRef(quote)
  const turn = useRef(onTurn)
  const [failed, setFailed] = useState(false)
  turn.current = onTurn

  useEffect(() => {
    const el = host.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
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
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const book = new THREE.Group()
    scene.add(book)

    scene.add(new THREE.HemisphereLight(0xfff8ec, 0x35483f, 1.55))
    const sun = new THREE.DirectionalLight(0xffedcc, 1.75)
    sun.position.set(-3.5, 3.5, 5)
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4 })
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.bias = -0.0005
    sun.shadow.normalBias = 0.02
    scene.add(sun)

    const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
      mesh.position.set(x, y, z)
      mesh.castShadow = mesh.receiveShadow = true
      book.add(mesh)
    }
    box(W * 2 + 0.3, H + 0.2, 0.08, 0x7a2c1f, 0, 0, -0.29) // cover boards
    box(0.16, H + 0.2, 0.1, 0x5a2016, 0, 0, -0.27) // spine
    // Page blocks are thin sheets with a small offset each, so the fore edge reads as paper.
    for (let i = 0; i < 9; i++) {
      const inset = (8 - i) * 0.006
      for (const side of [-1, 1]) box(W - inset, H - inset, 0.021, i % 2 ? 0xd8d0bd : 0xede7d8, side * (W / 2 + 0.01 - inset / 2), 0, -0.235 + i * 0.022)
    }
    box(0.07, H * 0.26, 0.02, 0xd9b36c, 0.05, -H * 0.4, 0.06) // ribbon marker
    const desk = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.38 }))
    desk.position.z = -0.36
    desk.receiveShadow = true
    book.add(desk)

    const canvases = [0, 1, 2, 3].map(() => Object.assign(document.createElement('canvas'), { width: TEX_W, height: TEX_H }))
    const textures = canvases.map((cv) => {
      const t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return t
    })
    const [leftTex, rightTex, frontTex, backTex] = textures

    const leaf = (map: THREE.Texture, side: THREE.Side, mirrored = false) => {
      const geo = new THREE.PlaneGeometry(W, H, 32, 1)
      // A mirrored leaf runs from the spine to the left, so flip its winding to keep it facing up.
      if (mirrored) geo.index!.array.reverse()
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.95, side }))
      mesh.userData.mirrored = mirrored
      book.add(mesh)
      return mesh
    }
    const left = leaf(leftTex, THREE.DoubleSide)
    const right = leaf(rightTex, THREE.FrontSide)
    const front = leaf(frontTex, THREE.FrontSide)
    const back = leaf(backTex, THREE.BackSide)
    front.castShadow = true
    // The back of the turning leaf is read from the other side, so its picture is mirrored.
    backTex.wrapS = THREE.RepeatWrapping
    backTex.repeat.x = -1

    // The left page is the right page's geometry turned flat onto the other side.
    const positionLeft = () => {
      const geo = left.geometry as THREE.PlaneGeometry
      const pos = geo.attributes.position
      const uv = geo.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const t = 1 - uv.getX(i)
        pos.setX(i, -t * W)
        pos.setZ(i, 0.09 * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) + 0.005)
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
    positionLeft()
    bend(right, 0, 0.075)
    left.receiveShadow = right.receiveShadow = true
    front.visible = back.visible = false

    let visible = true
    let frame = 0
    let shown: Quote | null = null
    let started = 0
    // The book swings in from a low angle the first time it appears.
    const tilt = still.matches ? { x: REST, y: 0, z: 0, tx: REST, ty: 0 } : { x: -1.25, y: -0.55, z: 0.22, tx: REST, ty: 0 }

    const settle = () => {
      started = 0
      front.visible = back.visible = false
      paint(canvases[0], shown!, 'left')
      paint(canvases[1], shown!, 'right')
      leftTex.needsUpdate = rightTex.needsUpdate = true
    }

    const draw = (now: number) => {
      frame = 0
      let busy = false
      if (started) {
        const k = Math.min(1, (now - started) / 850)
        const p = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
        bend(front, p, 0.09)
        bend(back, p, 0.088)
        if (k < 1) busy = true
        else settle()
      }
      tilt.x += (tilt.tx - tilt.x) * 0.07
      tilt.y += (tilt.ty - tilt.y) * 0.07
      if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.001) busy = true
      tilt.z += (0 - tilt.z) * 0.07
      if (Math.abs(tilt.z) > 0.001) busy = true
      book.rotation.set(tilt.x, tilt.y, tilt.z)
      renderer.render(scene, camera)
      if (busy) request()
    }
    // Rendering happens only while something moves and the book is on screen.
    const request = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }

    show.current = (next: Quote) => {
      if (shown?.id === next.id) return
      const previous = shown
      shown = next
      if (!previous || still.matches || !visible) {
        settle()
      } else {
        // The old right page lifts; underneath is the new one, and its back is the new left page.
        paint(canvases[0], previous, 'left')
        paint(canvases[1], next, 'right')
        paint(canvases[2], previous, 'right')
        paint(canvases[3], next, 'left')
        textures.forEach((t) => (t.needsUpdate = true))
        bend(front, 0, 0.09)
        bend(back, 0, 0.088)
        front.visible = back.visible = true
        started = performance.now()
      }
      request()
    }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      camera.position.z = Math.max((H + 0.3) / 2 / half, (W * 2 + 0.85) / 2 / (half * camera.aspect))
      camera.updateProjectionMatrix()
      request()
    }
    const sizes = new ResizeObserver(resize)
    sizes.observe(el)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    })
    seen.observe(el)

    const move = (e: PointerEvent) => {
      if (still.matches || e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      tilt.tx = REST + ((e.clientY - r.top) / r.height - 0.5) * 0.25
      tilt.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.3
      request()
    }
    const leave = () => {
      tilt.tx = REST
      tilt.ty = 0
      request()
    }
    // A tap turns forward; a tap on the left page or a swipe to the right turns back.
    let downX = 0
    const down = (e: PointerEvent) => { downX = e.clientX }
    const click = (e: MouseEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - downX
      turn.current(Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : e.clientX < r.left + r.width / 2 ? -1 : 1)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('click', click)

    let gone = false
    Promise.all([document.fonts.load('40px Newsreader'), document.fonts.load('italic 40px Newsreader')]).finally(() => {
      if (!gone) show.current(latest.current)
    })

    return () => {
      gone = true
      show.current = () => {}
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('click', click)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          ;(o.material as THREE.Material).dispose()
        }
      })
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    latest.current = quote
    show.current(quote)
  }, [quote])

  // Without WebGL the quote text beside the book carries everything.
  if (failed) return <div className="book-flat" aria-hidden><span>{quote.author.charAt(0)}</span></div>
  return <div ref={host} className="book-stage" aria-hidden title="Tap the right page to go on, the left page to go back" />
}

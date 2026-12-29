'use client'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CARD_FONTS, FORMATS, PAPERS, drawCard, wrapText, type CardOptions } from '../lib/card'
import { dispose, plaster, windowBars } from '../lib/scene'
import type { Quote } from '../lib/quotes'

/** The card as a real sheet of stock: drag to turn it in the light and see the back. */
export default function CardStage({ quote, options, note, flips = 0 }: { quote: Quote; options: CardOptions; note?: { message: string; sender: string }; flips?: number }) {
  const flip = useRef<() => void>(() => {})
  const flipped = useRef(flips)
  const host = useRef<HTMLDivElement>(null)
  const flat = useRef<HTMLCanvasElement>(null)
  const update = useRef<(q: Quote, o: CardOptions) => void>(() => {})
  const latest = useRef({ quote, options })
  const letter = useRef(note)
  letter.current = note
  const [failed, setFailed] = useState(false)
  latest.current = { quote, options }

  useEffect(() => {
    const el = host.current
    if (!el) return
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
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a298, 2.55))
    const lamp = new THREE.DirectionalLight(0xfff3e0, 1.3)
    lamp.position.set(-3, 4, 6)
    lamp.castShadow = true
    lamp.shadow.mapSize.set(2048, 2048)
    lamp.shadow.normalBias = 0.02
    lamp.shadow.radius = 5
    scene.add(lamp)
    scene.add(plaster(40, 30, -1.6, 0x7a3b2a), windowBars(lamp.position, new THREE.Vector3(3.6, 2.1, -1.6)))

    const front = document.createElement('canvas')
    const back = document.createElement('canvas')
    const texture = (cv: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return t
    }
    let frontMap = texture(front)
    let backMap = texture(back)
    const edge = new THREE.MeshStandardMaterial({ color: 0xd8d1bf, roughness: 0.9 })
    const faceA = new THREE.MeshStandardMaterial({ map: frontMap, roughness: 0.75 })
    const faceB = new THREE.MeshStandardMaterial({ map: backMap, roughness: 0.75 })
    const card = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [edge, edge, edge, edge, faceA, faceB])
    card.castShadow = true
    scene.add(card)

    let frame = 0
    let visible = true
    const turn = { x: 0, y: still.matches ? 0 : -1.4, tx: -0.04, ty: -0.22 }
    let drag: { x: number; y: number; tx: number; ty: number } | null = null
    let box = { w: 2.4, h: 3 }
    let shape = ''

    const fit = () => {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      camera.position.z = Math.max((box.h * 1.14) / 2 / half, (box.w * 1.14) / 2 / (half * camera.aspect))
    }
    const draw = () => {
      frame = 0
      turn.x += (turn.tx - turn.x) * 0.1
      turn.y += (turn.ty - turn.y) * 0.1
      card.rotation.set(turn.x, turn.y, 0)
      renderer.render(scene, camera)
      if (Math.abs(turn.tx - turn.x) + Math.abs(turn.ty - turn.y) > 0.001) request()
    }
    const request = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }

    update.current = (q, o) => {
      drawCard(front, q, o)
      const { w, h } = FORMATS[o.format]
      const paper = PAPERS[o.paper]
      back.width = w
      back.height = h
      const c = back.getContext('2d')!
      c.fillStyle = paper.bg
      c.fillRect(0, 0, w, h)
      c.strokeStyle = paper.mark
      c.lineWidth = 4
      c.strokeRect(50, 50, w - 100, h - 100)
      c.fillStyle = paper.ink
      const sent = letter.current
      if (sent) {
        // The back of a postcard carries the message and who sent it.
        c.textAlign = 'left'
        let size = 56
        let lines: string[]
        for (;;) {
          c.font = `${size}px "Libre Caslon Text", Georgia, serif`
          lines = sent.message.split('\n').flatMap((part) => (part ? wrapText(c, part, w - 220) : ['']))
          if (lines.length * size * 1.45 <= h - 420 || size <= 22) break
          size -= 3
        }
        lines.forEach((l, i) => c.fillText(l, 110, 190 + i * size * 1.45))
        c.font = 'italic 52px "Libre Caslon Text", Georgia, serif'
        c.textAlign = 'right'
        c.fillText(sent.sender, w - 110, h - 140)
      } else {
        c.textAlign = 'center'
        c.font = '96px "Libre Caslon Text", Georgia, serif'
        c.fillText('QuoteGen', w / 2, h / 2)
        c.font = '34px "Libre Franklin", Arial, sans-serif'
        c.fillStyle = paper.soft
        c.fillText(q.source.length > 52 ? `${q.source.slice(0, 50)}…` : q.source, w / 2, h / 2 + 80)
      }
      // A texture cannot change size once uploaded, so a new format gets new textures.
      if (shape !== o.format) {
        shape = o.format
        frontMap.dispose()
        backMap.dispose()
        faceA.map = frontMap = texture(front)
        faceB.map = backMap = texture(back)
        const scale = 3 / Math.max(w, h)
        box = { w: w * scale, h: h * scale }
        card.scale.set(box.w, box.h, 0.035)
        fit()
      }
      frontMap.needsUpdate = backMap.needsUpdate = true
      request()
    }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      fit()
      request()
    }
    const sizes = new ResizeObserver(resize)
    sizes.observe(el)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    })
    seen.observe(el)

    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, tx: turn.tx, ty: turn.ty }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      turn.ty = drag.ty + (e.clientX - drag.x) * 0.012
      turn.tx = Math.max(-0.5, Math.min(0.5, drag.tx + (e.clientY - drag.y) * 0.006))
      request()
    }
    const up = () => {
      if (!drag) return
      drag = null
      // Settle facing the reader, on whichever side is nearer.
      turn.ty = Math.round(turn.ty / Math.PI) * Math.PI - 0.22
      turn.tx = -0.04
      request()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      turn.ty += e.key === 'ArrowLeft' ? -Math.PI : Math.PI
      request()
    }
    flip.current = () => {
      turn.ty += Math.PI
      request()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('keydown', key)

    let gone = false
    Promise.all(CARD_FONTS.map((f) => document.fonts.load(f))).finally(() => {
      if (!gone) update.current(latest.current.quote, latest.current.options)
    })

    return () => {
      gone = true
      update.current = () => {}
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('keydown', key)
      dispose(scene)
      edge.dispose()
      frontMap.dispose()
      backMap.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    update.current(quote, options)
    if (failed && flat.current) drawCard(flat.current, quote, options)
  }, [quote, options, failed])

  useEffect(() => {
    if (flips !== flipped.current) flip.current()
    flipped.current = flips
  }, [flips])

  const label = `Card preview: ${quote.text} ${quote.author}`
  if (failed) return <canvas ref={flat} className="card-flat" role="img" aria-label={label} />
  return <div ref={host} className="card-stage" role="img" aria-label={label} tabIndex={0} title="Drag to turn the card" />
}

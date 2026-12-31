import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { coil, makeSky, publishSlashes, spray, sweep } from './effects.js'
import { leather, parchment, steel, wrap } from './textures.js'

const metal = (color, extra) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.25, ...extra })

const BLADE_LENGTH = 3.4
const curveAt = (t) => 0.34 * t * t

// A curved blade with a raised ridge: rows of spine, ridge and edge points.
function bladeGeometry() {
  const positions = []
  const uvs = []
  const index = []
  const rows = 60
  for (let i = 0; i <= rows; i += 1) {
    const t = i / rows
    const taper = t < 0.9 ? 1 - t * 0.22 : (1 - t) * 7.8
    const x = curveAt(t)
    const y = t * BLADE_LENGTH
    const half = 0.12 * taper
    const thick = 0.035 * taper
    const points = [[-half, 0, 0], [-half * 0.2, thick, 0.35], [half, 0, 1], [-half * 0.2, -thick, 0.35]]
    points.forEach(([dx, z, u]) => {
      positions.push(x + dx, y, z)
      uvs.push(u, t)
    })
  }
  for (let i = 0; i < rows; i += 1) {
    for (let side = 0; side < 4; side += 1) {
      const a = i * 4 + side
      const b = i * 4 + ((side + 1) % 4)
      index.push(a, b, a + 4, b, b + 4, a + 4)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  const flat = geometry.toNonIndexed() // keeps the ridge line crisp
  flat.computeVertexNormals()
  geometry.dispose()
  return flat
}

function makeKatana() {
  const katana = new THREE.Group()
  const gold = metal('#c99a3d', { roughness: 0.35 })
  const iron = metal('#2a2a30', { roughness: 0.55 })
  const add = (geometry, material, y = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.y = y
    katana.add(mesh)
    return mesh
  }

  add(bladeGeometry(), metal('#ffffff', { map: steel(), roughness: 0.16, side: THREE.DoubleSide }), 0.1)
  add(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 4), gold, 0.1).scale.z = 0.45 // blade collar
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 8), iron).scale.z = 0.8 // guard
  const rim = add(new THREE.TorusGeometry(0.3, 0.022, 8, 8), gold)
  rim.rotation.x = Math.PI / 2
  rim.scale.y = 0.8

  const grip = add(new THREE.CylinderGeometry(0.095, 0.11, 1.15, 24), new THREE.MeshStandardMaterial({ map: wrap(), roughness: 0.85 }), -0.62)
  grip.scale.z = 0.75
  add(new THREE.CylinderGeometry(0.112, 0.112, 0.07, 24), gold, -0.07).scale.z = 0.78
  add(new THREE.CylinderGeometry(0.115, 0.09, 0.12, 24), gold, -1.25).scale.z = 0.78

  katana.children.forEach((part) => (part.position.y -= 1))
  return katana
}

// A flat panel hinged on the spine (the y axis), reaching to one side.
function leaf(width, height, material, side, z) {
  const hinge = new THREE.Group()
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
  mesh.position.set((side * width) / 2, 0, z)
  hinge.add(mesh)
  return hinge
}

function makeGrimoire() {
  const book = new THREE.Group()
  const gold = metal('#c99a3d', { roughness: 0.35 })
  const cover = new THREE.MeshStandardMaterial({ map: leather(), roughness: 0.65, metalness: 0.1, side: THREE.DoubleSide })
  const paper = (withSigil) => new THREE.MeshStandardMaterial({ map: parchment(withSigil), roughness: 0.95, side: THREE.DoubleSide })
  const edges = new THREE.MeshStandardMaterial({ color: '#b99a66', roughness: 1 })

  const halves = [-1, 1].map((side) => {
    const half = new THREE.Group()
    const add = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(side * x, y, z)
      half.add(mesh)
      return mesh
    }
    add(new THREE.BoxGeometry(1.3, 1.78, 0.08), cover, 0.65, 0, -0.1)
    add(new THREE.BoxGeometry(1.18, 1.64, 0.14), edges, 0.59, 0, 0)
    add(new THREE.PlaneGeometry(1.18, 1.64), paper(side < 0), 0.59, 0, 0.072)
    for (const y of [-0.82, 0.82]) add(new THREE.OctahedronGeometry(0.11), gold, 1.24, y, -0.08)
    half.rotation.y = -side * 0.3
    book.add(half)
    return half
  })

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.82, 16), cover)
  spine.position.z = -0.12
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), metal('#ff3b30', { emissive: '#8a0f1a', emissiveIntensity: 1.5 }))
  gem.position.set(0, -1.02, -0.05)

  const flipping = [0, 1, 2].map(() => leaf(1.14, 1.6, paper(false), 1, 0))
  flipping.forEach((page) => (page.position.z = 0.09))

  const rings = [1.5].map((radius) => {
    const ring = new THREE.Group()
    const material = new THREE.MeshBasicMaterial({ color: '#ff5a36', transparent: true, opacity: 0.75 })
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 8, 120), material))
    for (let k = 0; k < 24; k += 1) {
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.09, 0.015), material)
      const angle = (k / 24) * Math.PI * 2
      rune.position.set(Math.cos(angle) * (radius - 0.08), Math.sin(angle) * (radius - 0.08), 0)
      rune.rotation.z = angle + (k % 3) * 0.7
      ring.add(rune)
    }
    ring.rotation.x = Math.PI / 2.3
    ring.position.y = -1
    return ring
  })

  book.add(spine, gem, ...flipping, ...rings)
  return { book, halves, flipping, rings }
}

export default function Relics() {
  const ref = useRef(null)

  useEffect(() => {
    const holder = ref.current
    let renderer
    try {
      publishSlashes()
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    } catch {
      return undefined // no WebGL: the page works without the 3D relics
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    holder.appendChild(renderer.domElement)

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.z = 12

    const blue = new THREE.PointLight('#38bdf8', 40)
    blue.position.set(-5, 2, 3)
    const red = new THREE.PointLight('#ff3b30', 40)
    red.position.set(5, 2, 3)
    const sun = new THREE.DirectionalLight('#ffffff', 2)
    sun.position.set(1, 3, 5)
    scene.add(new THREE.AmbientLight('#ffffff', 0.25), blue, red, sun)

    const katana = makeKatana()
    const { book, flipping, rings } = makeGrimoire()

    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = room.texture // gives the metal something to reflect
    scene.environmentIntensity = 0.45
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    const sky = makeSky()
    const waterCoil = coil('water', { radius: 0.62, from: -1.1, to: 2.5, turns: 2.4, width: 0.75 })
    katana.add(waterCoil, spray('#9fdcff', 90, 2.2))
    const darkCoil = coil('dark', { radius: 1.45, from: -1.5, to: 0.9, turns: 1.7, width: 0.7, phase: 2 })
    book.add(darkCoil, spray('#ff6a3d', 90, 2.4))

    // Two slashes that clash under the title; drawn in -1..1 and stretched to the screen.
    const clash = new THREE.Group()
    const waterSweep = sweep('water', [[-1.25, 0.1], [-0.95, -0.35], [-0.5, -0.72], [-0.12, -0.74], [0.08, -0.56]], 0.24)
    const darkSweep = sweep('dark', [[1.25, 0.1], [0.95, -0.35], [0.5, -0.76], [0.12, -0.7], [-0.06, -0.5]], 0.24)
    darkSweep.position.z = -0.01
    clash.add(waterSweep, darkSweep)
    clash.position.z = -1.5
    const flowing = [sky, waterCoil, darkCoil, waterSweep, darkSweep]
    scene.add(sky, clash, katana, book)

    const pointer = { x: 0, y: 0 }
    const move = (e) => Object.assign(pointer, { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 })
    addEventListener('pointermove', move)

    let base = 0
    const draw = (ms = 0) => {
      const t = ms / 1000
      flowing.forEach((mesh) => (mesh.material.uniforms.uTime.value = t))
      sky.material.uniforms.uPointer.value.set(pointer.x, -pointer.y)
      katana.position.y = base + Math.sin(t * 1.3) * 0.15
      katana.rotation.set(pointer.y * 0.6, Math.sin(t * 0.8) * 0.45 + pointer.x, -0.75)
      book.position.y = base + Math.sin(t * 1.1 + 2) * 0.18
      book.rotation.set(-0.35 + pointer.y * 0.5, -0.3 + Math.sin(t * 0.6) * 0.3 + pointer.x, 0.08)
      flipping.forEach((page, i) => {
        page.rotation.y = -0.32 - (((t * 0.45 + i / 3) % 1) * (Math.PI - 0.64))
      })
      rings.forEach((ring) => (ring.rotation.z = t))
      renderer.render(scene, camera)
    }

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = holder
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      sky.material.uniforms.uAspect.value = camera.aspect
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(20)) * camera.position.z
      const halfWidth = halfHeight * camera.aspect
      const narrow = width < 800
      const depth = 1 - clash.position.z / camera.position.z
      clash.scale.set(halfWidth * depth, halfHeight * depth, 1)
      const x = halfWidth * (narrow ? 0.62 : 0.66)
      base = halfHeight * (narrow ? 0.6 : 0.12)
      katana.position.x = -x * (narrow ? 0.82 : 1)
      book.position.x = x
      katana.scale.setScalar(narrow ? 0.38 : 1.15)
      book.scale.setScalar(narrow ? 0.32 : 1.02)
      draw()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(holder)

    // Animate only while the hero is on screen.
    const visible = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting && !reduce ? draw : null))
    visible.observe(holder)

    return () => {
      removeEventListener('pointermove', move)
      observer.disconnect()
      visible.disconnect()
      renderer.setAnimationLoop(null)
      scene.traverse((object) => {
        object.geometry?.dispose()
        object.material?.map?.dispose()
        object.material?.dispose()
      })
      room.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={ref} className="relics" aria-hidden="true" />
}

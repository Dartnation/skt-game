import * as THREE from 'three'
import { FLOOR_Y } from './data'
import { buildHanged } from './casperPortrait'

export type ObdKind = 'scare' | 'id' | 'empty'
export type ObdCue = { kind: 'creak' | 'feelgood' | 'sprint'; x: number; y: number; z: number }

export interface ObdFrame {
  id: string
  kind: ObdKind
  mount: THREE.Group
  door: THREE.Group
  light: THREE.PointLight
  interior: THREE.Group
  card: THREE.Object3D | null
  figure: THREE.Group | null
  phase: 'shut' | 'swing' | 'done'
  open: number
  scareT: number
  ran: boolean
  from: THREE.Vector3
  to: THREE.Vector3
}

const DEPTH = 0.82
const ROOM_W = 1.12
const ROOM_TOP = 0.78
const ROOM_BOTTOM = -1.5

const FLOOR = FLOOR_Y[1]
const OUTER_W = 0.9
const OUTER_H = 1.2

/** Four framed photos on the autopsy walls, clear of doors and furniture. */
export function mountObdFrames(scene: THREE.Scene): ObdFrame[] {
  const specs: { id: string; file: string; kind: ObdKind; x: number; z: number; yaw: number }[] = [
    { id: 'obd_north', file: 'obd-1.png', kind: 'scare', x: 27.4, z: 11.87, yaw: Math.PI },
    { id: 'obd_south', file: 'obd-2.png', kind: 'id', x: 28.6, z: 0.13, yaw: 0 },
    { id: 'obd_west', file: 'obd-3.png', kind: 'empty', x: 24.13, z: 9.35, yaw: Math.PI / 2 },
    { id: 'obd_east', file: 'obd-4.png', kind: 'empty', x: 35.87, z: 3.35, yaw: -Math.PI / 2 },
  ]
  return specs.map((spec) => buildFrame(scene, spec))
}

export function resetObdFrames(frames: ObdFrame[]): void {
  for (const frame of frames) {
    frame.phase = 'shut'
    frame.open = 0
    frame.scareT = -1
    frame.ran = false
    frame.door.rotation.y = 0
    frame.light.intensity = 0
    frame.interior.visible = false
    if (frame.card) frame.card.visible = false
    if (frame.figure) {
      frame.figure.visible = false
      frame.figure.position.copy(frame.from)
      frame.figure.scale.setScalar(1)
    }
  }
}

/** Closets stand out from the autopsy walls. Their boxes keep the player from walking through them. */
export function obdClosetBoxes(): { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; id: string }[] {
  const specs = [
    { id: 'obd_north', x: 27.4, z: 11.87, yaw: Math.PI },
    { id: 'obd_south', x: 28.6, z: 0.13, yaw: 0 },
    { id: 'obd_west', x: 24.13, z: 9.35, yaw: Math.PI / 2 },
    { id: 'obd_east', x: 35.87, z: 3.35, yaw: -Math.PI / 2 },
  ]
  const half = ROOM_W / 2
  return specs.map((spec) => {
    const intoX = Math.sin(spec.yaw)
    const intoZ = Math.cos(spec.yaw)
    const x1 = spec.x + intoX * DEPTH
    const z1 = spec.z + intoZ * DEPTH
    const padX = Math.abs(intoZ) * half
    const padZ = Math.abs(intoX) * half
    return {
      id: spec.id,
      minX: Math.min(spec.x, x1) - padX,
      maxX: Math.max(spec.x, x1) + padX,
      minY: FLOOR,
      maxY: FLOOR + 2.4,
      minZ: Math.min(spec.z, z1) - padZ,
      maxZ: Math.max(spec.z, z1) + padZ,
    }
  })
}

/** Swings a door, then runs the one lunge. Returns sounds that should start this frame. */
export function stepObdFrames(frames: ObdFrame[], dt: number, player: { x: number; y: number; z: number }, idTaken: boolean): ObdCue[] {
  const cues: ObdCue[] = []
  for (const frame of frames) {
    if (frame.phase === 'swing') {
      frame.open = Math.min(1, frame.open + dt / 0.55)
      frame.door.rotation.y = ease(frame.open) * 1.95
      frame.light.intensity = frame.open * (frame.kind === 'scare' ? 4.2 : 1.8)
      if (frame.open >= 1) frame.phase = 'done'
    }
    const revealed = frame.open > 0.22
    frame.interior.visible = revealed
    if (frame.card) frame.card.visible = revealed && !idTaken
    if (frame.kind === 'scare' && frame.figure && frame.phase !== 'shut' && !frame.ran) {
      if (frame.open > 0.3) frame.figure.visible = true
      if (frame.scareT < 0 && frame.open > 0.72) {
        frame.scareT = 0
        aimLunge(frame, player)
        const at = frame.mount.position
        cues.push({ kind: 'feelgood', x: at.x, y: at.y, z: at.z })
      }
    }
    if (frame.kind === 'scare' && frame.scareT >= 0 && frame.figure && !frame.ran && stepLunge(frame, dt)) {
      frame.ran = true
      const at = frame.figure.position
      cues.push({ kind: 'sprint', x: at.x, y: at.y, z: at.z })
    }
  }
  return cues
}

export function openObdFrame(frame: ObdFrame): ObdCue | null {
  if (frame.phase !== 'shut') return null
  frame.phase = 'swing'
  frame.open = 0
  const at = frame.mount.position
  return { kind: 'creak', x: at.x, y: at.y, z: at.z }
}

function buildFrame(scene: THREE.Scene, spec: { id: string; file: string; kind: ObdKind; x: number; z: number; yaw: number }): ObdFrame {
  const mount = new THREE.Group()
  mount.name = spec.id
  mount.position.set(spec.x, FLOOR + 1.58, spec.z)
  mount.rotation.y = spec.yaw
  scene.add(mount)

  const wood = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.55, metalness: 0.08 })
  const brass = new THREE.MeshStandardMaterial({ color: '#8a7044', roughness: 0.38, metalness: 0.62 })
  const dark = new THREE.MeshStandardMaterial({ color: '#100e0c', roughness: 0.92 })
  const lip = 0.045
  const rail = (w: number, h: number, x: number, y: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), wood)
    mesh.position.set(x, y, 0)
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }

  const hingeX = OUTER_W / 2
  const door = new THREE.Group()
  door.position.set(hingeX, 0, DEPTH)
  mount.add(door)
  const panel = new THREE.Group()
  panel.position.x = -hingeX
  door.add(panel)
  panel.add(rail(OUTER_W + lip * 2, lip, 0, OUTER_H / 2 + lip / 2))
  panel.add(rail(OUTER_W + lip * 2, lip, 0, -OUTER_H / 2 - lip / 2))
  panel.add(rail(lip, OUTER_H, -OUTER_W / 2 - lip / 2, 0))
  panel.add(rail(lip, OUTER_H, OUTER_W / 2 + lip / 2, 0))
  const backing = new THREE.Mesh(new THREE.BoxGeometry(OUTER_W, OUTER_H, 0.02), dark)
  backing.position.z = -0.01
  panel.add(backing)
  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 1.02),
    new THREE.MeshStandardMaterial({ color: '#2a241c', roughness: 0.62, emissive: '#fff4e4', emissiveIntensity: 0.2 }),
  )
  photo.position.z = 0.02
  panel.add(photo)
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.03), brass)
  handle.position.set(-OUTER_W / 2 + 0.08, 0, 0.04)
  panel.add(handle)
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), brass)
  pin.rotation.x = Math.PI / 2
  pin.position.set(hingeX - OUTER_W / 2, 0, 0)
  panel.add(pin)

  const closet = buildCloset(mount, spec.kind, dark)

  const spot = new THREE.SpotLight('#fff1d4', 7.5, 2.6, 0.55, 0.4, 1)
  spot.position.set(0, OUTER_H / 2 + 0.28, DEPTH + 0.36)
  spot.target.position.set(0, 0, DEPTH)
  mount.add(spot, spot.target)
  const nicheLight = new THREE.PointLight('#ffd8a8', 0, 2.4, 2)
  nicheLight.position.set(0, 0, DEPTH * 0.45)
  mount.add(nicheLight)

  const loader = new THREE.TextureLoader()
  loader.load(import.meta.env.BASE_URL + 'photos/' + spec.file, (tex) => {
    const image = tex.image as { width?: number; height?: number }
    const aspect = image.width && image.height ? image.width / image.height : 0.68
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const material = photo.material as THREE.MeshStandardMaterial
    material.map = tex
    material.emissiveMap = tex
    material.emissiveIntensity = 0.82
    material.color.set('#ffffff')
    material.needsUpdate = true
    const height = 1.02
    const width = Math.min(OUTER_W - 0.08, height * aspect)
    photo.scale.set(width / 0.74, height / 1.02, 1)
  })

  let figure: THREE.Group | null = null
  if (spec.kind === 'scare') {
    const made = buildHanged()
    figure = made.body
    figure.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.geometry instanceof THREE.TorusGeometry) mesh.visible = false
    })
    const head = figure.getObjectByName('hang-head')
    if (head) head.rotation.z = 0.12
    figure.visible = false
    scene.add(figure)
  }

  const frame: ObdFrame = {
    id: spec.id,
    kind: spec.kind,
    mount,
    door,
    light: nicheLight,
    interior: closet.interior,
    card: closet.card,
    figure,
    phase: 'shut',
    open: 0,
    scareT: -1,
    ran: false,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
  }
  const niche = new THREE.Vector3(0, -0.3, DEPTH * 0.42)
  mount.localToWorld(niche)
  frame.from.copy(niche)
  if (figure) figure.position.copy(niche)
  return frame
}

function buildCloset(mount: THREE.Group, kind: ObdKind, dark: THREE.Material): { interior: THREE.Group; card: THREE.Object3D | null } {
  const shell = new THREE.MeshStandardMaterial({ color: '#14110e', roughness: 0.94 })
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material = shell) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mount.add(mesh)
  }
  const tall = ROOM_TOP - ROOM_BOTTOM
  const midY = (ROOM_TOP + ROOM_BOTTOM) / 2
  const midZ = DEPTH / 2
  add(ROOM_W, tall, 0.05, 0, midY, 0.03)
  add(0.05, tall, DEPTH, -ROOM_W / 2, midY, midZ)
  add(0.05, tall, DEPTH, ROOM_W / 2, midY, midZ)
  add(ROOM_W, 0.05, DEPTH, 0, ROOM_BOTTOM, midZ)
  add(ROOM_W, 0.05, DEPTH, 0, ROOM_TOP, midZ)
  const frontZ = DEPTH - 0.03
  const holeW = OUTER_W - 0.06
  const holeH = OUTER_H - 0.06
  const sideW = (ROOM_W - holeW) / 2
  add(ROOM_W, (ROOM_TOP - holeH / 2), 0.04, 0, (ROOM_TOP + holeH / 2) / 2, frontZ, dark)
  add(ROOM_W, (-ROOM_BOTTOM - holeH / 2), 0.04, 0, (ROOM_BOTTOM - holeH / 2) / 2, frontZ, dark)
  add(sideW, holeH, 0.04, -(holeW + ROOM_W) / 4, 0, frontZ, dark)
  add(sideW, holeH, 0.04, (holeW + ROOM_W) / 4, 0, frontZ, dark)
  const interior = new THREE.Group()
  interior.visible = false
  mount.add(interior)
  let card: THREE.Object3D | null = null
  if (kind === 'id') {
    card = idCard()
    card.position.set(0, -0.22, DEPTH * 0.48)
    interior.add(card)
  }
  return { interior, card }
}

function idCard(): THREE.Group {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#efe6d2'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#6a1824'
    ctx.fillRect(0, 0, 18, canvas.height)
    ctx.fillStyle = '#2a2118'
    ctx.font = '700 54px Georgia, serif'
    ctx.fillText('LABORATORIET', 40, 78)
    ctx.font = '700 92px Georgia, serif'
    ctx.fillText('ID', 40, 190)
    ctx.font = '36px Georgia, serif'
    ctx.fillStyle = '#5c4030'
    ctx.fillText('GÆST', 40, 250)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const group = new THREE.Group()
  const face = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.008),
    new THREE.MeshStandardMaterial({ map, roughness: 0.72, emissive: '#fff6ea', emissiveMap: map, emissiveIntensity: 0.35 }),
  )
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.16, 0.08),
    new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.6 }),
  )
  stand.position.y = -0.16
  face.position.y = 0.02
  group.add(face, stand)
  return group
}

function aimLunge(frame: ObdFrame, player: { x: number; z: number }): void {
  const niche = frame.from
  const dir = new THREE.Vector3(player.x - niche.x, 0, player.z - niche.z)
  const len = dir.length() || 1
  dir.multiplyScalar(1 / len)
  const travel = Math.min(2.15, Math.max(0.7, len - 1.05))
  frame.to.set(niche.x + dir.x * travel, FLOOR + 1.34, niche.z + dir.z * travel)
}

/** Bursts out of the closet and holds. Returns true once the sprint should take over. */
function stepLunge(frame: ObdFrame, dt: number): boolean {
  const figure = frame.figure
  if (!figure) return false
  frame.scareT += dt
  const t = frame.scareT
  const burst = Math.min(1, t / 0.16)
  const u = 1 - Math.pow(1 - burst, 3)
  figure.visible = true
  figure.position.lerpVectors(frame.from, frame.to, u)
  figure.scale.setScalar(0.92 + u * 0.34)
  figure.rotation.y = Math.atan2(frame.to.x - frame.from.x, frame.to.z - frame.from.z)
  figure.rotation.x = 0.22 * u
  const reach = -1.45 * u
  const armL = figure.getObjectByName('hang-arm-l')
  const armR = figure.getObjectByName('hang-arm-r')
  const legL = figure.getObjectByName('hang-leg-l')
  const legR = figure.getObjectByName('hang-leg-r')
  if (armL) armL.rotation.x = reach
  if (armR) armR.rotation.x = reach
  if (legL) legL.rotation.x = 0.55 * u
  if (legR) legR.rotation.x = -0.2 * u
  return t > 0.9
}

function ease(u: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3)
}

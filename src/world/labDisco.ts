import * as THREE from 'three'
import type { AABB } from '../physics/Collision'
import { FLOOR_Y } from './data'
import { buildHanged } from './casperPortrait'

/** Sunken floor in the laboratorium, the third room on floor 1. */
const Y = FLOOR_Y[1]
const DROP = 0.7
const PIT = Y - DROP

const WALL_X = 20.82
const OPEN_Z0 = 4.62
const OPEN_Z1 = 7.38
const PIT_X0 = 14.45
const PIT_X1 = 19.05
const PIT_Z0 = 3.15
const PIT_Z1 = 8.15
const STAIR_Z0 = 4.7
const STAIR_Z1 = 7.3
const WEST_X1 = 15.25
const NORTH_X0 = 15.45
const NORTH_X1 = 17.05
const NORTH_Z1 = 8.55

const CX = (WEST_X1 + PIT_X1) / 2
const CZ = (PIT_Z0 + PIT_Z1) / 2

export function discoHoles(): { x: number; z: number; w: number; d: number }[] {
  return [
    { x: PIT_X0, z: PIT_Z0, w: PIT_X1 - PIT_X0, d: PIT_Z1 - PIT_Z0 },
    { x: PIT_X1, z: STAIR_Z0, w: WALL_X - PIT_X1, d: STAIR_Z1 - STAIR_Z0 },
    { x: NORTH_X0, z: PIT_Z1, w: NORTH_X1 - NORTH_X0, d: NORTH_Z1 - PIT_Z1 },
  ]
}

/** Walk height inside the disco. Null keeps the normal floor, including the room below. */
export function discoFloorY(x: number, z: number, currentY: number): number | null {
  if (currentY < Y - 1.6 || currentY > Y + 1.2) return null
  if (x < 12 || x > 24 || z < 0 || z > 12) return null
  if (x >= PIT_X1 && x <= WALL_X && z >= STAIR_Z0 && z <= STAIR_Z1) {
    const t = (WALL_X - x) / (WALL_X - PIT_X1)
    return Y - DROP * t
  }
  if (x >= NORTH_X0 && x <= NORTH_X1 && z >= PIT_Z1 && z <= NORTH_Z1) {
    const t = (NORTH_Z1 - z) / (NORTH_Z1 - PIT_Z1)
    return Y - DROP * t
  }
  if (x >= PIT_X0 && x <= WEST_X1 && z >= PIT_Z0 && z <= PIT_Z1) {
    const t = (x - PIT_X0) / (WEST_X1 - PIT_X0)
    return Y - DROP * t
  }
  if (x >= WEST_X1 && x <= PIT_X1 && z >= PIT_Z0 && z <= PIT_Z1) return PIT
  return null
}

/** The flat floor the dancers stand on, not the stairs. */
export function danceFloor(x: number, z: number, y: number): boolean {
  const h = discoFloorY(x, z, y)
  if (h === null) return false
  return h <= PIT + 0.08 && x >= WEST_X1 + 0.15 && x <= PIT_X1 - 0.15 && z >= PIT_Z0 + 0.15 && z <= PIT_Z1 - 0.15
}

/** Rope and the other ways down. Removed once the guard has checked the ID. */
export function discoGateBoxes(): AABB[] {
  const y0 = Y
  const y1 = Y + 1.25
  return [
    { minX: 19.2, maxX: 21.02, minY: y0, maxY: y1, minZ: 4.9, maxZ: 7.15, id: 'disco-rope' },
    { minX: 14.4, maxX: 15.4, minY: y0, maxY: y1, minZ: PIT_Z0 + 0.2, maxZ: PIT_Z1 - 0.2, id: 'disco-rope' },
    { minX: NORTH_X0 + 0.08, maxX: NORTH_X1 - 0.08, minY: y0, maxY: y1, minZ: 8.18, maxZ: 8.5, id: 'disco-rope' },
  ]
}

export function discoColliders(): AABB[] {
  const wallY0 = Y
  const wallY1 = Y + 2.55
  const lip = PIT + 1.05
  const boxes: AABB[] = [
    { minX: WALL_X - 0.12, maxX: WALL_X + 0.12, minY: wallY0, maxY: wallY1, minZ: 0.28, maxZ: OPEN_Z0, id: 'disco-wall' },
    { minX: WALL_X - 0.12, maxX: WALL_X + 0.12, minY: wallY0, maxY: wallY1, minZ: OPEN_Z1, maxZ: 11.72, id: 'disco-wall' },
    { minX: PIT_X0, maxX: PIT_X1, minY: PIT, maxY: lip, minZ: PIT_Z0 - 0.08, maxZ: PIT_Z0 + 0.1, id: 'disco-curb' },
    { minX: PIT_X0, maxX: NORTH_X0, minY: PIT, maxY: lip, minZ: PIT_Z1 - 0.1, maxZ: PIT_Z1 + 0.08, id: 'disco-curb' },
    { minX: NORTH_X1, maxX: PIT_X1, minY: PIT, maxY: lip, minZ: PIT_Z1 - 0.1, maxZ: PIT_Z1 + 0.08, id: 'disco-curb' },
  ]
  return boxes
}

interface Dancer {
  root: THREE.Group
  arms: THREE.Object3D[]
  legs: THREE.Object3D[]
  phase: number
  base: number
  yaw: number
  homeX: number
  homeZ: number
  flee: boolean
  settled: boolean
  path: { x: number; z: number }[]
  pathI: number
}

export interface LabDisco {
  guard: { x: number; y: number; z: number }
  guardArm: THREE.Object3D | null
  rope: THREE.Object3D
  lights: THREE.PointLight[]
  fixtures: THREE.Mesh[]
  dancers: Dancer[]
  center: THREE.Group
  ball: THREE.Object3D
  tiles: THREE.MeshStandardMaterial[]
  floorMat: THREE.MeshStandardMaterial
}

export function mountLabDisco(scene: THREE.Scene): LabDisco {
  const root = new THREE.Group()
  root.name = 'lab-disco'
  scene.add(root)

  const dark = new THREE.MeshStandardMaterial({ color: '#100e12', roughness: 0.94 })
  const stepMat = new THREE.MeshStandardMaterial({ color: '#1a171c', roughness: 0.88 })
  const floorMat = new THREE.MeshStandardMaterial({ color: '#120814', emissive: '#4a1238', emissiveIntensity: 0.22, roughness: 0.6, metalness: 0.14 })
  const tileColors = ['#3a1028', '#102830', '#2a220c', '#1a1030']
  const tiles: THREE.MeshStandardMaterial[] = tileColors.map((color) => new THREE.MeshStandardMaterial({
    color: '#07060a',
    emissive: color,
    emissiveIntensity: 0.15,
    roughness: 0.55,
    metalness: 0.12,
  }))

  const pit = new THREE.Mesh(new THREE.BoxGeometry(PIT_X1 - WEST_X1, 0.08, PIT_Z1 - PIT_Z0), floorMat)
  pit.position.set((WEST_X1 + PIT_X1) / 2, PIT + 0.04, CZ)
  pit.receiveShadow = true
  root.add(pit)
  skirt(root, dark)

  const spots: { x: number; z: number }[] = []
  for (let i = 0; i < 4; i++) {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x0 = WEST_X1 + 0.35 + col * ((PIT_X1 - WEST_X1) * 0.42)
    const z0 = PIT_Z0 + 0.45 + row * ((PIT_Z1 - PIT_Z0) * 0.38)
    spots.push({ x: x0, z: z0 })
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 0.85), tiles[i])
    tile.position.set(x0, PIT + 0.09, z0)
    root.add(tile)
  }

  stepsAlongX(root, stepMat, WALL_X, PIT_X1, STAIR_Z0, STAIR_Z1)
  stepsAlongX(root, stepMat, PIT_X0, WEST_X1, PIT_Z0, PIT_Z1)
  stepsAlongZ(root, stepMat, NORTH_X0, NORTH_X1, NORTH_Z1, PIT_Z1)

  const wall = new THREE.MeshStandardMaterial({ color: '#121014', roughness: 0.9 })
  addWall(root, wall, 0.28, OPEN_Z0)
  addWall(root, wall, OPEN_Z1, 11.72)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, OPEN_Z1 - OPEN_Z0), wall)
  lintel.position.set(WALL_X, Y + 2.34, (OPEN_Z0 + OPEN_Z1) / 2)
  root.add(lintel)

  const dancers: Dancer[] = [
    { x: 16.2, z: 4.95 },
    { x: 18.15, z: 5.05 },
    { x: 16.35, z: 6.45 },
    { x: 18.05, z: 6.35 },
  ].map((at, index) => placeDancer(root, at.x, at.z, index))

  const center = placeHanging(root)
  const ball = discoBall(root)

  const colors = ['#ff2d6a', '#3de2ff', '#ffe14a', '#9a4dff']
  const lights: THREE.PointLight[] = []
  const fixtures: THREE.Mesh[] = []
  spots.forEach((at, index) => {
    const lamp = new THREE.PointLight(colors[index], 0, 8.5, 1.45)
    lamp.position.set(at.x, Y + 3.05, at.z)
    root.add(lamp)
    lights.push(lamp)
    const can = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: '#0c0c0e', emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.4 }),
    )
    can.position.set(at.x, Y + 3.32, at.z)
    root.add(can)
    fixtures.push(can)
  })

  const guardAt = { x: WALL_X + 0.48, y: Y, z: OPEN_Z1 - 0.42 }
  const guard = figure(true)
  guard.body.position.set(guardAt.x, Y + 1.28, guardAt.z)
  guard.body.rotation.y = Math.PI / 2
  const raised = guard.body.getObjectByName('hang-arm-r')
  if (raised) raised.rotation.x = -0.9
  root.add(guard.body)
  const rope = velvetRope(root)

  return { guard: guardAt, guardArm: raised ?? null, rope, lights, fixtures, dancers, center, ball, tiles, floorMat }
}

/** The four dancers leave the floor and head west into the archive. */
export function releaseDancers(disco: LabDisco): void {
  disco.dancers.forEach((dancer, index) => {
    if (dancer.settled) return
    const lane = (index - 1.5) * 0.55
    dancer.path = [
      { x: 15.05, z: 6 + lane * 0.35 },
      { x: 12.35, z: 6 + lane * 0.16 },
      { x: 8.4, z: 4.2 + index * 1.2 },
    ]
    dancer.pathI = 0
    dancer.flee = true
    dancer.root.visible = true
  })
}

export function stepLabDisco(disco: LabDisco, t: number, live: boolean, soft: boolean, ropeOpen: number, dt: number): void {
  const beat = t * 6.5
  disco.rope.rotation.x = Math.min(1, Math.max(0, ropeOpen)) * 1.55
  if (disco.guardArm) disco.guardArm.rotation.x = -0.9 * (1 - Math.min(1, Math.max(0, ropeOpen)))
  for (const dancer of disco.dancers) {
    if (dancer.settled || !dancer.root.visible) continue
    if (dancer.flee) {
      stepFlee(dancer, dt)
      continue
    }
    const hop = live ? Math.abs(Math.sin(beat + dancer.phase)) * 0.075 : Math.abs(Math.sin(t * 0.8 + dancer.phase)) * 0.02
    dancer.root.position.y = dancer.base + hop
    dancer.root.rotation.y = dancer.yaw + Math.sin(t * 1.6 + dancer.phase) * (live ? 0.42 : 0.08)
    dancer.arms.forEach((arm, index) => {
      arm.rotation.x = Math.sin(beat + dancer.phase + index * Math.PI) * (live ? 0.85 : 0.12)
    })
  }
  disco.center.rotation.y = Math.sin(t * 0.35) * 0.2
  disco.center.rotation.z = Math.sin(t * 0.7) * 0.05
  disco.ball.rotation.y = t * 0.4

    disco.lights.forEach((lamp, index) => {
      lamp.visible = live
      if (!live) {
        lamp.intensity = 0
        const mat = disco.fixtures[index]?.material
        if (mat instanceof THREE.MeshStandardMaterial) mat.emissiveIntensity = 0.04
        return
      }
    const wave = Math.sin(beat + index * 1.4)
    const flash = soft ? 0.7 + Math.abs(wave) * 0.45 : wave > 0.72 ? 1.9 : 0.42 + Math.abs(wave) * 0.35
    lamp.intensity = flash * 20
    lamp.color.set(flash > 1.2 ? '#f4f7ff' : ['#ff2d6a', '#3de2ff', '#ffe14a', '#9a4dff'][index])
    const mat = disco.fixtures[index]?.material
    if (mat instanceof THREE.MeshStandardMaterial) mat.emissiveIntensity = 0.15 + flash * 1.4
  })
  disco.tiles.forEach((mat, index) => {
    const wave = Math.sin(beat + index)
    mat.emissiveIntensity = live ? (soft ? 0.4 + Math.abs(wave) * 0.35 : 0.35 + Math.abs(wave) * 0.7) : 0.05
  })
  disco.floorMat.emissiveIntensity = live ? 0.22 : 0.02
}

function stepFlee(dancer: Dancer, dt: number): void {
  const target = dancer.path[dancer.pathI]
  if (!target) {
    dancer.flee = false
    dancer.settled = true
    dancer.root.visible = false
    return
  }
  const dx = target.x - dancer.root.position.x
  const dz = target.z - dancer.root.position.z
  const dist = Math.hypot(dx, dz)
  if (dist < 0.16) {
    dancer.pathI += 1
    return
  }
  const step = Math.min(dist, 6.4 * Math.max(0, dt))
  dancer.root.position.x += (dx / dist) * step
  dancer.root.position.z += (dz / dist) * step
  const x = dancer.root.position.x
  const neck = x >= 15.25 ? PIT + 1.28 : x <= 14.45 ? Y + 1.28 : PIT + 1.28 + (Y - PIT) * ((15.25 - x) / 0.8)
  dancer.root.position.y = neck
  dancer.root.rotation.y = Math.atan2(dx, dz)
  const swing = Math.sin(dancer.phase + dancer.pathI * 2 + x * 4) * 0.75
  dancer.arms.forEach((arm, index) => {
    arm.rotation.x = index === 0 ? swing : -swing
  })
  dancer.legs.forEach((leg, index) => {
    leg.rotation.x = index === 0 ? -swing * 0.65 : swing * 0.65
  })
}

function velvetRope(root: THREE.Group): THREE.Object3D {
  const brass = new THREE.MeshStandardMaterial({ color: '#8a7044', roughness: 0.38, metalness: 0.62 })
  const velvet = new THREE.MeshStandardMaterial({ color: '#6a1824', roughness: 0.72 })
  const group = new THREE.Group()
  const z0 = 5.15
  const z1 = 6.85
  const x = WALL_X - 0.06
  for (const z of [z0, z1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 8), brass)
    post.position.set(x, Y + 0.48, z)
    post.castShadow = true
    group.add(post)
  }
  const hinge = new THREE.Group()
  hinge.position.set(x, Y + 0.86, z0)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, z1 - z0, 8), velvet)
  bar.rotation.x = Math.PI / 2
  bar.position.z = (z1 - z0) / 2
  hinge.add(bar)
  group.add(hinge)
  root.add(group)
  return hinge
}

function skirt(root: THREE.Group, mat: THREE.Material): void {
  const h = Y - PIT
  const add = (x: number, z: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, PIT + h / 2, z)
    root.add(mesh)
  }
  add((WEST_X1 + PIT_X1) / 2, PIT_Z0, PIT_X1 - WEST_X1, 0.08)
  add((WEST_X1 + NORTH_X0) / 2, PIT_Z1, NORTH_X0 - WEST_X1, 0.08)
  add((NORTH_X1 + PIT_X1) / 2, PIT_Z1, PIT_X1 - NORTH_X1, 0.08)
  add(WEST_X1, CZ, 0.08, PIT_Z1 - PIT_Z0)
  add(PIT_X1, (PIT_Z0 + STAIR_Z0) / 2, 0.08, STAIR_Z0 - PIT_Z0)
  add(PIT_X1, (STAIR_Z1 + PIT_Z1) / 2, 0.08, PIT_Z1 - STAIR_Z1)
}

/** `fromX` is the high end at the room floor. `toX` is the low end in the pit. */
function stepsAlongX(root: THREE.Group, mat: THREE.Material, fromX: number, toX: number, z0: number, z1: number): void {
  const n = 4
  const span = toX - fromX
  const width = Math.abs(span) / n
  for (let i = 0; i < n; i++) {
    const top = Y - DROP * ((i + 1) / n)
    const left = span > 0 ? fromX + (span * i) / n : fromX + (span * (i + 1)) / n
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, Math.max(0.08, top - PIT), z1 - z0), mat)
    mesh.position.set(left + width / 2, PIT + (top - PIT) / 2, (z0 + z1) / 2)
    mesh.castShadow = true
    mesh.receiveShadow = true
    root.add(mesh)
  }
}

function stepsAlongZ(root: THREE.Group, mat: THREE.Material, x0: number, x1: number, zHigh: number, zLow: number): void {
  const n = 3
  const span = zHigh - zLow
  const depth = span / n
  for (let i = 0; i < n; i++) {
    const top = Y - DROP * ((i + 1) / n)
    const z = zHigh - (i + 1) * depth
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, Math.max(0.08, top - PIT), depth), mat)
    mesh.position.set((x0 + x1) / 2, PIT + (top - PIT) / 2, z + depth / 2)
    mesh.castShadow = true
    mesh.receiveShadow = true
    root.add(mesh)
  }
}

function addWall(root: THREE.Group, mat: THREE.Material, z0: number, z1: number): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.45, z1 - z0), mat)
  mesh.position.set(WALL_X, Y + 1.22, (z0 + z1) / 2)
  mesh.castShadow = true
  mesh.receiveShadow = true
  root.add(mesh)
}

function figure(standing: boolean): { body: THREE.Group; rope: THREE.Mesh } {
  const made = buildHanged()
  made.body.visible = true
  if (standing) {
    made.body.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.geometry instanceof THREE.TorusGeometry) mesh.visible = false
    })
    const head = made.body.getObjectByName('hang-head')
    if (head) head.rotation.z = 0.05
  }
  return made
}

function placeDancer(root: THREE.Group, x: number, z: number, index: number): Dancer {
  const made = figure(true)
  const yaw = Math.atan2(CX - x, CZ - z)
  made.body.position.set(x, PIT + 1.28, z)
  made.body.rotation.y = yaw
  root.add(made.body)
  const arms = ['hang-arm-l', 'hang-arm-r']
    .map((name) => made.body.getObjectByName(name))
    .filter((arm): arm is THREE.Object3D => !!arm)
  const legs = ['hang-leg-l', 'hang-leg-r']
    .map((name) => made.body.getObjectByName(name))
    .filter((leg): leg is THREE.Object3D => !!leg)
  return {
    root: made.body,
    arms,
    legs,
    phase: index * 1.3,
    base: PIT + 1.28,
    yaw,
    homeX: x,
    homeZ: z,
    flee: false,
    settled: false,
    path: [],
    pathI: 0,
  }
}

function placeHanging(root: THREE.Group): THREE.Group {
  const made = figure(false)
  const neck = PIT + 1.95
  made.body.position.set(CX, neck, CZ)
  made.body.visible = true
  const len = Y + 3.42 - neck
  made.rope.visible = true
  made.rope.scale.set(2.4, len, 2.4)
  made.rope.position.set(0, len / 2, 0)
  made.body.add(made.rope)
  root.add(made.body)
  return made.body
}

function discoBall(root: THREE.Group): THREE.Object3D {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.28, metalness: 0.82 }),
  )
  ball.position.set(CX, Y + 3.15, CZ)
  root.add(ball)
  return ball
}

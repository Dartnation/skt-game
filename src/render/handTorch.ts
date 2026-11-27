import * as THREE from 'three'

/**
 * Right hand over a flashlight, built to be read from above and from the side.
 * Local -Z is the lens. The head and the tail both stick out past the fingers.
 */
export function buildHandTorch(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'HandTorch'
  const skin = mat('#d7a888', 0.58)
  const shade = mat('#b8886c', 0.66)
  const tip = mat('#c98468', 0.5)
  const sleeve = mat('#2a2622', 0.92)
  const black = mat('#141311', 0.42, 0.55)
  const rubber = mat('#1c1a18', 0.86, 0.08)
  const steel = mat('#b7b1a6', 0.32, 0.78)
  const glass = new THREE.MeshStandardMaterial({
    color: '#fff1d6', roughness: 0.08, metalness: 0.04, emissive: '#ffd7a2', emissiveIntensity: 1.1,
  })

  const torch = new THREE.Group()
  torch.name = 'TorchShell'
  torch.add(barrel(0.016, 0.22, black, 0.02))
  torch.add(barrel(0.0185, 0.078, rubber, 0.028))
  for (let i = 0; i < 4; i++) torch.add(barrel(0.0192, 0.004, black, 0.0 + i * 0.018))
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.028, 24), black)
  neck.rotation.x = Math.PI / 2
  neck.position.z = -0.1
  torch.add(neck)
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.023, 0.022, 24), steel)
  bezel.rotation.x = Math.PI / 2
  bezel.position.z = -0.124
  torch.add(bezel)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 28), glass)
  lens.position.z = -0.136
  lens.rotation.y = Math.PI
  torch.add(lens)
  torch.add(barrel(0.017, 0.016, steel, 0.136))
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.007, 12), rubber)
  button.position.set(0, 0.02, 0.1)
  torch.add(button)
  const switchDot = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 6), mat('#8d3a32', 0.4))
  switchDot.position.set(0, 0.024, 0.1)
  torch.add(switchDot)
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.055), steel)
  clip.position.set(0.02, 0.008, 0.04)
  torch.add(clip)
  const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0022, 6, 12), steel)
  lanyard.rotation.y = Math.PI / 2
  lanyard.position.z = 0.148
  torch.add(lanyard)
  root.add(torch)

  const hand = new THREE.Group()
  hand.name = 'GripHand'
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.028, 18, 14), skin)
  palm.scale.set(0.85, 0.38, 1.55)
  palm.position.set(0.006, -0.024, 0.03)
  hand.add(palm)

  // Four separate fingers. Gaps stay wider than the fingers themselves.
  const slots = [-0.028, 0.002, 0.032, 0.058]
  slots.forEach((z, index) => {
    const reach = index === 3 ? 0.82 : 1
    const thick = (index === 3 ? 0.0056 : 0.0064) * reach
    const knuckle = v(0.018, 0.002, z)
    const crest = v(-0.001, 0.034 * reach, z)
    const end = v(-0.024 * reach, 0.008 * reach, z)
    hand.add(link(knuckle, crest, thick, skin))
    hand.add(link(crest, end, thick * 0.9, index === 0 ? tip : shade))
    const nail = new THREE.Mesh(new THREE.SphereGeometry(thick * 0.72, 8, 6), tip)
    nail.scale.set(1.1, 0.45, 0.7)
    nail.position.copy(end)
    hand.add(nail)
  })

  const thumbA = v(0.03, -0.012, -0.012)
  const thumbB = v(0.026, 0.01, -0.055)
  const thumbC = v(0.008, 0.02, -0.092)
  hand.add(link(thumbA, thumbB, 0.008, skin))
  hand.add(link(thumbB, thumbC, 0.0065, tip))

  hand.add(link(v(0.012, -0.02, 0.09), v(0.04, -0.055, 0.15), 0.016, skin))
  hand.add(link(v(0.04, -0.055, 0.15), v(0.09, -0.11, 0.23), 0.02, sleeve))
  root.add(hand)

  mark(root)
  root.scale.setScalar(0.86)
  return root
}

function mat(color: string, roughness: number, metalness = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function barrel(radius: number, length: number, material: THREE.Material, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.z = z
  return mesh
}

function v(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z)
}

function link(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = Math.max(0.001, dir.length())
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.008, len - radius), 6, 12), material)
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  return mesh
}

function mark(root: THREE.Object3D): void {
  root.frustumCulled = false
  root.renderOrder = 3
  root.traverse((child) => {
    child.frustumCulled = false
    child.renderOrder = 3
    const material = (child as THREE.Mesh).material
    if (material && !Array.isArray(material)) {
      material.depthTest = false
      material.depthWrite = false
    }
  })
}

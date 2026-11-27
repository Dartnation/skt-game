import { describe, expect, it } from 'vitest'
import { buildWorld, sampleFloorY } from '../src/world/buildWorld'
import { danceFloor, discoFloorY, discoGateBoxes } from '../src/world/labDisco'

describe('diskotek i laboratoriet', () => {
  const world = buildWorld()

  it('sænker kun dansegulvet og lader dørene og rummet nedenunder blive', () => {
    expect(sampleFloorY(world, 17.2, 5.6, 4)).toBeLessThan(3.5)
    expect(sampleFloorY(world, 22.4, 6, 4)).toBe(4)
    expect(sampleFloorY(world, 12.6, 6, 4)).toBe(4)
    expect(sampleFloorY(world, 16, 8.7, 4)).toBe(4)
    expect(sampleFloorY(world, 17.2, 5.6, 0)).toBe(0)
  })

  it('har en trappe ned fra indgangen og op igen mod sikringen', () => {
    const top = discoFloorY(20.7, 6, 4) ?? 0
    const mid = discoFloorY(19.8, 6, 4) ?? 0
    const low = discoFloorY(17.2, 5.6, 4) ?? 0
    expect(top).toBeGreaterThan(mid)
    expect(mid).toBeGreaterThan(low)
    expect(discoFloorY(16.2, 8.5, 4)).toBeGreaterThan(low)
    expect(discoFloorY(16.2, 8.5, 4)).toBeLessThan(4)
  })

  it('holder dansegulvet bag rebet, indtil ID er godkendt', () => {
    expect(danceFloor(17.2, 5.6, 4)).toBe(true)
    expect(danceFloor(22.4, 6, 4)).toBe(false)
    const gate = discoGateBoxes()
    expect(gate.some((box) => box.minX < 21 && box.maxX > 20 && box.minZ < 6 && box.maxZ > 6)).toBe(true)
    expect(gate.some((box) => box.minZ <= 8.7 && box.maxZ >= 8.7 && box.minX <= 16 && box.maxX >= 16)).toBe(false)
  })
})

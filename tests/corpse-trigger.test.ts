import { describe, expect, it } from 'vitest'
import { corpseSitAllowed, type CorpseAim } from '../src/horror/corpseTrigger'

const ready: CorpseAim = {
  room: 'slagterum',
  hangDone: true,
  sheetOff: true,
  numberVisible: true,
  alreadyFired: false,
  alongBed: 0.04,
  front: 0.82,
  horizontal: 0.82,
  hitsNumber: true,
}

describe('the gurney sit-up', () => {
  it('fires at once when the player is squarely in front of the number', () => {
    expect(corpseSitAllowed(ready)).toBe(true)
    expect(corpseSitAllowed({ ...ready, horizontal: 0.5, front: 0.5 })).toBe(true)
    expect(corpseSitAllowed({ ...ready, horizontal: 1.2, front: 1.18 })).toBe(true)
  })

  it('stays quiet for every other way of being in the room', () => {
    expect(corpseSitAllowed({ ...ready, room: 'operationsstue' })).toBe(false)
    expect(corpseSitAllowed({ ...ready, hangDone: false })).toBe(false)
    expect(corpseSitAllowed({ ...ready, sheetOff: false })).toBe(false)
    expect(corpseSitAllowed({ ...ready, numberVisible: false })).toBe(false)
    expect(corpseSitAllowed({ ...ready, alreadyFired: true })).toBe(false)
    expect(corpseSitAllowed({ ...ready, front: -0.8 })).toBe(false)
    expect(corpseSitAllowed({ ...ready, alongBed: -0.9, horizontal: 0.95 })).toBe(false)
    expect(corpseSitAllowed({ ...ready, alongBed: 0.9, horizontal: 0.95 })).toBe(false)
    expect(corpseSitAllowed({ ...ready, hitsNumber: false })).toBe(false)
    expect(corpseSitAllowed({ ...ready, horizontal: 2.4, front: 2.3 })).toBe(false)
    expect(corpseSitAllowed({ ...ready, horizontal: 0.3, front: 0.28 })).toBe(false)
  })
})

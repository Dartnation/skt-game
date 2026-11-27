/**
 * The man on the gurney sits up only when every condition is true.
 * The hanging figure is a different event and is not part of this check.
 */
export interface CorpseAim {
  room: string
  hangDone: boolean
  sheetOff: boolean
  numberVisible: boolean
  alreadyFired: boolean
  /** Metres along the bed from the number. Zero is level with the number. */
  alongBed: number
  /** Metres toward the side the number faces. Negative is the back of the bed. */
  front: number
  horizontal: number
  /** The crosshair's first solid hit is the front of the number itself. */
  hitsNumber: boolean
}

export const CORPSE_ALONG = 0.34
export const CORPSE_NEAR = 0.5
export const CORPSE_FAR = 1.2

export function corpseSitAllowed(aim: CorpseAim): boolean {
  if (aim.room !== 'slagterum') return false
  if (!aim.hangDone || !aim.sheetOff || !aim.numberVisible || aim.alreadyFired) return false
  if (aim.front <= 0.05) return false
  if (Math.abs(aim.alongBed) > CORPSE_ALONG) return false
  if (aim.horizontal < CORPSE_NEAR || aim.horizontal > CORPSE_FAR) return false
  return aim.hitsNumber
}

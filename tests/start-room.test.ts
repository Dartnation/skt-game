import { describe, expect, it } from 'vitest'
import { prepareStartRoom } from '../src/systems/startRoom'
import { roomDoorBlock, roomMission, type RoomSnap } from '../src/systems/roomGates'
import { createNewGame, type GameSnapshot } from '../src/systems/Story'

function view(snap: GameSnapshot): RoomSnap {
  return {
    inventory: snap.inventory,
    readIds: snap.readIds,
    pickedUp: snap.pickedUp,
    containers: snap.containers,
    beats: snap.events?.beats ?? [],
  }
}

describe('start i et valgt rum', () => {
  it('lader vejen tilbage stå åben og beholder missionen i rummet man starter i', () => {
    const snap = createNewGame()
    const drop = prepareStartRoom(snap, 'operationsstue')
    const seen = view(snap)
    expect(drop?.passedDoors).toEqual(['door_rec_pat', 'door_pat_op'])
    expect(snap.doorsUnlocked).toEqual(expect.arrayContaining(['door_rec_pat', 'door_pat_op']))
    expect(snap.doorsUnlocked).not.toContain('door_op_slag')
    expect(snap.readIds).toContain('code_1243')
    expect(seen.beats).not.toContain('op_mission')
    expect(roomMission('operationsstue', seen)?.text).toContain('Gem dig')
    expect(roomDoorBlock('patientgang', 'door_pat_op', seen)).toBeNull()
    expect(roomDoorBlock('operationsstue', 'door_op_slag', seen)).toBeTruthy()
  })

  it('kræver personalerummets opgave, men åbner dørene bagved', () => {
    const snap = createNewGame()
    const drop = prepareStartRoom(snap, 'personalerum')
    const seen = view(snap)
    expect(drop?.passedDoors).toContain('door_pers_trappe')
    expect(drop?.passedDoors).toContain('door_slag_trappe')
    expect(drop?.passedDoors).not.toContain('door_obd_pers')
    expect(seen.beats).toContain('slag_key')
    expect(seen.beats).not.toContain('pers_weep')
    expect(roomMission('personalerum', seen)?.text).toContain('hjørnet')
    expect(roomDoorBlock('personalerum', 'door_obd_pers', seen)).toBeTruthy()
    expect(roomDoorBlock('slagterum', 'door_slag_trappe', seen)).toBeNull()
  })

  it('lader obduktionens journal være ufundet', () => {
    const snap = createNewGame()
    prepareStartRoom(snap, 'obduktion')
    const seen = view(snap)
    expect(roomMission('obduktion', seen)?.done).toBe(false)
    expect(roomMission('obduktion', seen)?.text).toContain('journalen')
    expect(roomDoorBlock('obduktion', 'door_lab_obd', seen)).toBeTruthy()
    expect(roomDoorBlock('personalerum', 'door_obd_pers', seen)).toBeNull()
  })

  it('ændrer ikke et nyt spil fra receptionen', () => {
    const snap = createNewGame()
    expect(prepareStartRoom(snap, 'reception')).toBeNull()
    expect(prepareStartRoom(snap, '')).toBeNull()
    expect(view(snap).beats).toEqual([])
    expect(snap.doorsUnlocked).toEqual([])
  })
})

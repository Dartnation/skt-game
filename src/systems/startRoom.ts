import { FLOOR_Y, ROOMS } from '../world/data'
import type { ContainerSave, SavedContainer } from './ContainerLogic'
import { addItem } from './Inventory'
import type { GameSnapshot } from './Story'

/** Rooms in the order the player walks them. The start menu uses the same list. */
export const START_ROOMS: { floor: string; id: string; name: string }[] = [
  { floor: 'Stuen', id: 'reception', name: 'Receptionen' },
  { floor: 'Stuen', id: 'patientgang', name: 'Patientgangen' },
  { floor: 'Stuen', id: 'operationsstue', name: 'Operationsstuen' },
  { floor: 'Stuen', id: 'slagterum', name: 'Slagterummet' },
  { floor: '1. etage', id: 'personalerum', name: 'Personalerummet' },
  { floor: '1. etage', id: 'obduktion', name: 'Obduktionssalen' },
  { floor: '1. etage', id: 'laboratorium', name: 'Laboratoriet' },
  { floor: '1. etage', id: 'arkiv', name: 'Arkivrummet' },
  { floor: '2. etage', id: 'kammer', name: 'Det sidste kammer' },
  { floor: '2. etage', id: 'observation', name: 'Observationsrummet' },
  { floor: '2. etage', id: 'kapel', name: 'Kapellet' },
  { floor: '2. etage', id: 'kaeldergang', name: 'Kældergangen' },
]

export interface StartDrop {
  x: number
  y: number
  z: number
  yaw: number
  name: string
  pastButcher: boolean
  /** Doors already walked through. They open. The start room's own door does not. */
  passedDoors: string[]
}

/** Doors the player has already come through to be standing in this room. */
const REACHED_THROUGH: Record<string, string[]> = {
  reception: [],
  patientgang: ['door_rec_pat'],
  operationsstue: ['door_rec_pat', 'door_pat_op'],
  slagterum: ['door_rec_pat', 'door_pat_op', 'door_op_slag'],
  personalerum: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe'],
  obduktion: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers'],
  laboratorium: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd'],
  arkiv: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd', 'door_arkiv_lab'],
  kammer: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd', 'door_arkiv_lab', 'door_kammer_trappe'],
  observation: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd', 'door_arkiv_lab', 'door_kammer_trappe', 'door_obs_kammer'],
  kapel: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd', 'door_arkiv_lab', 'door_kammer_trappe', 'door_obs_kammer', 'door_kapel_obs'],
  kaeldergang: ['door_rec_pat', 'door_pat_op', 'door_op_slag', 'door_slag_trappe', 'door_pers_trappe', 'door_obd_pers', 'door_lab_obd', 'door_arkiv_lab', 'door_kammer_trappe', 'door_obs_kammer', 'door_kapel_obs', 'door_kael_kapel'],
}

/** Marks every room before `roomId` finished, and returns a clear spot inside the chosen room. */
export function prepareStartRoom(snap: GameSnapshot, roomId: string): StartDrop | null {
  if (!roomId || roomId === 'reception') return null
  const index = START_ROOMS.findIndex((room) => room.id === roomId)
  const place = ROOMS.find((room) => room.id === roomId)
  if (index < 0 || !place) return null
  for (let i = 0; i < index; i++) finishRoom(snap, START_ROOMS[i].id)
  const passedDoors = REACHED_THROUGH[roomId] ?? []
  for (const doorId of passedDoors) unlock(snap, doorId)
  snap.flags.introDone = true
  if (!snap.visited.includes(roomId)) snap.visited.push(roomId)
  return {
    x: place.x + place.w * 0.5,
    y: FLOOR_Y[place.floor] ?? 0,
    z: place.z + Math.min(4.6, place.d * 0.4),
    yaw: 0,
    name: START_ROOMS[index].name,
    pastButcher: index > START_ROOMS.findIndex((room) => room.id === 'slagterum'),
    passedDoors,
  }
}

function finishRoom(snap: GameSnapshot, id: string): void {
  if (!snap.visited.includes(id)) snap.visited.push(id)
  if (id === 'reception') {
    read(snap, 'rec_door')
    give(snap, 'key_gang')
    unlock(snap, 'door_rec_pat')
  } else if (id === 'patientgang') {
    read(snap, 'code_1243')
  } else if (id === 'operationsstue') {
    beat(snap, 'op_mission', 'op_homo', 'op_ghost', 'op_hid')
    give(snap, 'key_op')
  } else if (id === 'slagterum') {
    beat(snap, 'slag_sheet', 'slag_code', 'slag_key', 'slag_hang_done', 'slag_sit')
  } else if (id === 'personalerum') {
    beat(snap, 'pers_weep', 'pers_back', 'pers_open', 'pers_rush', 'pers_stand', 'pers_talk', 'pers_again')
  } else if (id === 'obduktion') {
    loot(snap, 'obd_file_drawer', 'loot_file_5', 'file_5')
  } else if (id === 'laboratorium') {
    loot(snap, 'lab_fuse_drawer', 'loot_fuse_blue', 'fuse_blue')
    give(snap, 'key_op')
    unlock(snap, 'door_arkiv_lab')
  } else if (id === 'arkiv') {
    read(snap, 'note_code')
    give(snap, 'key_arkiv')
  } else if (id === 'kammer') {
    loot(snap, 'kam_med_drawer', 'loot_med_kam', 'medkit')
  } else if (id === 'observation') {
    beat(snap, 'obs_cabinet')
  } else if (id === 'kapel') {
    give(snap, 'key_kapel')
  } else if (id === 'kaeldergang') {
    loot(snap, 'kael_fuse_cabinet', 'loot_fuse_yellow', 'fuse_yellow')
  }
}

function beat(snap: GameSnapshot, ...ids: string[]): void {
  const events = snap.events
  if (!events) return
  if (!events.beats) events.beats = []
  for (const id of ids) if (!events.beats.includes(id)) events.beats.push(id)
}

function read(snap: GameSnapshot, id: string): void {
  if (!snap.readIds.includes(id)) snap.readIds.push(id)
}

function give(snap: GameSnapshot, itemId: string): void {
  snap.inventory = addItem(snap.inventory, itemId).slots
}

function unlock(snap: GameSnapshot, doorId: string): void {
  if (!snap.doorsUnlocked.includes(doorId)) snap.doorsUnlocked.push(doorId)
}

function loot(snap: GameSnapshot, containerId: string, lootId: string, itemId: string): void {
  const save = containerSave(snap)
  let row = save.containers.find((entry) => entry.id === containerId)
  if (!row) {
    row = { id: containerId, open: false, takenIds: [] }
    save.containers.push(row)
  }
  if (!row.takenIds.includes(lootId)) row.takenIds.push(lootId)
  snap.containers = save
  give(snap, itemId)
}

function containerSave(snap: GameSnapshot): ContainerSave {
  const raw = snap.containers
  if (raw && typeof raw === 'object' && Array.isArray((raw as ContainerSave).containers)) {
    return raw as ContainerSave
  }
  return { version: 1, containers: [] as SavedContainer[] }
}

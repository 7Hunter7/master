// Project → Room → Point → EstimateItem
export type Unit = 'м' | 'шт.' | 'уп.'

export interface EstimateItem {
  id: string
  projectId: string
  roomId?: string // опционально: позиция может быть общей
  position: string
  material: string
  quantity: number
  unit: Unit
  unitPrice: number
  installPrice: number
  /** true — позиция сгенерирована планировщиком, false/undefined — добавлена вручную */
  isFromPlanner?: boolean
  /** Список комнат (для отображения в таблице, если isFromPlanner) */
  roomList?: string
  // computed:
  // materialCost = quantity * unitPrice
  // installCost = quantity * installPrice
  // total = materialCost + installCost
}

export interface CatalogItem {
  id: string
  position: string
  material: string
  unit: Unit
  unitPrice: number
  installPrice: number
}

export interface EstimateTotals {
  material: number
  install: number
  grand: number
}

/* ========== ПЛАНИРОВЩИК ========== */

export type PointType =
  | 'socket_1'
  | 'socket_2'
  | 'socket_3'
  | 'socket_4'
  | 'socket_5'
  | 'switch_1'
  | 'switch_2'
  | 'switch_3'
  | 'switch_pass'
  | 'lamp'
  | 'socket-lamp'
  | 'junction_box'
  | 'breaker_6a'
  | 'breaker_10a'
  | 'breaker_16a'
  | 'breaker_20a'
  | 'breaker_25a'
  | 'breaker_32a'
  | 'breaker_40a'
  | 'breaker_63a'

export interface Room {
  id: string
  projectId: string
  name: string
  /** Прямоугольник на плане (см от левого верхнего угла). Опционально — комната может быть без координат. */
  x?: number
  y?: number
  width?: number
  height?: number
  /** Цвет комнаты (hex). Опционально — для визуального различия. */
  color?: string
}

export interface Point {
  id: string
  projectId: string
  roomId: string
  type: PointType
  /** Количество одинаковых точек в этой комнате (например, 4 розетки) */
  quantity: number
  /** Опциональная заметка: «под телевизор», «у входа» */
  note?: string
  /** Координаты на плане (от левого верхнего угла). Опционально — старые точки без координат. */
  x?: number
  y?: number
}

export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  items: EstimateItem[]
  rooms: Room[]
  points: Point[]
}

/* ========== СПРАВОЧНИК ТОЧЕК ========== */

/**
 * Связь типа точки → позиция из materialsCatalog.
 * Если catalogId === null — точка не добавляет позицию в смету
 * (например, «светильник» может требовать отдельного выбора патрона/лампы).
 */
export interface PointTypeMeta {
  type: PointType
  label: string
  /** id из materialsCatalog, либо null */
  catalogId: string | null
  /** Иконка для UI (из /icons/) */
  icon: string
}

export const POINT_TYPES: PointTypeMeta[] = [
  {
    type: 'socket_1',
    label: 'Розетка одинарная',
    catalogId: 'socket-1',
    icon: '/icons/socket_1.svg',
  },
  {
    type: 'socket_2',
    label: 'Розетка двойная',
    catalogId: 'socket-2',
    icon: '/icons/socket_2.svg',
  },
  {
    type: 'socket_3',
    label: 'Розетка тройная',
    catalogId: 'socket-3',
    icon: '/icons/socket_3.svg',
  },
  {
    type: 'socket_4',
    label: 'Розетка x4',
    catalogId: 'socket-4',
    icon: '/icons/socket_4.svg',
  },
  {
    type: 'socket_5',
    label: 'Розетка x5',
    catalogId: 'socket-5',
    icon: '/icons/socket_5.svg',
  },
  {
    type: 'switch_1',
    label: 'Выключатель 1-кл.',
    catalogId: 'switch-1',
    icon: '/icons/switch_1.svg',
  },
  {
    type: 'switch_2',
    label: 'Выключатель 2-кл.',
    catalogId: 'switch-2',
    icon: '/icons/switch_2.svg',
  },
  {
    type: 'switch_3',
    label: 'Выключатель 3-кл.',
    catalogId: 'switch-3',
    icon: '/icons/switch_3.svg',
  },
  {
    type: 'switch_pass',
    label: 'Выключатель проходной',
    catalogId: 'switch-pass',
    icon: '/icons/switch_pass.svg',
  },
  {
    type: 'lamp',
    label: 'Светильник',
    catalogId: 'lamp',
    icon: '/icons/lamp.svg',
  },
  {
    type: 'socket-lamp',
    label: 'Патрон',
    catalogId: 'socket-lamp',
    icon: '/icons/socket_lamp.svg',
  },
  {
    type: 'junction_box',
    label: 'Распред. коробка',
    catalogId: 'junction-box',
    icon: '/icons/junction_box.svg',
  },
  {
    type: 'breaker_6a',
    label: 'Автомат 6А',
    catalogId: 'breaker-6a',
    icon: '/icons/breaker_10a.svg',
  },
  {
    type: 'breaker_10a',
    label: 'Автомат 10А',
    catalogId: 'breaker-10a',
    icon: '/icons/breaker_10a.svg',
  },
  {
    type: 'breaker_16a',
    label: 'Автомат 16А',
    catalogId: 'breaker-16a',
    icon: '/icons/breaker_16a.svg',
  },
  {
    type: 'breaker_20a',
    label: 'Автомат 20А',
    catalogId: 'breaker-20a',
    icon: '/icons/breaker_20a.svg',
  },
  {
    type: 'breaker_25a',
    label: 'Автомат 25А',
    catalogId: 'breaker-25a',
    icon: '/icons/breaker_25a.svg',
  },
  {
    type: 'breaker_32a',
    label: 'Автомат 32А',
    catalogId: 'breaker-32a',
    icon: '/icons/breaker_32a.svg',
  },
  {
    type: 'breaker_40a',
    label: 'Автомат 40А',
    catalogId: 'breaker-40a',
    icon: '/icons/breaker_40a.svg',
  },
  {
    type: 'breaker_63a',
    label: 'Автомат 63А',
    catalogId: 'breaker-63a',
    icon: '/icons/breaker_63a.svg',
  },
]

export function getPointTypeMeta(type: PointType): PointTypeMeta {
  const found = POINT_TYPES.find((m) => m.type === type)
  if (found) return found
  const fallback = POINT_TYPES[0]
  if (fallback) return fallback
  // На случай, если POINT_TYPES пуст
  return {
    type: 'socket_1',
    label: 'Розетка одинарная',
    catalogId: 'socket-1',
    icon: '/icons/socket_1.svg',
  }
}

// Project → Room → Point → EstimateItem
export type Unit = 'м' | 'шт' | 'уп'

export interface Project {
  id: string
  name: string // "Квартира Ивановых"
  createdAt: string
  updatedAt: string
  items: EstimateItem[]
}

export interface Room {
  id: string
  projectId: string
  name: string // "Кухня", "Гостиная"
  // В MVP: только имя, координаты/размеры — этап 2
}

export interface Point {
  id: string
  roomId: string
  type: PointType // 'socket_single' | 'socket_double' | 'switch_1' | 'light' | ...
  quantity: number
  // В MVP: Point используется как "единица установки", не привязанная к координатам
}

export type PointType =
  | 'socket_single'
  | 'socket_double'
  | 'socket_triple'
  | 'switch_1'
  | 'switch_2'
  | 'switch_3'
  | 'switch_pass'
  | 'light'
  | 'junction_box'
  | 'breaker_10a'
  | 'breaker_16a'

export interface EstimateItem {
  id: string
  projectId: string
  roomId?: string // опционально: позиция может быть общей
  position: string // "Провод 3*2,5 мм² (на розетки)"
  material: string // "ВВГ-Пнг(А)-LS 3х2,5..."
  quantity: number // 75
  unit: Unit
  unitPrice: number // 115
  installPrice: number // 100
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

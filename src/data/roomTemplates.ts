import type { PointType } from '@/types/estimate'

export interface RoomTemplateItem {
  type: PointType
  quantity: number
  note?: string
}

export interface RoomTemplate {
  id: string
  name: string
  /** Иконка из /icons/ */
  icon: string
  items: RoomTemplateItem[]
}

/**
 * Шаблоны комнат: при создании помещения можно применить шаблон —
 * точки добавятся автоматически. Пользователь может потом править.
 */
export const ROOM_TEMPLATES: RoomTemplate[] = [
  {
    id: 'bathroom',
    name: 'Ванная',
    icon: '/icons/home.svg',
    items: [
      { type: 'socket_2', quantity: 2, note: 'для стиральной машины и фена' },
      { type: 'switch_1', quantity: 1, note: 'у входа' },
      { type: 'lamp', quantity: 1, note: 'освещение' },
    ],
  },
  {
    id: 'kitchen',
    name: 'Кухня',
    icon: '/icons/home.svg',
    items: [
      { type: 'socket_3', quantity: 2, note: 'рабочая зона' },
      { type: 'socket_2', quantity: 1, note: 'холодильник' },
      { type: 'switch_2', quantity: 1, note: 'у входа' },
      { type: 'lamp', quantity: 2, note: 'освещение' },
    ],
  },
  {
    id: 'living',
    name: 'Гостиная',
    icon: '/icons/home.svg',
    items: [
      { type: 'socket_3', quantity: 2, note: 'ТВ-зона' },
      { type: 'socket_1', quantity: 2, note: 'у дивана' },
      { type: 'switch_3', quantity: 1, note: 'у входа' },
      { type: 'lamp', quantity: 2, note: 'освещение' },
    ],
  },
  {
    id: 'bedroom',
    name: 'Спальня',
    icon: '/icons/home.svg',
    items: [
      { type: 'socket_2', quantity: 2, note: 'у кровати' },
      { type: 'socket_1', quantity: 1, note: 'под ТВ' },
      { type: 'switch_2', quantity: 1, note: 'у входа' },
      { type: 'lamp', quantity: 1, note: 'освещение' },
    ],
  },
  {
    id: 'hallway',
    name: 'Прихожая',
    icon: '/icons/home.svg',
    items: [
      { type: 'socket_1', quantity: 1, note: 'под зеркало' },
      { type: 'switch_2', quantity: 1, note: 'у входа' },
      { type: 'lamp', quantity: 1, note: 'освещение' },
    ],
  },
  {
    id: 'empty',
    name: 'Пустая',
    icon: '/icons/home.svg',
    items: [],
  },
]

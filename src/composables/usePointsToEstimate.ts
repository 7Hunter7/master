import type { Project, Point, EstimateItem } from '@/types/estimate'
import { getPointTypeMeta } from '@/types/estimate'
import { materialsCatalog } from '@/data/materialsCatalog'

/**
 * Синхронизация сметы по точкам планировщика.
 *
 * Логика:
 * - Проходим по всем точкам, группируем по catalogId.
 * - Суммируем quantity по каждому catalogId.
 * - Для каждого catalogId:
 *   - Если в смете уже есть позиция с этим material — обновляем quantity.
 *   - Иначе — создаём новую позицию из справочника.
 * - Позиции, которые были добавлены вручную (не из планировщика),
 *   не трогаем (у них нет метки `source: 'planner'`).
 *
 * Возвращает новое состояние items (не мутирует исходный project).
 */
export function buildEstimateFromPoints(project: Project): EstimateItem[] {
  const points = project.points ?? []
  const rooms = project.rooms ?? []
  const roomNameById = new Map(rooms.map((r) => [r.id, r.name]))

  // Группировка по catalogId
  const grouped = new Map<string, { quantity: number; roomNames: Set<string> }>()

  for (const point of points) {
    const meta = getPointTypeMeta(point.type)
    if (!meta.catalogId) continue
    const catalog = materialsCatalog.find((c) => c.id === meta.catalogId)
    if (!catalog) continue

    const current = grouped.get(meta.catalogId) ?? {
      quantity: 0,
      roomNames: new Set<string>(),
    }
    current.quantity += point.quantity
    const roomName = roomNameById.get(point.roomId)
    if (roomName) current.roomNames.add(roomName)
    grouped.set(meta.catalogId, current)
  }

  // Начинаем с items, которые НЕ из планировщика (ручные)
  const manualItems = project.items.filter((i) => !i.isFromPlanner)

  // Строим позиции из точек
  const plannedItems: EstimateItem[] = []
  for (const [catalogId, data] of grouped.entries()) {
    const catalog = materialsCatalog.find((c) => c.id === catalogId)
    if (!catalog) continue
    const roomList = Array.from(data.roomNames).join(', ')
    plannedItems.push({
      id: `planner-${catalogId}-${project.id}`,
      projectId: project.id,
      position: catalog.position,
      material: catalog.material,
      unit: catalog.unit,
      quantity: data.quantity,
      unitPrice: catalog.unitPrice,
      installPrice: catalog.installPrice,
      isFromPlanner: true,
      roomList,
    })
  }

  return [...manualItems, ...plannedItems]
}

import type { Project, EstimateItem } from '@/types/estimate'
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
 * - Ручные позиции (isFromPlanner !== true) сохраняются.
 * - Позиции из планировщика пересчитываются заново.
 * - Группировка: catalogId → сумма quantity → одна позиция в смете.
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

  // Ручные позиции (не из планировщика) — сохраняем
  const manualItems = project.items.filter((i) => !i.isFromPlanner)

  // Позиции из планировщика — пересчитываем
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

/**
 * Агрегированный список точек по комнатам для экспорта.
 * Возвращает:
 *  - rooms: [{ roomName, totalPoints, points: [{ label, quantity, note }] }]
 *  - totals: { totalPoints }
 */
export interface PlannerExportRoom {
  roomName: string
  totalPoints: number
  points: Array<{
    label: string
    quantity: number
    note?: string
  }>
}

export interface PlannerExport {
  rooms: PlannerExportRoom[]
  totalPoints: number
}

export function buildPlannerExport(project: Project): PlannerExport {
  const rooms = project.rooms ?? []
  const points = project.points ?? []

  const result: PlannerExportRoom[] = rooms.map((room) => {
    const roomPoints = points.filter((p) => p.roomId === room.id)
    // Группировка по типу внутри комнаты
    const byType = new Map<string, { label: string; quantity: number; notes: string[] }>()
    for (const p of roomPoints) {
      const meta = getPointTypeMeta(p.type)
      const entry = byType.get(p.type) ?? { label: meta.label, quantity: 0, notes: [] }
      entry.quantity += p.quantity
      if (p.note) entry.notes.push(p.note)
      byType.set(p.type, entry)
    }
    const groupedPoints = Array.from(byType.entries()).map(([, v]) => ({
      label: v.label,
      quantity: v.quantity,
      note: v.notes.length > 0 ? v.notes.join('; ') : undefined,
    }))
    const totalPoints = groupedPoints.reduce((s, p) => s + p.quantity, 0)
    return {
      roomName: room.name,
      totalPoints,
      points: groupedPoints,
    }
  })

  const totalPoints = result.reduce((s, r) => s + r.totalPoints, 0)
  return { rooms: result, totalPoints }
}

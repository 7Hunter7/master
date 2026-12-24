import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Project, EstimateItem, Room, PointType, Point } from '@/types/estimate'
/*
Замечание по crypto.randomUUID(): поддерживается во всех современных браузерах (Chrome 92+, Firefox 95+, Safari 15.4+).
Если нужна поддержка старых — заменитm на nanoid.
*/
const STORAGE_KEY = 'electrical-estimator:projects:v1'

function loadFromStorage(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Project[]
    // Нормализация: числа могут прийти строками после ручного редактирования
    return parsed.map((p) => ({
      ...p,
      items: p.items.map((i) => ({
        ...i,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        installPrice: Number(i.installPrice) || 0,
      })),
      rooms: Array.isArray(p.rooms) ? p.rooms : [],
      points: Array.isArray(p.points) ? p.points : [],
    }))
  } catch {
    return []
  }
}

function saveToStorage(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch (e) {
    console.error('Failed to persist projects:', e)
  }
}

export const useProjectStore = defineStore('projects', () => {
  const projects = ref<Project[]>(loadFromStorage())
  const activeProjectId = ref<string | null>(null)

  const activeProject = computed<Project | null>(
    () => projects.value.find((p) => p.id === activeProjectId.value) ?? null,
  )

  function persist(): void {
    saveToStorage(projects.value)
  }

  function createProject(name: string): Project {
    const now = new Date().toISOString()
    const project: Project = {
      id: crypto.randomUUID(),
      name: name.trim() || 'Без названия',
      createdAt: now,
      updatedAt: now,
      items: [],
      rooms: [],
      points: [],
    }
    projects.value.push(project)
    persist()
    return project
  }

  function deleteProject(id: string): void {
    projects.value = projects.value.filter((p) => p.id !== id)
    if (activeProjectId.value === id) activeProjectId.value = null
    persist()
  }

  function setActive(id: string | null): void {
    activeProjectId.value = id
  }

  function updateProject(id: string, patch: Partial<Pick<Project, 'name'>>): void {
    const project = projects.value.find((p) => p.id === id)
    if (!project) return
    Object.assign(project, patch, { updatedAt: new Date().toISOString() })
    persist()
  }

  function addItem(projectId: string, item: Omit<EstimateItem, 'id' | 'projectId'>): EstimateItem {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) throw new Error(`Project ${projectId} not found`)
    const newItem: EstimateItem = {
      ...item,
      id: crypto.randomUUID(),
      projectId,
    }
    project.items.push(newItem)
    project.updatedAt = new Date().toISOString()
    persist()
    return newItem
  }

  function updateItem(projectId: string, itemId: string, patch: Partial<EstimateItem>): void {
    const project = projects.value.find((p) => p.id === projectId)
    const item = project?.items.find((i) => i.id === itemId)
    if (!project || !item) return
    Object.assign(item, patch)
    project.updatedAt = new Date().toISOString()
    persist()
  }

  function removeItem(projectId: string, itemId: string): void {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) return
    project.items = project.items.filter((i) => i.id !== itemId)
    project.updatedAt = new Date().toISOString()
    persist()
  }

  /**
   * Заменить весь список позиций сметы.
   * Используется планировщиком: пересчитывает items из points.
   */
  function replaceItems(projectId: string, items: EstimateItem[]): void {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) return
    project.items = items
    project.updatedAt = new Date().toISOString()
    persist()
  }

  /**
   * Экспорт всех проектов в JSON-строку.
   * Используется для бэкапа и переноса на другое устройство.
   */
  function exportToJson(): string {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        projects: projects.value,
      },
      null,
      2,
    )
  }

  /**
   * Импорт проектов из JSON-строки.
   * @param json — содержимое файла
   * @param mode — 'merge' (добавить новые, обновить существующие по id) | 'replace' (заменить всё)
   * @returns количество импортированных проектов
   */
  function importFromJson(json: string, mode: 'merge' | 'replace' = 'merge'): number {
    let parsed: unknown
    try {
      parsed = JSON.parse(json)
    } catch {
      throw new Error('Некорректный JSON: не удалось разобрать файл')
    }

    // Поддержка двух форматов: { projects: [...] } и просто [...]
    let incoming: Project[]
    if (Array.isArray(parsed)) {
      incoming = parsed as Project[]
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      'projects' in parsed &&
      Array.isArray((parsed as { projects: unknown }).projects)
    ) {
      incoming = (parsed as { projects: Project[] }).projects
    } else {
      throw new Error('Некорректный формат: ожидается массив проектов или { projects: [...] }')
    }

    // Нормализация: числа могут прийти строками
    const normalized: Project[] = incoming.map((p) => ({
      ...p,
      items: (p.items ?? []).map((i) => ({
        ...i,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        installPrice: Number(i.installPrice) || 0,
      })),
      rooms: Array.isArray(p.rooms) ? p.rooms : [],
      points: Array.isArray(p.points) ? p.points : [],
    }))

    if (mode === 'replace') {
      projects.value = normalized
    } else {
      // merge: обновить существующие по id, добавить новые
      const byId = new Map(projects.value.map((p) => [p.id, p]))
      for (const p of normalized) {
        byId.set(p.id, p)
      }
      projects.value = Array.from(byId.values())
    }

    persist()
    return normalized.length
  }

  /* ========== ПЛАНИРОВЩИК ========== */

  function addRoom(projectId: string, name: string): Room {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) throw new Error(`Project ${projectId} not found`)

    // Миграция: если project.rooms не было (старые данные из localStorage) — создаём
    if (!project.rooms) project.rooms = []

    const room: Room = {
      id: crypto.randomUUID(),
      projectId,
      name: name.trim() || 'Помещение',
    }
    project.rooms.push(room)
    project.updatedAt = new Date().toISOString()
    persist()
    return room
  }

  function renameRoom(projectId: string, roomId: string, name: string): void {
    const project = projects.value.find((p) => p.id === projectId)
    const room = project?.rooms?.find((r) => r.id === roomId)
    if (!project || !room) return
    room.name = name.trim() || room.name
    project.updatedAt = new Date().toISOString()
    persist()
  }

  function removeRoom(projectId: string, roomId: string): void {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) return
    project.rooms = (project.rooms ?? []).filter((r) => r.id !== roomId)
    // Удаляем точки этой комнаты
    project.points = (project.points ?? []).filter((pt) => pt.roomId !== roomId)
    project.updatedAt = new Date().toISOString()
    persist()
  }

  function addPoint(
    projectId: string,
    roomId: string,
    type: PointType,
    quantity = 1,
    note?: string,
  ): Point {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) throw new Error(`Project ${projectId} not found`)
    if (!project.points) project.points = []

    const point: Point = {
      id: crypto.randomUUID(),
      projectId,
      roomId,
      type,
      quantity: Math.max(1, Math.floor(quantity)),
      note,
    }
    project.points.push(point)
    project.updatedAt = new Date().toISOString()
    persist()
    return point
  }

  function updatePoint(projectId: string, pointId: string, patch: Partial<Point>): void {
    const project = projects.value.find((p) => p.id === projectId)
    const point = project?.points?.find((pt) => pt.id === pointId)
    if (!project || !point) return
    Object.assign(point, patch)
    project.updatedAt = new Date().toISOString()
    persist()
  }

  function removePoint(projectId: string, pointId: string): void {
    const project = projects.value.find((p) => p.id === projectId)
    if (!project) return
    project.points = (project.points ?? []).filter((pt) => pt.id !== pointId)
    project.updatedAt = new Date().toISOString()
    persist()
  }

  /**
   * Обновить координаты точки на плане (см).
   * Если передать null — сбросить координаты (точка станет «неразмещённой»).
   */
  function updatePointPosition(
    projectId: string,
    pointId: string,
    x: number | null,
    y: number | null,
  ): void {
    const project = projects.value.find((p) => p.id === projectId)
    const point = project?.points?.find((pt) => pt.id === pointId)
    if (!project || !point) return

    if (x === null || y === null) {
      delete point.x
      delete point.y
    } else {
      // Округляем до 5 см — сетка 50 см, шаг 5 см для точности
      point.x = Math.round(x / 5) * 5
      point.y = Math.round(y / 5) * 5
    }

    project.updatedAt = new Date().toISOString()
    persist()
  }

  /**
   * Установить/обновить прямоугольник комнаты на плане (см).
   */
  function updateRoomRect(
    projectId: string,
    roomId: string,
    rect: { x: number; y: number; width: number; height: number } | null,
  ): void {
    const project = projects.value.find((p) => p.id === projectId)
    const room = project?.rooms?.find((r) => r.id === roomId)
    if (!project || !room) return

    if (rect === null) {
      delete room.x
      delete room.y
      delete room.width
      delete room.height
    } else {
      room.x = Math.round(rect.x / 5) * 5
      room.y = Math.round(rect.y / 5) * 5
      room.width = Math.round(rect.width / 5) * 5
      room.height = Math.round(rect.height / 5) * 5
    }

    project.updatedAt = new Date().toISOString()
    persist()
  }

  /**
   * Установить цвет комнаты (hex). null — сбросить.
   */
  function updateRoomColor(projectId: string, roomId: string, color: string | null): void {
    const project = projects.value.find((p) => p.id === projectId)
    const room = project?.rooms?.find((r) => r.id === roomId)
    if (!project || !room) return

    if (color === null) {
      delete room.color
    } else {
      room.color = color
    }

    project.updatedAt = new Date().toISOString()
    persist()
  }

  return {
    projects,
    activeProjectId,
    activeProject,
    createProject,
    deleteProject,
    setActive,
    updateProject,
    addItem,
    updateItem,
    removeItem,
    replaceItems,
    updatePointPosition,
    updateRoomRect,
    updateRoomColor,
    exportToJson,
    importFromJson,
    // Планировщик
    addRoom,
    renameRoom,
    removeRoom,
    addPoint,
    updatePoint,
    removePoint,
  }
})

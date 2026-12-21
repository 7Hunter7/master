import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Project, EstimateItem } from '@/types/estimate'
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
  }
})

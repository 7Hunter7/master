<template>
  <div class="projects-view">
    <header class="projects-view__header">
      <div>
        <h1 class="projects-view__title">Проекты</h1>
        <p class="projects-view__meta">Всего проектов: {{ store.projects.length }}</p>
      </div>
      <div class="projects-view__actions">
        <UniversalButton
          variant="secondary"
          left-icon="/icons/database-export.svg"
          :disabled="store.projects.length === 0"
          @click="exportAll"
        >
          Экспортировать
        </UniversalButton>
        <UniversalButton
          variant="secondary"
          left-icon="/icons/database-backup.svg"
          @click="triggerImport"
        >
          Импортировать
        </UniversalButton>
        <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="openCreateModal">
          Новый проект
        </UniversalButton>
      </div>
    </header>

    <UniversalEmptyState
      v-if="store.projects.length === 0"
      icon="/icons/info.svg"
      title="Проектов пока нет"
      description="Создайте первый проект, чтобы начать расчёт смет"
    >
      <template #actions>
        <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="openCreateModal">
          Создать проект
        </UniversalButton>
      </template>
    </UniversalEmptyState>

    <div v-else class="projects-grid">
      <ProjectCard
        v-for="project in store.projects"
        :key="project.id"
        :project="project"
        @open="openProject(project.id)"
        @delete="confirmDelete(project)"
        @rename="(name) => renameProject(project.id, name)"
      />
    </div>

    <UniversalModal
      :visible="showCreateModal"
      title="Новый проект"
      confirm-text="Создать"
      :is-confirm-disabled="!newProjectName.trim()"
      @confirm="handleCreate"
      @close="showCreateModal = false"
      @update:visible="showCreateModal = $event"
    >
      <UniversalInput
        v-model="newProjectName"
        label="Название проекта"
        placeholder="Например: Квартира Ивановых"
        required
        clearable
      />
    </UniversalModal>

    <UniversalModal
      :visible="showDeleteModal"
      title="Удалить проект?"
      :description="
        deleteTarget
          ? `Проект «${deleteTarget.name}» и все его позиции будут удалены безвозвратно.`
          : ''
      "
      confirm-text="Удалить"
      cancel-text="Отмена"
      @confirm="handleDelete"
      @close="showDeleteModal = false"
      @update:visible="showDeleteModal = $event"
    />

    <UniversalModal
      :visible="showImportModal"
      title="Импорт проектов"
      :show-actions="false"
      @close="showImportModal = false"
      @update:visible="showImportModal = $event"
    >
      <div class="import-modal">
        <p class="import-modal__hint">
          Файл: <strong>{{ importFileName }}</strong>
          <br />
          Проектов в файле: <strong>{{ importPreviewCount }}</strong>
        </p>

        <div class="import-modal__modes">
          <label class="import-mode">
            <input type="radio" value="merge" v-model="importMode" />
            <span> <strong>Объединить</strong> — добавить новые, обновить существующие по ID </span>
          </label>
          <label class="import-mode">
            <input type="radio" value="replace" v-model="importMode" />
            <span> <strong>Заменить</strong> — удалить текущие проекты и загрузить из файла </span>
          </label>
        </div>

        <div class="import-modal__actions">
          <UniversalButton variant="secondary" @click="showImportModal = false">
            Отмена
          </UniversalButton>
          <UniversalButton variant="primary" @click="handleImport"> Импортировать </UniversalButton>
        </div>
      </div>
    </UniversalModal>

    <input
      ref="fileInput"
      type="file"
      accept="application/json,.json"
      class="projects-view__file-input"
      @change="onFileSelected"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useProjectStore } from '@/stores/useProjectStore'
import ProjectCard from '@/components/project/ProjectCard.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import UniversalEmptyState from '@/components/UI/UniversalEmptyState.vue'
import UniversalModal from '@/components/UI/UniversalModal.vue'
import UniversalInput from '@/components/UI/UniversalInput.vue'
import { downloadJson, readJsonFile, makeBackupFilename } from '@/composables/useJsonBackup'
import type { Project } from '@/types/estimate'

const store = useProjectStore()
const router = useRouter()

const showCreateModal = ref<boolean>(false)
const newProjectName = ref<string>('')

const showDeleteModal = ref<boolean>(false)
const deleteTarget = ref<Project | null>(null)

/* ---------- Импорт ---------- */

const fileInput = ref<HTMLInputElement | null>(null)
const showImportModal = ref<boolean>(false)
const importContent = ref<string>('')
const importFileName = ref<string>('')
const importPreviewCount = ref<number>(0)
const importMode = ref<'merge' | 'replace'>('merge')

/* ---------- Создание ---------- */

function openCreateModal(): void {
  newProjectName.value = ''
  showCreateModal.value = true
}

function handleCreate(): void {
  const name = newProjectName.value.trim()
  if (!name) return
  const project = store.createProject(name)
  showCreateModal.value = false
  store.setActive(project.id)
  router.push({ name: 'estimate' })
}

/* ---------- Открытие / удаление / переименование ---------- */

function openProject(id: string): void {
  store.setActive(id)
  router.push({ name: 'estimate' })
}

function confirmDelete(project: Project): void {
  deleteTarget.value = project
  showDeleteModal.value = true
}

function handleDelete(): void {
  if (!deleteTarget.value) return
  store.deleteProject(deleteTarget.value.id)
  showDeleteModal.value = false
  deleteTarget.value = null
}

function renameProject(id: string, name: string): void {
  store.updateProject(id, { name })
}

/* ---------- Экспорт ---------- */

function exportAll(): void {
  const json = store.exportToJson()
  downloadJson(makeBackupFilename('electrical-projects'), json)
}

/* ---------- Импорт ---------- */

function triggerImport(): void {
  fileInput.value?.click()
}

async function onFileSelected(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  try {
    const content = await readJsonFile(file)
    // Проверяем, что JSON валиден и содержит проекты
    const parsed = JSON.parse(content) as unknown
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && 'projects' in parsed
        ? (parsed as { projects: unknown }).projects
        : null

    if (!Array.isArray(list)) {
      throw new Error('В файле не найдено проектов')
    }

    importContent.value = content
    importFileName.value = file.name
    importPreviewCount.value = list.length
    importMode.value = 'merge'
    showImportModal.value = true
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Не удалось прочитать файл'
    window.alert(`Ошибка импорта: ${msg}`)
  } finally {
    // Сбрасываем input, чтобы можно было выбрать тот же файл повторно
    input.value = ''
  }
}

function handleImport(): void {
  try {
    const count = store.importFromJson(importContent.value, importMode.value)
    showImportModal.value = false
    importContent.value = ''
    importFileName.value = ''
    window.alert(`Импортировано проектов: ${count}`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Не удалось импортировать'
    window.alert(`Ошибка импорта: ${msg}`)
  }
}
</script>

<style lang="scss" scoped>
.projects-view {
  padding: var(--spacing-l);
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-l);
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--spacing-m);
    flex-wrap: wrap;
  }
  &__actions {
    display: flex;
    gap: var(--spacing-s);
    flex-wrap: wrap;
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--subtitleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    margin: 0;
  }
  &__meta {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
    margin-top: var(--spacing-xxs);
  }
  &__file-input {
    display: none;
  }
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--spacing-m);
}
.import-modal {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-m);
  &__hint {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextSecondary);
    line-height: 1.5;
    margin: 0;
  }
  &__modes {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-s);
  }
  &__actions {
    display: flex;
    gap: var(--spacing-s);
    justify-content: flex-end;
    margin-top: var(--spacing-s);
  }
}

.import-mode {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-s);
  padding: var(--spacing-s);
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  cursor: pointer;
  transition: var(--transitionAll);
  font-family: var(--fontFamilyBody);
  font-size: var(--descriptionFontSize);
  color: var(--colorTextSecondary);
  &:hover {
    border-color: var(--colorPrimary);
    background: var(--colorBackgroundSecondary);
  }
  input[type='radio'] {
    margin-top: 2px;
    flex-shrink: 0;
  }
  strong {
    color: var(--colorTextPrimary);
  }
}
</style>

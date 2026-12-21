<template>
  <div class="projects-view">
    <header class="projects-view__header">
      <div>
        <h1 class="projects-view__title">Проекты</h1>
        <p class="projects-view__meta">Всего проектов: {{ store.projects.length }}</p>
      </div>
      <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="openCreateModal">
        Новый проект
      </UniversalButton>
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
import type { Project } from '@/types/estimate'

const store = useProjectStore()
const router = useRouter()

const showCreateModal = ref<boolean>(false)
const newProjectName = ref<string>('')

const showDeleteModal = ref<boolean>(false)
const deleteTarget = ref<Project | null>(null)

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
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--spacing-m);
}
</style>

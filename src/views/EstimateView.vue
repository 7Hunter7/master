<template>
  <div class="estimate-view">
    <header class="estimate-view__header">
      <div class="estimate-view__title-block">
        <div v-if="project" class="estimate-view__title-row">
          <input
            v-if="isEditingTitle"
            ref="titleInput"
            v-model="draftTitle"
            class="estimate-view__title-input"
            @keydown.enter.prevent="commitTitle"
            @keydown.esc.prevent="cancelTitle"
            @blur="commitTitle"
          />
          <template v-else>
            <h1
              class="estimate-view__title"
              title="Двойной клик — переименовать"
              @dblclick="startTitleEdit"
            >
              {{ project.name }}
            </h1>
            <UniversalButton
              variant="ghost"
              size="sm"
              minimal
              rounded
              left-icon="/icons/edit-pencil.svg"
              aria-label="Переименовать проект"
              title="Переименовать"
              @click="startTitleEdit"
            />
          </template>
        </div>
        <h1 v-else class="estimate-view__title">Проект не выбран</h1>

        <p v-if="project" class="estimate-view__meta">
          Позиций: {{ project.items.length }} · Обновлён:
          {{ formatUpdated(project.updatedAt) }}
        </p>
      </div>

      <div class="estimate-view__actions">
        <UniversalButton
          variant="secondary"
          left-icon="/icons/printing-page.svg"
          :disabled="!project || project.items.length === 0"
          @click="printEstimate"
        >
          Печать / PDF
        </UniversalButton>
        <UniversalButton
          variant="primary"
          left-icon="/icons/add.svg"
          :disabled="!project"
          @click="showAddModal = true"
        >
          Добавить позицию
        </UniversalButton>
      </div>
    </header>

    <UniversalErrorState
      v-if="!project"
      title="Проект не выбран"
      message="Выберите проект в списке или создайте новый"
      :show-retry="false"
    />

    <template v-else>
      <EstimateTable
        :items="project.items"
        @update:quantity="(id, v) => updateItem(id, { quantity: v })"
        @update:unit-price="(id, v) => updateItem(id, { unitPrice: v })"
        @update:install-price="(id, v) => updateItem(id, { installPrice: v })"
        @remove="removeItem"
        @add="showAddModal = true"
      />

      <EstimateSummary v-if="project.items.length > 0" :totals="totals" />
    </template>

    <AddPositionModal
      :visible="showAddModal"
      @update:visible="showAddModal = $event"
      @add="handleAdd"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useProjectStore } from '@/stores/useProjectStore'
import EstimateTable from '@/components/estimate/EstimateTable.vue'
import EstimateSummary from '@/components/estimate/EstimateSummary.vue'
import AddPositionModal from '@/components/estimate/AddPositionModal.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import UniversalErrorState from '@/components/UI/UniversalErrorState.vue'
import { useEstimateCalculations } from '@/composables/useEstimateCalculations'
import type { EstimateItem } from '@/types/estimate'

const store = useProjectStore()
const { activeProject: project } = storeToRefs(store)
const { totals: calcTotals } = useEstimateCalculations()

const showAddModal = ref(false)

const totals = computed(() => calcTotals(project.value?.items ?? []))

function updateItem(itemId: string, patch: Partial<EstimateItem>): void {
  if (!project.value) return
  store.updateItem(project.value.id, itemId, patch)
}

function removeItem(itemId: string): void {
  if (!project.value) return
  store.removeItem(project.value.id, itemId)
}

function handleAdd(payload: Omit<EstimateItem, 'id' | 'projectId'>): void {
  if (!project.value) return
  store.addItem(project.value.id, payload)
  showAddModal.value = false
}

function printEstimate(): void {
  // Нативный диалог печати: пользователь выбирает «Сохранить как PDF»
  window.print()
}

function formatUpdated(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/* ---------- Inline-edit названия в шапке ---------- */

const isEditingTitle = ref(false)
const draftTitle = ref('')
const titleInput = ref<HTMLInputElement | null>(null)

function startTitleEdit(): void {
  if (!project.value) return
  draftTitle.value = project.value.name
  isEditingTitle.value = true
  nextTick(() => {
    titleInput.value?.focus()
    titleInput.value?.select()
  })
}

function cancelTitle(): void {
  isEditingTitle.value = false
  draftTitle.value = ''
}

function commitTitle(): void {
  if (!isEditingTitle.value || !project.value) return
  const name = draftTitle.value.trim()
  if (name && name !== project.value.name) {
    store.updateProject(project.value.id, { name })
  }
  isEditingTitle.value = false
  draftTitle.value = ''
}

/** При смене активного проекта — выйти из редактирования */
watch(project, () => {
  isEditingTitle.value = false
  draftTitle.value = ''
})
</script>

<style lang="scss" scoped>
.estimate-view {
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
  &__title-block {
    min-width: 0;
  }
  &__title-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--subtitleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    margin: 0;
    cursor: text;
    word-break: break-word;
  }
  &__title-input {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding: 0;
    font-family: var(--fontFamilyHeading);
    font-size: var(--subtitleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    background: transparent;
    border: none;
    border-bottom: 2px solid var(--colorPrimary);
    outline: none;
  }
  &__meta {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
    margin-top: var(--spacing-xxs);
  }
  &__actions {
    display: flex;
    gap: var(--spacing-s);
    flex-wrap: wrap;
  }
}
</style>

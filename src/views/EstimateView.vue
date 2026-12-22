<template>
  <div class="estimate-view">
    <header class="estimate-view__header">
      <div>
        <h1 class="estimate-view__title">{{ project?.name ?? 'Проект не выбран' }}</h1>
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
import { ref, computed } from 'vue'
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
}
</style>

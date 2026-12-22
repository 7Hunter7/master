<template>
  <UniversalModal
    :visible="visible"
    title="Добавить позицию"
    size="lg"
    confirm-text="Добавить"
    :is-confirm-disabled="!canSubmit"
    @confirm="handleConfirm"
    @close="close"
    @update:visible="$emit('update:visible', $event)"
  >
    <div class="add-position-modal">
      <UniversalDropdown
        v-model="selectedCatalogId"
        :options="catalogOptions"
        label="Позиция из справочника"
        placeholder="Выберите материал или работу"
        searchable
        required
      />

      <template v-if="selectedCatalog">
        <div class="preview">
          <div class="preview__row">
            <span class="preview__label">Материал:</span>
            <span class="preview__value">{{ selectedCatalog.material }}</span>
          </div>
          <div class="preview__row">
            <span class="preview__label">Материалы:</span>
            <span class="preview__value">
              {{ formatPrice(selectedCatalog.unitPrice) }} /
              {{ selectedCatalog.unit }}
            </span>
          </div>
          <div class="preview__row">
            <span class="preview__label">Монтаж:</span>
            <span class="preview__value">
              {{ formatPrice(selectedCatalog.installPrice) }} /
              {{ selectedCatalog.unit }}
            </span>
          </div>
        </div>

        <UniversalInput
          v-model="quantity"
          type="number"
          label="Количество"
          :min="0"
          :step="1"
          :suffix="selectedCatalog.unit"
          required
        />
      </template>
    </div>
  </UniversalModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UniversalModal from '@/components/UI/UniversalModal.vue'
import UniversalDropdown, { type DropdownOption } from '@/components/UI/UniversalDropdown.vue'
import UniversalInput from '@/components/UI/UniversalInput.vue'
import { materialsCatalog } from '@/data/materialsCatalog'
import { usePriceFormat } from '@/composables/usePriceFormat'
import type { CatalogItem, EstimateItem } from '@/types/estimate'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'add', payload: Omit<EstimateItem, 'id' | 'projectId'>): void
}>()

const { formatPrice } = usePriceFormat()

const selectedCatalogId = ref<string | null>(null)
const quantity = ref<number>(1)

const catalogOptions = computed<DropdownOption[]>(() =>
  materialsCatalog.map((c) => ({
    value: c.id,
    label: c.position,
    description: c.material,
  })),
)

const selectedCatalog = computed<CatalogItem | null>(() => {
  if (!selectedCatalogId.value) return null
  return materialsCatalog.find((c) => c.id === selectedCatalogId.value) ?? null
})

const canSubmit = computed<boolean>(() => {
  return selectedCatalog.value !== null && Number.isFinite(quantity.value) && quantity.value > 0
})

function close(): void {
  emit('update:visible', false)
}

function handleConfirm(): void {
  if (!canSubmit.value || !selectedCatalog.value) return
  const cat = selectedCatalog.value
  emit('add', {
    position: cat.position,
    material: cat.material,
    unit: cat.unit,
    quantity: quantity.value,
    unitPrice: cat.unitPrice,
    installPrice: cat.installPrice,
  })
  reset()
}

function reset(): void {
  selectedCatalogId.value = null
  quantity.value = 1
}

// Сброс при каждом открытии модалки
watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) {
      reset()
    }
  },
)
</script>

<style lang="scss" scoped>
.add-position-modal {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-m);
}
.preview {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-m);
  background: var(--colorBackgroundSecondary);
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  font-family: var(--fontFamilyBody);
  font-size: var(--descriptionFontSize);
  &__row {
    display: flex;
    justify-content: space-between;
    gap: var(--spacing-s);
  }
  &__label {
    color: var(--colorTextTertiary);
    flex-shrink: 0;
  }
  &__value {
    color: var(--colorTextPrimary);
    font-weight: var(--textFontWeight);
    text-align: right;
  }
}
</style>

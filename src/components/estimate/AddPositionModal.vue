<template>
  <UniversalModal
    :visible="visible"
    title="Добавить позицию"
    size="lg"
    confirm-text="Добавить"
    :is-confirm-disabled="!selectedCatalog"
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
            <span class="preview__label">Цена мат.:</span>
            <span class="preview__value"
              >{{ formatPrice(selectedCatalog.unitPrice) }} / {{ selectedCatalog.unit }}</span
            >
          </div>
          <div class="preview__row">
            <span class="preview__label">Монтаж:</span>
            <span class="preview__value"
              >{{ formatPrice(selectedCatalog.installPrice) }} / {{ selectedCatalog.unit }}</span
            >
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
import { ref, computed, watch } from 'vue'
import UniversalModal from '@/components/UI/UniversalModal.vue'
import UniversalDropdown from '@/components/UI/UniversalDropdown.vue'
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

const catalogOptions = computed(() =>
  materialsCatalog.map((c) => ({
    value: c.id,
    label: c.position,
    description: c.material,
  })),
)
</script>

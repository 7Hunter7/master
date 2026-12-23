<template>
  <div class="estimate-table">
    <table class="estimate-table__table">
      <thead>
        <tr>
          <th class="col-position">Позиция</th>
          <th class="col-qty">Кол-во</th>
          <th class="col-unit">Ед.</th>
          <th class="col-price">Материалы, ₽</th>
          <th class="col-install">Монтаж, ₽</th>
          <th class="col-total">Итого, ₽</th>
          <th class="col-actions"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.id" class="estimate-table__row">
          <td class="col-position">
            <div class="position-cell">
              <span class="position-cell__title">{{ item.position }}</span>
              <span class="position-cell__material">{{ item.material }}</span>
              <span v-if="item.roomList" class="position-cell__rooms">
                Комнаты: {{ item.roomList }}
              </span>
            </div>
          </td>
          <td class="col-qty">
            <UniversalInput
              :model-value="item.quantity"
              type="number"
              size="sm"
              :min="0"
              :step="1"
              @update:model-value="(v) => onQuantity(item.id, v)"
            />
          </td>
          <td class="col-unit">{{ item.unit }}</td>
          <td class="col-price">
            <UniversalInput
              :model-value="item.unitPrice"
              type="number"
              size="sm"
              :min="0"
              :step="1"
              @update:model-value="(v) => onUnitPrice(item.id, v)"
            />
          </td>
          <td class="col-install">
            <UniversalInput
              :model-value="item.installPrice"
              type="number"
              size="sm"
              :min="0"
              :step="1"
              @update:model-value="(v) => onInstallPrice(item.id, v)"
            />
          </td>
          <td class="col-total">
            <span class="total-value">{{ formatPrice(itemTotal(item)) }}</span>
          </td>
          <td class="col-actions">
            <UniversalButton
              variant="ghost"
              size="sm"
              minimal
              rounded
              left-icon="/icons/close.svg"
              aria-label="Удалить позицию"
              @click="onRemove(item.id)"
            />
          </td>
        </tr>
      </tbody>
    </table>

    <UniversalEmptyState
      v-if="items.length === 0"
      icon="/icons/info.svg"
      title="Смета пуста"
      description="Добавьте первую позицию, чтобы начать расчёт"
    >
      <template #actions>
        <UniversalButton variant="primary" left-icon="/icons/add.svg" @click="$emit('add')">
          Добавить позицию
        </UniversalButton>
      </template>
    </UniversalEmptyState>
  </div>
</template>

<script setup lang="ts">
import { toRefs } from 'vue'
import type { EstimateItem } from '@/types/estimate'
import UniversalInput from '@/components/UI/UniversalInput.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import UniversalEmptyState from '@/components/UI/UniversalEmptyState.vue'
import { useEstimateCalculations } from '@/composables/useEstimateCalculations'
import { usePriceFormat } from '@/composables/usePriceFormat'

const props = defineProps<{
  items: EstimateItem[]
}>()

const emit = defineEmits<{
  (e: 'update:quantity', id: string, value: number): void
  (e: 'update:unitPrice', id: string, value: number): void
  (e: 'update:installPrice', id: string, value: number): void
  (e: 'remove', id: string): void
  (e: 'add'): void
}>()

const { items } = toRefs(props)
const { itemTotal } = useEstimateCalculations()
const { formatPrice } = usePriceFormat()

function coerceNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function onQuantity(id: string, value: unknown): void {
  emit('update:quantity', id, coerceNumber(value))
}
function onUnitPrice(id: string, value: unknown): void {
  emit('update:unitPrice', id, coerceNumber(value))
}
function onInstallPrice(id: string, value: unknown): void {
  emit('update:installPrice', id, coerceNumber(value))
}
function onRemove(id: string): void {
  emit('remove', id)
}
</script>

<style lang="scss" scoped>
.estimate-table {
  width: 100%;
  overflow-x: auto;

  &__table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--fontFamilyBody);
  }

  thead {
    background: var(--colorBackgroundSecondary);
    th {
      padding: var(--spacing-s);
      text-align: left;
      font-family: var(--fontFamilyHeading);
      font-size: var(--descriptionFontSize);
      font-weight: var(--titleFontWeight);
      color: var(--colorTextSecondary);
      border-bottom: var(--borderDefault);
      white-space: nowrap;
    }
  }

  &__row {
    border-bottom: var(--borderDefault);
    &:hover {
      background: var(--colorBackgroundSecondary);
    }
    td {
      padding: var(--spacing-s);
      vertical-align: center;
      font-size: var(--descriptionFontSize);
      color: var(--colorTextPrimary);
    }
  }

  .col-position {
    min-width: 260px;
  }
  .col-qty,
  .col-price,
  .col-install {
    width: 110px;
  }
  .col-unit {
    width: 50px;
    text-align: center;
  }
  .col-total {
    width: 120px;
    text-align: right;
  }
  .col-actions {
    width: 48px;
  }
}

.position-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  &__title {
    font-weight: var(--textFontWeight);
    color: var(--colorTextPrimary);
  }
  &__material {
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
  &__rooms {
    font-size: var(--descriptionFontSize);
    color: var(--colorPrimary);
    font-weight: var(--textFontWeight);
  }
}

.total-value {
  font-weight: var(--titleFontWeight);
  color: var(--colorTextPrimary);
  white-space: nowrap;
}
</style>

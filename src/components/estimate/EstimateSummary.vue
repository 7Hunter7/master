<template>
  <div class="estimate-summary">
    <div class="estimate-summary__row">
      <span class="label">Материалы:</span>
      <span class="value">{{ formatPrice(totals.material) }}</span>
    </div>
    <div class="estimate-summary__row">
      <span class="label">Монтажные работы:</span>
      <span class="value">{{ formatPrice(totals.install) }}</span>
    </div>
    <div class="estimate-summary__row estimate-summary__row--grand">
      <span class="label">Итого:</span>
      <span class="value">{{ formatPrice(totals.grand) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EstimateTotals } from '@/types/estimate'
import { usePriceFormat } from '@/composables/usePriceFormat'

defineProps<{
  totals: EstimateTotals
}>()

const { formatPrice } = usePriceFormat()
</script>

<style lang="scss" scoped>
.estimate-summary {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-m);
  background: var(--colorBackgroundSecondary);
  border-radius: var(--borderRadiusSmall);
  border: var(--borderDefault);
  font-family: var(--fontFamilyBody);

  &__row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: var(--defaultFontSize);
    color: var(--colorTextSecondary);

    .label {
      font-family: var(--fontFamilyHeading);
    }
    .value {
      font-weight: var(--textFontWeight);
      color: var(--colorTextPrimary);
    }

    &--grand {
      padding-top: var(--spacing-xs);
      border-top: var(--borderDefault);
      font-size: var(--titleFontSize);
      color: var(--colorTextPrimary);
      .label {
        font-weight: var(--titleFontWeight);
      }
      .value {
        font-weight: var(--titleFontWeight);
        color: var(--colorPrimary);
      }
    }
  }
}
</style>

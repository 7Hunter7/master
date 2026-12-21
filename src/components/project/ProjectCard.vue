<template>
  <article class="project-card" @click="$emit('open')">
    <header class="project-card__header">
      <h3 class="project-card__title">{{ project.name }}</h3>
      <UniversalButton
        variant="ghost"
        size="sm"
        minimal
        rounded
        left-icon="/icons/close.svg"
        aria-label="Удалить проект"
        @click.stop="$emit('delete')"
      />
    </header>

    <div class="project-card__stats">
      <div class="stat">
        <span class="stat__label">Позиций:</span>
        <span class="stat__value">{{ project.items.length }}</span>
      </div>
      <div class="stat">
        <span class="stat__label">Сумма:</span>
        <span class="stat__value">{{ formatPrice(grandTotal) }}</span>
      </div>
    </div>

    <footer class="project-card__footer">
      <span class="project-card__date"> Обновлён: {{ formatDate(project.updatedAt) }} </span>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'
import { usePriceFormat } from '@/composables/usePriceFormat'
import { useEstimateCalculations } from '@/composables/useEstimateCalculations'
import type { Project } from '@/types/estimate'

const props = defineProps<{
  project: Project
}>()

defineEmits<{
  (e: 'open'): void
  (e: 'delete'): void
}>()

const { formatPrice } = usePriceFormat()
const { totals } = useEstimateCalculations()

const grandTotal = computed<number>(() => totals(props.project.items).grand)

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
</script>

<style lang="scss" scoped>
.project-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
  padding: var(--spacing-m);
  background: var(--colorBackgroundPrimary);
  border: var(--borderDefault);
  border-radius: var(--borderRadiusSmall);
  cursor: pointer;
  transition: var(--transitionAll);
  &:hover {
    border-color: var(--colorBackgroundAccent);
    box-shadow: var(--boxShadow);
  }
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--spacing-xs);
  }
  &__title {
    margin: 0;
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    color: var(--colorTextPrimary);
    word-break: break-word;
  }
  &__stats {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
  }
  &__footer {
    margin-top: var(--spacing-xs);
    padding-top: var(--spacing-xs);
    border-top: var(--borderDefault);
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
}
.stat {
  display: flex;
  justify-content: space-between;
  gap: var(--spacing-s);
  &__label {
    color: var(--colorTextTertiary);
  }
  &__value {
    color: var(--colorTextPrimary);
    font-weight: var(--textFontWeight);
  }
}
</style>

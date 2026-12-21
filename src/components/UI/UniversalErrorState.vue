<template>
  <div class="error-state flex-center-column">
    <div class="error-state__icon flex-center">
      <UniversalIcon
        :icon="icon"
        :size="iconSize"
        color="var(--colorError)"
        :hover-effect="false"
      />
    </div>
    <h3 class="error-state__title">{{ title }}</h3>
    <p class="error-state__message">{{ message }}</p>
    <div class="error-state__actions flex-center">
      <slot name="actions">
        <UniversalButton
          v-if="showRetry"
          variant="outline"
          size="md"
          left-icon="/icons/refresh.svg"
          @click="$emit('retry')"
        >
          {{ retryText }}
        </UniversalButton>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import UniversalIcon from '@/components/UI/UniversalIcon.vue'
import UniversalButton from '@/components/UI/UniversalButton.vue'

/**
 * UniversalErrorState — универсальное состояние ошибки.
 *
 * @example
 * <UniversalErrorState
 *   title="Ошибка загрузки"
 *   :message="error"
 *   @retry="refresh"
 * />
 */

const props = withDefaults(
  defineProps<{
    icon?: string
    title?: string
    message?: string
    iconSize?: number | string
    showRetry?: boolean
    retryText?: string
  }>(),
  {
    icon: '/icons/error.svg',
    title: 'Ошибка',
    message: '',
    iconSize: 'var(--iconSizeLarge)',
    showRetry: true,
    retryText: 'Повторить',
  },
)

defineEmits<{
  (e: 'retry'): void
}>()
</script>

<style lang="scss" scoped>
.error-state {
  gap: var(--spacing-m);
  min-height: 300px;
  text-align: center;
  padding: var(--spacing-xxl);
  &__icon {
    width: 64px;
    height: 64px;
    background: rgba(var(--colorError-rgb), 0.1);
    border-radius: 50%;
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    letter-spacing: 0.01em;
    color: var(--colorTextPrimary);
  }
  &__message {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextSecondary);
  }
  &__actions {
    gap: var(--spacing-s);
    margin-top: var(--spacing-s);
  }
}
</style>

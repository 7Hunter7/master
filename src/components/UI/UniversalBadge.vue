<template>
  <div class="universal-badge" :class="[variant, { 'is-hint': isHint }]">
    <div class="badge-icon-container flex-center">
      <slot name="icon">
        <UniversalIcon
          v-if="defaultIcon"
          :icon="defaultIcon"
          :size="badgeIconSize"
          color="currentColor"
          :hover-effect="false"
        />
      </slot>
    </div>
    <span class="badge-content">
      <slot></slot>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'

/**
 * UniversalBadge — универсальный бейдж с иконкой и текстом.
 *
 * @example
 * <UniversalBadge variant="success">Операция выполнена</UniversalBadge>
 * <UniversalBadge variant="error">Не удалось сохранить данные</UniversalBadge>
 * <UniversalBadge variant="hint" is-hint>Заполните все обязательные поля</UniversalBadge>
 */

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'hint'

const props = withDefaults(
  defineProps<{
    variant?: BadgeVariant
    isHint?: boolean
  }>(),
  {
    variant: 'default',
    isHint: false,
  },
)

const ICONS: Record<BadgeVariant, string> = {
  success: '/icons/apply.svg',
  warning: '/icons/warning.svg',
  error: '/icons/error.svg',
  hint: '/icons/info.svg',
  default: '/icons/info.svg',
}

const defaultIcon = computed<string>(() => ICONS[props.variant])

const badgeIconSize = computed<string>(() =>
  props.variant === 'hint' ? 'var(--iconSizeSmall)' : 'var(--iconSizeDefault)',
)
</script>

<style lang="scss" scoped>
.universal-badge {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--spacing-xs);
  border-radius: var(--borderRadiusLittle);
  margin: var(--spacing-m) 0;
  padding: var(--spacing-xs) var(--spacing-s);
  transition: var(--transitionAll);
  .badge-icon-container {
    flex-shrink: 0;
  }
  .badge-content {
    text-align: left;
    font-family: var(--fontFamilyHeading);
    font-size: var(--descriptionFontSize);
    font-weight: var(--textFontWeight);
    letter-spacing: 0.02em;
    line-height: 1.4;
  }
  &.default {
    background: var(--colorBackgroundTertiary);
    color: var(--colorTextSecondary);
  }
  &.success {
    background: rgba(var(--colorSuccess-rgb), 0.1);
    color: var(--colorTextGreen);
    border: 1px solid rgba(var(--colorSuccess-rgb), 0.3);
  }
  &.warning {
    background: rgba(var(--colorWarning-rgb), 0.1);
    color: var(--colorTextWarning);
    border: 1px solid rgba(var(--colorWarning-rgb), 0.3);
  }
  &.error {
    background: rgba(var(--colorError-rgb), 0.1);
    color: var(--colorTextRed);
    border: 1px solid rgba(var(--colorError-rgb), 0.3);
  }
  &.hint {
    display: flex;
    width: 100%;
    margin: var(--spacing-m) 0;
    padding: var(--spacing-s);
    background: rgba(var(--colorPrimary-rgb), 0.1);
    border: 1px solid rgba(var(--colorPrimary-rgb), 0.2);
    border-radius: var(--borderRadiusSmall);
    font-family: var(--fontFamilyBody);
    color: var(--colorTextSecondary);
  }
}
@media (max-width: 480px) {
  .universal-badge {
    width: 100%;
    justify-content: center;
    margin: var(--spacing-s) 0;
    .badge-content {
      text-align: center;
    }
    &.hint {
      margin: var(--spacing-s) 0;
    }
  }
}
[data-theme='dark'] {
  .universal-badge.hint {
    background: rgba(var(--colorPrimary-rgb), 0.15);
    border-color: rgba(var(--colorPrimary-rgb), 0.3);
  }
}
</style>

<template>
  <div
    class="universal-icon"
    :class="{
      'is-clickable': clickable,
      'has-hover': hoverEffect,
    }"
    @click="handleClick"
    role="img"
    :aria-label="ariaLabel"
  >
    <span class="universal-icon__mask" :style="maskStyle"></span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * UniversalIcon — универсальная иконка на основе CSS mask-image.
 *
 * @example
 * <!-- Обычная иконка с лёгким ховером -->
 * <UniversalIcon icon="/icons/info.svg" :size="20" />
 * <!-- Иконка без ховера -->
 * <UniversalIcon icon="/icons/status.svg" :size="20" :hover-effect="false" />
 * <!-- Кликабельная -->
 * <UniversalIcon icon="/icons/close.svg" clickable @click="close" />
 */

type IconSize = number | string

const props = withDefaults(
  defineProps<{
    /** URL SVG-иконки */
    icon: string
    /** Цвет иконки (любое CSS-значение) */
    color?: string
    /** Размер: px (число) или CSS-переменная (строка) */
    size?: IconSize
    /** Кликабельность (ховер-эффект + курсор) */
    clickable?: boolean
    /** Показывать ховер при наведении */
    hoverEffect?: boolean
    /** ARIA-метка */
    ariaLabel?: string
  }>(),
  {
    color: 'var(--colorTextPrimary)',
    size: 'var(--iconSizeMedium)',
    clickable: false,
    hoverEffect: true,
    ariaLabel: 'icon',
  },
)

const emit = defineEmits<{
  (e: 'click'): void
}>()

const maskStyle = computed<Record<string, string>>(() => {
  const sizeValue = typeof props.size === 'number' ? `${props.size}px` : props.size

  // Runtime-guard: пустой icon не должен ломать mask-image
  const safeIcon = props.icon?.trim() || ''

  return {
    mask: `url('${safeIcon}') no-repeat center / contain`,
    '-webkit-mask': `url('${safeIcon}') no-repeat center / contain`,
    width: sizeValue,
    height: sizeValue,
    backgroundColor: props.color,
  }
})

function handleClick(): void {
  if (props.clickable) {
    emit('click')
  }
}
</script>

<style lang="scss" scoped>
.universal-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  flex-shrink: 0;
  // Кликабельная иконка — увеличенная область нажатия
  &.is-clickable {
    cursor: pointer;
    padding: var(--spacing-xxs);
    &:hover {
      background: var(--colorBackgroundTertiary);
      border-radius: var(--borderRadiusLittle);
    }
    &:active {
      background: var(--colorBackgroundTertiary);
      border-radius: var(--borderRadiusLittle);
    }
  }
  // Некликабельная иконка — лёгкий ховер
  &.has-hover:not(.is-clickable) {
    &:hover .universal-icon__mask {
      opacity: 0.8;
    }
  }
  &__mask {
    display: block;
    transition: var(--transitionAll);
  }
}

@media (max-width: 480px) {
  .universal-icon {
    &.is-clickable {
      padding: var(--spacing-xxxs);
    }
  }
}
</style>

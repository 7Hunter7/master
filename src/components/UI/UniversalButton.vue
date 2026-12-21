<template>
  <button
    class="universal-btn flex-center"
    :class="[
      buttonClasses,
      {
        disabled: disabled,
        active: active,
        loading: isLoading,
        minimal: isMinimal,
        shadow: shadow,
        'full-width': fullWidth,
        rounded: rounded,
      },
    ]"
    @click="handleClick"
    :disabled="disabled || isLoading"
    :style="buttonStyles"
    :aria-label="computedAriaLabel"
    :aria-busy="isLoading"
  >
    <div v-if="isLoading" class="btn-loader flex-center" aria-hidden="true">
      <div class="loader-spinner"></div>
      <span v-if="loadingText" class="loading-text">{{ loadingText }}</span>
    </div>

    <template v-else>
      <div v-if="hasLeftContent" class="btn-icon flex-center left">
        <slot name="leftIcon">
          <component v-if="leftIconComponent" :is="leftIconComponent" />
          <UniversalIcon
            v-else-if="leftIcon"
            :icon="leftIcon"
            size="var(--iconSizeDefault)"
            color="currentColor"
            :hover-effect="false"
          />
        </slot>
      </div>

      <div class="btn-content flex-center">
        <span v-if="$slots.default" class="btn-text">
          <slot></slot>
        </span>

        <div v-if="hasIndicator" class="btn-indicators flex-center">
          <span v-if="badge" class="indicator-badge" :class="`badge-${badgeVariant}`"></span>
          <span v-else-if="counter" class="indicator-counter" :class="`counter-${badgeVariant}`">
            {{ formattedCounter }}
          </span>
          <span v-else-if="tag" class="indicator-tag" :class="`tag-${badgeVariant}`">
            {{ tag }}
          </span>
        </div>
      </div>

      <div v-if="hasRightContent" class="btn-icon right">
        <slot name="rightIcon">
          <component v-if="rightIconComponent" :is="rightIconComponent" />
          <UniversalIcon
            v-else-if="rightIcon"
            :icon="rightIcon"
            size="var(--iconSizeDefault)"
            color="currentColor"
            :hover-effect="false"
          />
        </slot>
      </div>
    </template>
  </button>
</template>

<script setup lang="ts">
import { computed, useSlots, type Component } from 'vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'

/**
 * UniversalButton — универсальная кнопка с поддержкой тем, градиентов
 * и современных паттернов.
 *
 * @example
 * <!-- Базовая кнопка -->
 * <UniversalButton variant="primary" size="lg">Сохранить</UniversalButton>
 *
 * <!-- Кнопка с иконкой и счетчиком -->
 * <UniversalButton
 *   variant="secondary"
 *   color="accent"
 *   left-icon="plus"
 *   :counter="5"
 * >
 *   Новые уведомления
 * </UniversalButton>
 */

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost'
type ButtonColor =
  | 'info'
  | 'default'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'error'
  | 'primary'
  | 'secondary'
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'
type BadgeVariant = 'default' | 'contrast'

const props = withDefaults(
  defineProps<{
    isLoading?: boolean
    active?: boolean
    disabled?: boolean
    variant?: ButtonVariant
    color?: ButtonColor
    size?: ButtonSize
    shadow?: boolean
    rounded?: boolean
    fullWidth?: boolean
    /** URL или имя компонента (без "/" и ".") */
    leftIcon?: string
    /** URL или имя компонента (без "/" и ".") */
    rightIcon?: string
    badge?: boolean
    counter?: number
    tag?: string
    badgeVariant?: BadgeVariant
    loadingText?: string
    ariaLabel?: string
  }>(),
  {
    isLoading: false,
    active: false,
    disabled: false,
    variant: 'primary',
    color: 'default',
    size: 'md',
    shadow: false,
    rounded: false,
    fullWidth: false,
    leftIcon: '',
    rightIcon: '',
    badge: false,
    counter: 0,
    tag: '',
    badgeVariant: 'default',
    loadingText: '',
    ariaLabel: '',
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const slots = useSlots()

const hasLeftContent = computed<boolean>(() => Boolean(props.leftIcon) || Boolean(slots.leftIcon))
const hasRightContent = computed<boolean>(
  () => Boolean(props.rightIcon) || Boolean(slots.rightIcon),
)
const hasIndicator = computed<boolean>(() => props.badge || props.counter > 0 || Boolean(props.tag))

/** Кнопка-иконка без текста и индикаторов */
const isMinimal = computed<boolean>(
  () => (hasLeftContent.value || hasRightContent.value) && !slots.default && !hasIndicator.value,
)

const buttonClasses = computed<string>(() => `${props.variant} ${props.color} ${props.size}`)

const buttonStyles = computed<Record<string, string>>(() => ({
  '--btn-width': props.fullWidth ? '100%' : 'auto',
}))

const formattedCounter = computed<string>(() =>
  props.counter > 99 ? '99+' : props.counter.toString(),
)

function isIconUrl(icon: string): boolean {
  return icon.includes('/') || icon.includes('.')
}

const leftIconComponent = computed<Component | string | null>(() => {
  if (!props.leftIcon) return null
  return isIconUrl(props.leftIcon) ? null : props.leftIcon
})
const rightIconComponent = computed<Component | string | null>(() => {
  if (!props.rightIcon) return null
  return isIconUrl(props.rightIcon) ? null : props.rightIcon
})

/** Фолбэк на текст слота, если ariaLabel не задан */
const computedAriaLabel = computed<string | undefined>(() => {
  if (props.ariaLabel) return props.ariaLabel
  const first = slots.default?.()[0]
  if (first && typeof first.children === 'string') {
    return first.children
  }
  return undefined
})

function handleClick(event: MouseEvent): void {
  if (!props.disabled && !props.isLoading) {
    emit('click', event)
  }
}
</script>

<style lang="scss" scoped>
.universal-btn {
  // Базовые стили
  position: relative;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-s);
  border: none;
  border-radius: var(--borderRadiusSmall);
  cursor: pointer;
  transition: var(--transitionAll);
  font-family: var(--fontFamilyHeading);
  font-weight: var(--textFontWeight);
  letter-spacing: 0.02em;
  line-height: 1;
  text-decoration: none;
  outline: none;
  width: var(--btn-width, auto);
  // Убираем стандартные стили браузера
  -webkit-appearance: none;
  -moz-appearance: none;
  &:focus-visible {
    outline: 2px solid var(--colorBackgroundAccent);
    outline-offset: 2px;
  }

  // Размеры
  &.sm {
    padding: var(--spacing-xs) var(--spacing-s);
    font-size: var(--descriptionFontSize);
    min-height: 32px;
    &.minimal {
      min-width: 32px;
    }
  }
  &.md {
    font-size: var(--defaultFontSize);
    min-height: 40px;
    &.minimal {
      min-width: 40px;
    }
  }
  &.lg {
    padding: var(--spacing-m) var(--spacing-l);
    font-size: var(--titleFontSize);
    min-height: 48px;
    &.minimal {
      min-width: 48px;
    }
  }
  &.xl {
    padding: var(--spacing-l) var(--spacing-xl);
    font-size: var(--subtitleFontSize);
    min-height: 56px;
    &.minimal {
      min-width: 56px;
    }
  }

  &.rounded {
    border-radius: var(--borderRadiusLarge);
    &.minimal {
      border-radius: 50%;
    }
  }

  // Варианты кнопок
  &.primary {
    background: var(--gradientPrimary);
    color: var(--colorTextContrast);
    &:not(.disabled):hover {
      transform: translateY(calc(-1px * var(--animEnabled)));
      box-shadow: var(--boxShadowStrong);
    }
    &.active {
      background: var(--colorBackgroundAccentActive);
    }
  }

  &.secondary {
    background: var(--colorBackgroundSecondary);
    color: var(--colorTextPrimary);
    border: var(--borderDefault);
    &:not(.disabled):hover {
      background: var(--colorBackgroundTertiary);
      transform: translateY(calc(-1px * var(--animEnabled)));
    }
    &.active {
      background: var(--colorBackgroundAccent);
      color: var(--colorTextContrast);
      border-color: var(--colorBackgroundAccent);
    }
  }

  &.tertiary {
    background: transparent;
    color: var(--colorTextPrimary);
    &:not(.disabled):hover {
      background: var(--colorBackgroundSecondary);
    }
    &.active {
      background: var(--colorBackgroundAccent);
      color: var(--colorTextContrast);
    }
    &.shadow {
      box-shadow: var(--boxShadow);
      &:not(.disabled):hover {
        box-shadow: var(--boxShadowStrong);
      }
    }
  }

  &.outline {
    background: transparent;
    color: var(--colorTextPrimary);
    border: var(--borderAccent);
    &:not(.disabled):hover {
      background: var(--colorBackgroundAccent);
      color: var(--colorTextContrast);
    }
    &.active {
      background: var(--colorBackgroundAccent);
      color: var(--colorTextContrast);
    }
  }

  &.ghost {
    background: transparent;
    color: var(--colorTextPrimary);
    &:not(.disabled):hover {
      background: var(--colorBackgroundTertiary);
    }
    &.active {
      background: var(--colorBackgroundSecondary);
    }
  }

  &.minimal {
    padding: var(--spacing-xxs);
    gap: 0;
  }

  // Цветовые схемы
  &.accent {
    &.primary {
      background: var(--gradientAccent);
    }
    &.outline {
      border-color: var(--colorBackgroundAccent);
      color: var(--colorBackgroundAccent);
      &:hover {
        background: var(--colorBackgroundAccent);
        color: var(--colorTextContrast);
      }
    }
  }
  &.success {
    &.primary {
      background: var(--gradientSuccess);
    }
    &.success {
      &.outline {
        border-color: var(--colorSuccess);
        color: var(--colorSuccess);
        &:hover {
          background: var(--colorSuccess);
          color: var(--colorTextContrast);
        }
      }
    }
  }
  &.warning {
    &.primary {
      background: var(--gradientWarning);
    }
    &.outline {
      border-color: var(--colorWarning);
      color: var(--colorWarning);
      &:hover {
        background: var(--colorWarning);
        color: var(--colorTextContrast);
      }
    }
  }
  &.error {
    &.primary {
      background: var(--gradientError);
    }
    &.outline {
      border-color: var(--colorDanger);
      color: var(--colorDanger);
      &:hover {
        background: var(--colorDanger);
        color: var(--colorTextContrast);
      }
    }
  }
  &.info {
    &.primary {
      background: var(--colorPrimary);
    }
    &.outline {
      border-color: var(--colorPrimary);
      color: var(--colorPrimary);
      &:hover {
        background: var(--colorPrimary);
        color: var(--colorTextContrast);
      }
    }
  }

  // Состояния
  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none !important;
    &:hover {
      transform: none !important;
    }
  }

  &.loading {
    cursor: wait;
    .btn-content,
    .btn-icon {
      opacity: 0;
    }
  }

  // Внутренние элементы
  .btn-loader {
    gap: var(--spacing-xs);
    .loader-spinner {
      width: var(--iconSizeSmall);
      height: var(--iconSizeSmall);
      border: 2px solid currentColor;
      border-bottom-color: transparent;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    .loading-text {
      font-size: 0.875em;
    }
  }

  .btn-content {
    gap: var(--spacing-xs);
  }
  .btn-text {
    font-family: var(--fontFamilyHeading);
    font-weight: var(--textFontWeight);
    letter-spacing: 0.02em;
    line-height: 1;
    text-decoration: none;
    white-space: nowrap;
  }

  // Индикаторы
  .indicator-badge {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: currentColor;
    &.badge-contrast {
      background-color: var(--colorTextContrast);
    }
  }
  .indicator-counter {
    font-size: 0.75em;
    font-weight: var(--titleFontWeight);
    padding: 2px 6px;
    border-radius: 10px;
    background-color: currentColor;
    color: var(--colorTextContrast);
    min-width: 18px;
    text-align: center;
    &.counter-contrast {
      background-color: var(--colorTextContrast);
      color: var(--colorTextPrimary);
    }
  }
  .indicator-tag {
    font-size: 0.75em;
    font-weight: var(--textFontWeight);
    padding: 2px 6px;
    border-radius: var(--borderRadiusLittle);
    background-color: currentColor;
    color: var(--colorTextContrast);
    &.tag-contrast {
      background-color: var(--colorTextContrast);
      color: var(--colorTextPrimary);
    }
  }
}

[data-theme='dark'] {
  .universal-btn {
    &.secondary {
      background: var(--colorBackgroundTertiary);
      &:hover {
        background: var(--colorBackgroundSecondary);
      }
    }
    &.tertiary,
    &.ghost {
      &:hover {
        background: var(--colorBackgroundTertiary);
      }
    }
  }
}

@media (max-width: 768px) {
  .universal-btn {
    &.xl {
      padding: var(--spacing-m) var(--spacing-l);
      font-size: var(--titleFontSize);
      min-height: 48px;
      &.minimal {
        padding: var(--spacing-m);
        min-width: 48px;
      }
    }
    &.lg {
      padding: var(--spacing-s) var(--spacing-m);
      font-size: var(--defaultFontSize);
      min-height: 40px;
      &.minimal {
        min-width: 40px;
      }
    }
  }
}
</style>

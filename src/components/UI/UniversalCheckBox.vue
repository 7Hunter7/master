<template>
  <div class="checkbox-wrapper" :class="{ stretched }">
    <div
      class="checkbox flex-center-row"
      :class="[sizeClass, { active: state, disabled }]"
      role="checkbox"
      :aria-checked="state"
      :aria-disabled="disabled"
      :tabindex="disabled ? -1 : 0"
      @click="toggle"
      @keydown.space.prevent="toggle"
      @keydown.enter.prevent="toggle"
    >
      <UniversalIcon
        :icon="state ? '/icons/check.svg' : '/icons/checkbox_unchecked.svg'"
        color="var(--colorPrimary)"
        :size="iconSize"
        :hover-effect="false"
      />
      <div class="checkbox__content">
        <slot>
          <p class="checkbox__label">{{ label }}</p>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'

/**
 * UniversalCheckBox — универсальный чекбокс.
 *
 * @example
 * <UniversalCheckBox v-model:state="agreed" label="Я согласен" />
 *
 * @example
 * <UniversalCheckBox v-model:state="agreed" size="medium" stretched>
 *   <p class="checkbox-label">Я согласен на обработку ПДн</p>
 * </UniversalCheckBox>
 */

type CheckboxSize = 'large' | 'medium' | 'small'

const props = withDefaults(
  defineProps<{
    state?: boolean
    label?: string
    size?: CheckboxSize
    disabled?: boolean
    stretched?: boolean
    required?: boolean
  }>(),
  {
    state: false,
    label: '',
    size: 'medium',
    disabled: false,
    stretched: false,
    required: false,
  },
)

const emit = defineEmits<{
  (e: 'update:state', value: boolean): void
  (e: 'change', value: boolean): void
}>()

const sizeClass = computed<string>(() => `checkbox--${props.size}`)

const iconSize = computed<number>(() => {
  const map: Record<CheckboxSize, number> = {
    large: 24,
    medium: 20,
    small: 16,
  }
  return map[props.size]
})

function toggle(): void {
  if (props.disabled) return
  const next = !props.state
  emit('update:state', next)
  emit('change', next)
}
</script>

<style lang="scss" scoped>
.checkbox-wrapper {
  display: flex;
  width: fit-content;
  &.stretched {
    width: 100%;
  }
}
.checkbox {
  gap: var(--spacing-xs);
  padding: var(--spacing-s) var(--spacing-m);
  border: 1px solid var(--colorBorderDefault);
  border-radius: var(--borderRadiusSmall);
  background: var(--colorBackgroundSecondary);
  cursor: pointer;
  transition: var(--transitionAll);
  user-select: none;
  outline: none;
  &:hover:not(.disabled) {
    background: var(--colorBackgroundTertiary);
    border-color: var(--colorPrimary);
  }
  &.active {
    border-color: var(--colorPrimary);
    background: rgba(var(--colorPrimary-rgb), 0.05);
  }
  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  &__content {
    flex: 1;
    padding-top: 2px;
  }
  &__label {
    font-size: var(--defaultFontSize);
    color: var(--colorTextSecondary);
    line-height: 1.5;
    margin: 0;
    :deep(a) {
      color: var(--colorPrimary);
      text-decoration: underline;
      font-weight: var(--textFontWeight);
      &:hover {
        color: var(--colorPrimaryDark);
      }
    }
  }
  &--large {
    padding: var(--spacing-m) var(--spacing-l);
    .checkbox__label {
      font-size: var(--titleFontSize);
    }
  }
  &--small {
    padding: var(--spacing-xs) var(--spacing-s);
    .checkbox__label {
      font-size: var(--descriptionFontSize);
    }
  }
}
</style>

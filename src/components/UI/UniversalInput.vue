<template>
  <div class="universal-input" :class="inputClasses">
    <label v-if="label" :for="computedFieldId" class="input-label">
      {{ label }}
      <span v-if="required" class="required-asterisk">*</span>
    </label>

    <div class="input-container" @click="focusInput">
      <div v-if="leftIcon || $slots.leftIcon" class="input-icon flex-center left">
        <slot name="leftIcon">
          <component v-if="isIconComponent(leftIcon)" :is="leftIcon" />
          <UniversalIcon
            v-else-if="leftIcon"
            :icon="leftIcon"
            color="var(--colorTextTertiary)"
            :hover-effect="false"
          />
        </slot>
      </div>

      <select
        v-if="type === 'select'"
        :id="computedFieldId"
        v-model="localValue"
        :disabled="disabled"
        :required="required"
        class="input-field select-field"
        @change="handleChange"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <option v-if="placeholder" value="" disabled>
          {{ placeholder }}
        </option>
        <option
          v-for="(option, index) in options"
          :key="getOptionKey(option, index)"
          :value="getOptionValue(option)"
        >
          {{ getOptionLabel(option) }}
        </option>
        <option v-if="allowCustom" value="__custom__">
          {{ customOptionText }}
        </option>
      </select>

      <textarea
        v-else-if="type === 'textarea'"
        :id="computedFieldId"
        v-model="localValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :rows="rows"
        :maxlength="maxlength"
        class="input-field textarea-field"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="handleKeydown"
      ></textarea>

      <input
        v-else
        :id="computedFieldId"
        ref="inputRef"
        v-model="localValue"
        :type="inputType"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="type === 'date' ? true : readonly"
        :required="required"
        :min="min"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        class="input-field"
        @click="type === 'date' ? $emit('calendar-click') : null"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="handleKeydown"
      />

      <div class="input-right-content">
        <UniversalIcon
          v-if="clearable && hasValue && !disabled"
          icon="/icons/close.svg"
          size="var(--iconSizeDefault)"
          clickable
          @click="clearValue"
          :aria-label="clearLabel"
        />
        <UniversalIcon
          v-if="type === 'password'"
          :icon="passwordVisible ? '/icons/view_show.svg' : '/icons/view_hide.svg'"
          size="var(--iconSizeDefault)"
          clickable
          @click="togglePasswordVisibility"
          :aria-label="passwordToggleLabel"
        />
        <span v-if="suffix" class="input-suffix">{{ suffix }}</span>

        <div
          v-if="rightIcon || $slots.rightIcon"
          class="input-icon right"
          @click="handleRightIconClick"
        >
          <slot name="rightIcon">
            <component v-if="isIconComponent(rightIcon)" :is="rightIcon" />
            <UniversalIcon
              v-else-if="rightIcon"
              :icon="rightIcon"
              color="var(--colorTextTertiary)"
              :hover-effect="false"
            />
          </slot>
        </div>
      </div>
    </div>

    <input
      v-if="showCustomInput"
      v-model="customValue"
      :placeholder="customPlaceholder"
      class="input-field custom-input"
      @input="handleCustomInput"
      @blur="handleCustomBlur"
    />

    <div v-if="hasFeedback" class="input-feedback">
      <div v-if="error" class="error-message">{{ error }}</div>
      <div v-else-if="helperText" class="helper-text">{{ helperText }}</div>
      <div v-if="maxlength && type !== 'select'" class="character-count">
        {{ characterCount }}/{{ maxlength }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots, watch, type Component } from 'vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'

/**
 * UniversalInput — универсальный компонент ввода.
 *
 * @example
 * <UniversalInput v-model="name" label="Имя" required />
 * <UniversalInput v-model="email" type="email" left-icon="/icons/email.svg" />
 * <UniversalInput v-model="qty" type="number" :min="0" suffix="шт" />
 * <UniversalInput v-model="sel" type="select" :options="options" />
 */

type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'tel'
  | 'url'
  | 'select'
  | 'textarea'
  | 'search'
  | 'date'
type InputSize = 'sm' | 'md' | 'lg'
type InputVariant = 'default' | 'filled' | 'outlined'

/** Опция для select: примитив или объект */
export interface SelectOption {
  value: string | number
  label: string
}

type SelectOptionInput = SelectOption | string | number

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    type?: InputType
    label?: string
    placeholder?: string
    fieldId?: string
    disabled?: boolean
    readonly?: boolean
    required?: boolean
    clearable?: boolean
    leftIcon?: string
    rightIcon?: string
    suffix?: string
    error?: string
    helperText?: string
    options?: SelectOptionInput[]
    allowCustom?: boolean
    customOptionText?: string
    customPlaceholder?: string
    rows?: number
    maxlength?: number
    min?: number
    max?: number
    step?: number
    size?: InputSize
    variant?: InputVariant
  }>(),
  {
    modelValue: '',
    type: 'text',
    label: '',
    placeholder: '',
    fieldId: '',
    disabled: false,
    readonly: false,
    required: false,
    clearable: false,
    leftIcon: '',
    rightIcon: '',
    suffix: '',
    error: '',
    helperText: '',
    options: () => [],
    allowCustom: false,
    customOptionText: 'Другое...',
    customPlaceholder: 'Введите значение',
    rows: 3,
    maxlength: undefined,
    min: undefined,
    max: undefined,
    step: 1,
    size: 'md',
    variant: 'default',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number): void
  (e: 'focus', event: FocusEvent): void
  (e: 'blur', event: FocusEvent): void
  (e: 'change', value: string | number): void
  (e: 'clear'): void
  (e: 'calendar-click'): void
}>()

const slots = useSlots()
const inputRef = ref<HTMLInputElement | null>(null)
const isFocused = ref<boolean>(false)
const passwordVisible = ref<boolean>(false)
const customValue = ref<string>('')

/**
 * Генерация уникального id.
 * Используем crypto.randomUUID(), если доступен, иначе — fallback.
 */
function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `input_${crypto.randomUUID()}`
  }
  return `input_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
}
const generatedId = generateId()

const computedFieldId = computed<string>(() => props.fieldId || generatedId)

const localValue = computed<string | number>({
  get() {
    return props.modelValue ?? ''
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const inputType = computed<string>(() => {
  if (props.type === 'password' && passwordVisible.value) return 'text'
  return props.type
})

const inputClasses = computed(() => [
  `size-${props.size}`,
  `variant-${props.variant}`,
  {
    'has-error': Boolean(props.error),
    'is-focused': isFocused.value,
    'is-disabled': props.disabled,
    'is-readonly': props.readonly,
    'has-value': hasValue.value,
    'has-left-icon': Boolean(props.leftIcon) || Boolean(slots.leftIcon),
    'has-right-icon': Boolean(props.rightIcon) || Boolean(slots.rightIcon),
    'has-suffix': Boolean(props.suffix),
  },
])

const hasValue = computed<boolean>(() => {
  if (props.type === 'select') {
    return props.modelValue !== null && props.modelValue !== undefined && props.modelValue !== ''
  }
  return props.modelValue != null && props.modelValue !== ''
})

const showCustomInput = computed<boolean>(
  () => props.type === 'select' && props.allowCustom && props.modelValue === '__custom__',
)

const hasFeedback = computed<boolean>(
  () =>
    Boolean(props.error) ||
    Boolean(props.helperText) ||
    (Boolean(props.maxlength) && props.type !== 'select'),
)

const characterCount = computed<number>(() => {
  const v = props.modelValue
  if (typeof v === 'string') return v.length
  if (typeof v === 'number') return String(v).length
  return 0
})

const clearLabel = computed<string>(() => `Очистить поле ${props.label}`.trim())

const passwordToggleLabel = computed<string>(() =>
  passwordVisible.value ? 'Скрыть пароль' : 'Показать пароль',
)

function getOptionKey(option: SelectOptionInput, index: number): string {
  const v = getOptionValue(option)
  return `${String(v)}_${index}`
}

function getOptionValue(option: SelectOptionInput): string | number {
  return typeof option === 'object' && option !== null ? option.value : option
}

function getOptionLabel(option: SelectOptionInput): string {
  return typeof option === 'object' && option !== null ? option.label : String(option)
}

function focusInput(): void {
  if (props.disabled || props.readonly) return
  inputRef.value?.focus()
}

function handleInput(event: Event): void {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  let value: string | number = target.value

  // type="number": нормализуем строку в число, если поле не пустое
  if (props.type === 'number' && value !== '') {
    const num = Number(value)
    if (Number.isFinite(num)) value = num
  }
  localValue.value = value
}

function handleChange(event: Event): void {
  const target = event.target as HTMLSelectElement | HTMLInputElement
  emit('change', target.value)
}

function handleFocus(event: FocusEvent): void {
  isFocused.value = true
  emit('focus', event)
}

function handleBlur(event: FocusEvent): void {
  isFocused.value = false
  emit('blur', event)
}

function handleKeydown(_event: KeyboardEvent): void {
  // Задел для специальной логики (сейчас no-op)
}

function clearValue(): void {
  localValue.value = ''
  emit('clear')
  // Возвращаем фокус после очистки — удобно для повторного ввода
  requestAnimationFrame(() => {
    inputRef.value?.focus()
  })
}

function togglePasswordVisibility(): void {
  passwordVisible.value = !passwordVisible.value
}

function handleCustomInput(event: Event): void {
  const target = event.target as HTMLInputElement
  customValue.value = target.value
}

function handleCustomBlur(): void {
  if (customValue.value.trim()) {
    localValue.value = customValue.value
  }
}

function handleRightIconClick(): void {
  if (props.type === 'date' && (props.rightIcon || slots.rightIcon)) {
    emit('calendar-click')
  }
}

function isIconComponent(icon: string): boolean {
  return Boolean(icon) && !icon.includes('/') && !icon.includes('.')
}

// Сброс кастомного значения при смене select-опции
watch(
  () => props.modelValue,
  (newVal) => {
    if (props.type === 'select' && newVal !== '__custom__') {
      customValue.value = ''
    }
  },
)
</script>

<style lang="scss">
input[type='date']::-webkit-calendar-picker-indicator {
  display: none !important;
  -webkit-appearance: none !important;
}
input[type='date']::-webkit-inner-spin-button,
input[type='date']::-webkit-clear-button {
  display: none !important;
  -webkit-appearance: none !important;
  margin: 0 !important;
}
input[type='date'] {
  -moz-appearance: textfield;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
}
input[type='date']::-ms-clear {
  display: none;
}
input[type='date']::-ms-reveal {
  display: none;
}
</style>

<style lang="scss" scoped>
.universal-input {
  width: 100%;
  &.size-sm {
    .input-field {
      font-size: var(--descriptionFontSize);
    }
    .input-label {
      font-size: var(--defaultFontSize);
      margin-bottom: var(--spacing-xxxs);
    }
  }
  &.size-md {
    .input-field {
      font-size: var(--defaultFontSize);
    }
    .input-label {
      font-size: var(--titleFontSize);
      margin-bottom: var(--spacing-xxs);
    }
  }
  &.size-lg {
    .input-field {
      font-size: var(--titleFontSize);
    }
    .input-label {
      font-size: var(--subtitleFontSize);
      margin-bottom: var(--spacing-xs);
    }
  }
  &.variant-default {
    .input-container {
      background: var(--colorBackgroundPrimary);
      border: var(--borderInput);
      &:hover:not(.is-disabled):not(.is-readonly) {
        border-color: var(--colorTextTertiary);
      }
      &.is-focused {
        border-color: var(--colorBackgroundAccent);
        box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
      }
    }
  }
  &.variant-filled {
    .input-container {
      &:hover:not(.is-disabled):not(.is-readonly) {
        border-color: var(--colorTextTertiary);
      }
      &.is-focused {
        border-color: var(--colorBackgroundAccent);
        box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
      }
    }
  }
  &.variant-outlined {
    .input-container {
      background: transparent;
      border: 2px solid var(--colorBorderDefault);
      &:hover:not(.is-disabled):not(.is-readonly) {
        border-color: var(--colorTextTertiary);
      }
      &.is-focused {
        border-color: var(--colorBackgroundAccent);
      }
    }
  }
  &.has-error {
    .input-container {
      border-color: var(--colorTextRed);
      &.is-focused {
        box-shadow: 0 0 0 3px rgba(226, 46, 34, 0.1);
      }
    }
    .input-label {
      color: var(--colorTextRed);
    }
  }
  &.is-disabled {
    opacity: 0.6;
    .input-container {
      cursor: not-allowed;
      background: var(--colorBackgroundTertiary);
    }
  }
  &.is-readonly {
    .input-container {
      background: var(--colorBackgroundSecondary);
    }
  }
}
.input-label {
  display: block;
  font-family: var(--fontFamilyHeading);
  font-weight: var(--textFontWeight);
  font-size: var(--descriptionFontSize);
  letter-spacing: 0.02em;
  color: var(--colorTextPrimary);
  transition: var(--transitionColor);
  .required-asterisk {
    color: var(--colorTextRed);
    margin-left: 2px;
  }
}
.input-container {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-xxs);
  border-radius: var(--borderRadiusSmall);
  transition: var(--transitionAll);
  cursor: text;
  .input-icon {
    flex-shrink: 0;
    &.left {
      order: -1;
    }
    &.right {
      order: 1;
    }
  }
  .input-field {
    flex: 1;
    outline: none;
    background: var(--colorBackgroundPrimary);
    border: var(--borderInput);
    border-radius: var(--borderRadiusSmall);
    padding: var(--spacing-s) var(--spacing-m);
    color: var(--colorTextPrimary);
    font-family: var(--fontFamilyBody);
    font-weight: var(--defaultFontWeight);
    line-height: 1.5;
    transition: var(--transitionAll);
    &:focus {
      outline: none;
      border: var(--borderInputActive);
      box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
    }
    &::placeholder {
      color: var(--colorTextTertiary);
    }
    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
    &.select-field {
      cursor: pointer;
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%23718096' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right var(--spacing-s) center;
      padding-right: var(--spacing-xl);
    }
    &.textarea-field {
      resize: vertical;
      min-height: calc(var(--spacing-xl) * 3);
    }
  }
  .input-right-content {
    display: flex;
    align-items: center;
    gap: var(--spacing-xxxs);
    flex-shrink: 0;
    cursor: pointer;
    .input-suffix {
      font-family: var(--fontFamilyBody);
      font-size: 1em;
      color: var(--colorTextTertiary);
      white-space: nowrap;
    }
  }
}
.custom-input {
  margin-top: var(--spacing-xs);
  width: 100%;
  padding: var(--spacing-s) var(--spacing-m);
  border: var(--borderInput);
  border-radius: var(--borderRadiusSmall);
  background: var(--colorBackgroundPrimary);
  color: var(--colorTextPrimary);
  transition: var(--transitionBorder);
  &:focus {
    outline: none;
    border-color: var(--colorBackgroundAccent);
  }
}
.input-feedback {
  margin-top: var(--spacing-xs);
  margin-left: var(--spacing-s);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--spacing-s);
  .error-message,
  .helper-text,
  .character-count {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextTertiary);
  }
  .error-message {
    flex: 1;
    color: var(--colorTextRed);
  }
  .helper-text {
    flex: 1;
  }
  .character-count {
    text-align: right;
    flex-shrink: 0;
  }
}
@media (max-width: 768px) {
  .universal-input {
    &.size-lg {
      .input-container {
        min-height: 48px;
        padding: var(--spacing-s) var(--spacing-m);
      }
      .input-field {
        font-size: var(--defaultFontSize);
      }
    }
  }
  .input-feedback {
    flex-direction: column;
    gap: var(--spacing-xxs);
    .character-count {
      text-align: left;
    }
  }
}
[data-theme='dark'] {
  .universal-input {
    &.variant-filled {
      .input-container {
        &:hover:not(.is-disabled):not(.is-readonly) {
          background: var(--colorBackgroundSecondary);
        }
      }
    }
  }
}
</style>

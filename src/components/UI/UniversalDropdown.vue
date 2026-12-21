<template>
  <div ref="rootEl" class="universal-dropdown" :class="dropdownClasses">
    <label v-if="label" :for="computedFieldId" class="dropdown-label">
      {{ label }}
      <span v-if="required" class="required-asterisk">*</span>
    </label>

    <div
      class="dropdown-trigger"
      :class="triggerClasses"
      @click="toggleDropdown"
      @keydown="handleTriggerKeydown"
      :tabindex="disabled ? -1 : 0"
      role="button"
      :aria-expanded="isOpen"
      :aria-haspopup="true"
      :aria-labelledby="computedFieldId"
    >
      <div v-if="leftIcon || $slots.leftIcon" class="dropdown-icon left">
        <slot name="leftIcon">
          <component v-if="isIconComponent(leftIcon)" :is="leftIcon" />
          <UniversalIcon
            v-else-if="leftIcon"
            :icon="leftIcon"
            size="var(--iconSizeDefault)"
            color="currentColor"
            :hover-effect="false"
          />
        </slot>
      </div>

      <div class="selected-content">
        <span v-if="internalLabel" class="selected-value">
          {{ internalLabel }}
        </span>
        <span v-else class="placeholder">
          {{ placeholder || 'Select an option' }}
        </span>
      </div>

      <div class="dropdown-actions">
        <UniversalIcon
          v-if="clearable && hasValue && !disabled"
          icon="/icons/close.svg"
          size="var(--iconSizeDefault)"
          color="currentColor"
          clickable
          aria-label="Clear selection"
          @click="clearSelection"
          class="dropdown-clear"
        />
        <UniversalIcon
          icon="/icons/nav-arrow-up.svg"
          size="var(--iconSizeDefault)"
          color="currentColor"
          clickable
          class="dropdown-indicator"
          :class="{ rotated: isOpen }"
        />
      </div>
    </div>

    <transition name="dropdown-fade">
      <div v-if="isOpen" class="dropdown-menu" :class="menuClasses" @click.stop role="listbox">
        <div v-if="searchable" class="dropdown-search">
          <div class="search-container">
            <UniversalIcon
              icon="/icons/search.svg"
              size="var(--iconSizeDefault)"
              color="var(--colorBackgroundAccent)"
              :hover-effect="false"
            />
            <input
              ref="searchInput"
              v-model="searchQuery"
              type="text"
              class="search-input"
              :placeholder="searchPlaceholder"
              @input="handleSearch"
              @keydown="handleSearchKeydown"
            />
            <UniversalIcon
              v-if="searchQuery"
              icon="/icons/close.svg"
              size="var(--iconSizeDefault)"
              color="var(--colorTextTertiary)"
              clickable
              aria-label="Clear search"
              @click="clearSearch"
            />
          </div>
        </div>

        <div class="dropdown-options" role="list">
          <div
            v-for="(option, index) in filteredOptions"
            :key="getOptionKey(option, index)"
            class="dropdown-option"
            :class="getOptionClasses(option)"
            @click="selectOption(option)"
            role="option"
            :aria-selected="isSelected(option)"
          >
            <div class="option-content">
              <span class="option-label">{{ getOptionLabel(option) }}</span>
              <span v-if="getOptionDescription(option)" class="option-description">
                {{ getOptionDescription(option) }}
              </span>
            </div>

            <UniversalIcon
              v-if="isSelected(option)"
              icon="/icons/apply.svg"
              size="var(--iconSizeDefault)"
              color="var(--colorPrimary)"
              :hover-effect="false"
            />
          </div>

          <div
            v-if="
              allowCustom &&
              searchQuery &&
              !filteredOptions.some(
                (opt) => getOptionLabel(opt).toLowerCase() === searchQuery.toLowerCase(),
              )
            "
            class="dropdown-option custom-option"
            @click="addCustomOption"
            role="option"
          >
            <UniversalIcon
              icon="/icons/add.svg"
              size="var(--iconSizeDefault)"
              color="var(--colorBackgroundAccent)"
              clickable
            />
            <span class="option-label"> {{ customOptionText }}: "{{ searchQuery }}" </span>
          </div>

          <div v-if="filteredOptions.length === 0" class="dropdown-no-results">
            {{ noResultsText }}
          </div>
        </div>
      </div>
    </transition>

    <div v-if="hasFeedback" class="dropdown-feedback">
      <div v-if="error" class="error-message">{{ error }}</div>
      <div v-else-if="helperText" class="helper-text">{{ helperText }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useSlots,
  watch,
  type Component,
} from 'vue'
import UniversalIcon from '@/components/UI/UniversalIcon.vue'

/**
 * UniversalDropdown — выпадающий список с поиском и кастомными значениями.
 *
 * Поддерживает v-model (Vue 3) и обратную совместимость с :value + @input.
 *
 * @example
 * <UniversalDropdown
 *   v-model="selectedCategory"
 *   :options="categories"
 *   label="Категория"
 *   placeholder="Выберите категорию"
 * />
 */

export interface DropdownOption {
  value: string | number
  label: string
  description?: string
  icon?: string
  disabled?: boolean
  /** Уникальный id, если value дублируется */
  id?: string | number
  /** Флаг кастомной опции (устанавливается компонентом) */
  isCustom?: boolean
}

type DropdownValue = string | number | null | undefined
type DropdownSize = 'sm' | 'md' | 'lg'
type DropdownVariant = 'default' | 'filled' | 'outlined'

const props = withDefaults(
  defineProps<{
    /** v-model (Vue 3) */
    modelValue?: DropdownValue
    /** @deprecated используйте v-model; оставлено для обратной совместимости */
    value?: DropdownValue
    options?: DropdownOption[]
    label?: string
    placeholder?: string
    fieldId?: string
    disabled?: boolean
    required?: boolean
    clearable?: boolean
    searchable?: boolean
    size?: DropdownSize
    variant?: DropdownVariant
    leftIcon?: string
    optionLabel?: string
    optionValue?: string
    optionId?: string
    optionIcon?: string
    optionDescription?: string
    error?: string
    helperText?: string
    searchPlaceholder?: string
    noResultsText?: string
    menuWidth?: string
    maxHeight?: string
    allowCustom?: boolean
    customOptionText?: string
  }>(),
  {
    modelValue: undefined,
    value: undefined,
    options: () => [],
    label: '',
    placeholder: '',
    fieldId: '',
    disabled: false,
    required: false,
    clearable: false,
    searchable: false,
    size: 'md',
    variant: 'default',
    leftIcon: '',
    optionLabel: 'label',
    optionValue: 'value',
    optionId: '',
    optionIcon: 'icon',
    optionDescription: 'description',
    error: '',
    helperText: '',
    searchPlaceholder: 'Поиск...',
    noResultsText: 'Нет результатов',
    menuWidth: '100%',
    maxHeight: '200px',
    allowCustom: false,
    customOptionText: 'Добавить новое',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: DropdownValue): void
  /** @deprecated используйте update:modelValue */
  (e: 'input', value: DropdownValue): void
  (e: 'change', value: DropdownValue): void
  (e: 'focus'): void
  (e: 'blur'): void
  (e: 'clear'): void
  (e: 'search', query: string): void
  (e: 'custom-value', value: string): void
  (e: 'select', payload: { value: DropdownValue; label: string; option: DropdownOption }): void
}>()

const slots = useSlots()
const rootEl = ref<HTMLElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)
const isOpen = ref<boolean>(false)
const searchQuery = ref<string>('')

const generatedId = `dropdown_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
const computedFieldId = computed<string>(() => props.fieldId || generatedId)

// Внутреннее состояние
const internalValue = ref<DropdownValue>(null)
const internalLabel = ref<string>('')
const internalOption = ref<DropdownOption | null>(null)
const internalOptionId = ref<string | null>(null)

/** modelValue приоритетнее value */
const externalValue = computed<DropdownValue>(() => {
  if (props.modelValue !== undefined) return props.modelValue
  return props.value
})

const hasValue = computed<boolean>(
  () =>
    internalValue.value !== null && internalValue.value !== undefined && internalValue.value !== '',
)

const dropdownClasses = computed(() => [
  `size-${props.size}`,
  `variant-${props.variant}`,
  {
    'has-error': Boolean(props.error),
    'is-open': isOpen.value,
    'is-disabled': props.disabled,
    'has-value': hasValue.value,
    'has-left-icon': Boolean(props.leftIcon) || Boolean(slots.leftIcon),
  },
])

const triggerClasses = computed(() => ({
  'is-focused': isOpen.value,
  'has-error': Boolean(props.error),
}))

const menuClasses = computed(() => ({
  'with-search': props.searchable,
}))

const filteredOptions = computed<DropdownOption[]>(() => {
  if (!searchQuery.value) return props.options
  const q = searchQuery.value.toLowerCase()
  return props.options.filter((option) => {
    const label = getOptionLabel(option).toLowerCase()
    const description = getOptionDescription(option)?.toLowerCase() ?? ''
    return label.includes(q) || description.includes(q)
  })
})

const hasFeedback = computed<boolean>(() => Boolean(props.error) || Boolean(props.helperText))

/* ---------- Helpers ---------- */

function getOptionId(option: DropdownOption): string | null {
  if (!props.optionId) return null
  const raw = (option as unknown as Record<string, unknown>)[props.optionId]
  return raw === null || raw === undefined ? null : String(raw)
}

function getOptionValue(option: DropdownOption): string | number {
  if (option.isCustom) return option.value
  if (typeof option === 'object' && option !== null) {
    const raw = (option as unknown as Record<string, unknown>)[props.optionValue]
    if (raw !== undefined) return raw as string | number
    if (option.value !== undefined) return option.value
  }
  return option as unknown as string | number
}

function getOptionLabel(option: DropdownOption): string {
  if (!option) return ''
  if (option.isCustom) return option.label || String(option.value)
  const raw = (option as unknown as Record<string, unknown>)[props.optionLabel]
  if (raw !== undefined) return String(raw)
  if (option.label !== undefined) return option.label
  return String(option)
}

function getOptionDescription(option: DropdownOption): string | undefined {
  if (typeof option === 'object' && option !== null) {
    const raw = (option as unknown as Record<string, unknown>)[props.optionDescription]
    return raw === undefined ? undefined : String(raw)
  }
  return undefined
}

function getOptionKey(option: DropdownOption, index: number): string {
  const id = getOptionId(option) ?? getOptionValue(option)
  return id !== null && id !== undefined ? `${String(id)}_${index}` : `option_${index}`
}

function getOptionClasses(option: DropdownOption): Record<string, boolean> {
  return {
    selected: isSelected(option),
    disabled: Boolean(option.disabled),
  }
}

function isIconComponent(icon: string): boolean {
  return Boolean(icon) && !icon.includes('/') && !icon.includes('.')
}

/* ---------- Selection ---------- */

function findOptionByValue(value: DropdownValue): DropdownOption | null {
  if (value === null || value === undefined || value === '') return null
  const stringValue = String(value)
  const matches = props.options.filter((option) => String(getOptionValue(option)) === stringValue)
  const first = matches[0]
  if (!first) return null

  // Если value дублируется — сохраняем уже выбранный по optionId
  if (internalOptionId.value) {
    const selectedMatch = matches.find((option) => getOptionId(option) === internalOptionId.value)
    if (selectedMatch) return selectedMatch
  }
  return first
}

function initializeFromExternalValue(external: DropdownValue): void {
  if (external === null || external === undefined || external === '') {
    internalValue.value = null
    internalLabel.value = ''
    internalOption.value = null
    internalOptionId.value = null
    return
  }

  const found = findOptionByValue(external)
  if (found) {
    internalValue.value = getOptionValue(found)
    internalLabel.value = getOptionLabel(found)
    internalOption.value = found
    internalOptionId.value = getOptionId(found)
  } else {
    internalValue.value = external
    internalLabel.value = String(external)
    internalOption.value = {
      label: String(external),
      value: external as string | number,
      isCustom: true,
    }
    internalOptionId.value = null
  }
}

function isSelected(option: DropdownOption): boolean {
  if (!hasValue.value) return false
  if (props.optionId) {
    const id = getOptionId(option)
    if (id !== null) return id === internalOptionId.value
  }
  return String(getOptionValue(option)) === String(internalValue.value)
}

function selectOption(option: DropdownOption): void {
  if (props.disabled) return
  const value = getOptionValue(option)
  const label = getOptionLabel(option)

  internalValue.value = value
  internalLabel.value = label
  internalOption.value = option
  internalOptionId.value = getOptionId(option)

  emit('update:modelValue', value)
  emit('input', value) // обратная совместимость
  emit('change', value)
  emit('select', { value, label, option })

  if (props.allowCustom && option.isCustom) {
    emit('custom-value', String(value))
  }
  closeDropdown()
}

function addCustomOption(): void {
  if (!props.allowCustom || !searchQuery.value.trim()) return
  const customValue = searchQuery.value.trim()
  selectOption({
    label: customValue,
    value: customValue,
    isCustom: true,
  })
}

function clearSelection(): void {
  if (props.disabled) return
  internalValue.value = null
  internalLabel.value = ''
  internalOption.value = null
  internalOptionId.value = null
  emit('update:modelValue', null)
  emit('input', null)
  emit('change', null)
  emit('clear')
}

/* ---------- Open/close ---------- */

function toggleDropdown(): void {
  if (props.disabled) return
  if (isOpen.value) {
    closeDropdown()
  } else {
    openDropdown()
  }
}

function openDropdown(): void {
  isOpen.value = true
  emit('focus')
  document.addEventListener('keydown', handleDocumentKeydown)
  document.addEventListener('click', handleDocumentClick, true)
  nextTick(() => {
    if (props.searchable && searchInput.value) {
      searchInput.value.focus()
    }
    scrollSelectedIntoView()
  })
}

function closeDropdown(): void {
  if (!isOpen.value) return
  isOpen.value = false
  searchQuery.value = ''
  emit('blur')
  document.removeEventListener('keydown', handleDocumentKeydown)
  document.removeEventListener('click', handleDocumentClick, true)
  nextTick(() => {
    const trigger = rootEl.value?.querySelector<HTMLElement>('.dropdown-trigger')
    trigger?.focus()
  })
}

function scrollSelectedIntoView(): void {
  const menu = rootEl.value?.querySelector<HTMLElement>('.dropdown-options')
  const selected = menu?.querySelector<HTMLElement>('.dropdown-option.selected')
  if (!menu || !selected) return

  const menuRect = menu.getBoundingClientRect()
  const itemRect = selected.getBoundingClientRect()
  const padding = 4

  if (itemRect.top < menuRect.top) {
    menu.scrollTop -= menuRect.top - itemRect.top + padding
  } else if (itemRect.bottom > menuRect.bottom) {
    menu.scrollTop += itemRect.bottom - menuRect.bottom + padding
  }
}

/* ---------- Key/mouse handlers ---------- */

function handleTriggerKeydown(event: KeyboardEvent): void {
  if (props.disabled) return
  switch (event.key) {
    case ' ':
    case 'Enter':
      event.preventDefault()
      toggleDropdown()
      break
    case 'Escape':
      closeDropdown()
      break
    case 'ArrowDown':
      event.preventDefault()
      if (!isOpen.value) openDropdown()
      break
  }
}

function handleSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeDropdown()
  }
}

function handleDocumentKeydown(event: KeyboardEvent): void {
  if (isOpen.value && event.key === 'Escape') closeDropdown()
}

/**
 * Закрытие по клику вне компонента.
 * Заменяет v-click-outside: не зависим от директивы, которая может
 * отсутствовать в новом проекте.
 */
function handleDocumentClick(event: MouseEvent): void {
  if (!isOpen.value) return
  const target = event.target as Node | null
  if (!target) return
  if (rootEl.value && !rootEl.value.contains(target)) {
    closeDropdown()
  }
}

/* ---------- Search ---------- */

function handleSearch(): void {
  emit('search', searchQuery.value)
}

function clearSearch(): void {
  searchQuery.value = ''
  emit('search', '')
}

/* ---------- Lifecycle ---------- */

watch(
  externalValue,
  (newVal, oldVal) => {
    if (JSON.stringify(newVal) === JSON.stringify(oldVal)) return
    initializeFromExternalValue(newVal)
  },
  { immediate: true },
)

watch(
  () => props.options,
  () => {
    initializeFromExternalValue(externalValue.value)
  },
  { deep: true },
)

watch(isOpen, (open) => {
  if (open) searchQuery.value = ''
})

onMounted(() => {
  initializeFromExternalValue(externalValue.value)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleDocumentKeydown)
  document.removeEventListener('click', handleDocumentClick, true)
})

/* Экспонируем rootEl через template ref */
const setRootEl = (el: Element | Component | null): void => {
  rootEl.value = el as HTMLElement | null
}
</script>

<style lang="scss" scoped>
.universal-dropdown {
  width: 100%;
  position: relative;
  font-family: var(--fontFamilyBody);
  &.size-sm {
    .dropdown-trigger {
      min-height: 36px;
      padding: var(--spacing-xs) var(--spacing-s);
      font-size: var(--descriptionFontSize);
    }
    .dropdown-label {
      font-size: var(--descriptionFontSize);
      margin-bottom: var(--spacing-xxs);
    }
    .selected-value,
    .placeholder {
      font-size: var(--descriptionFontSize);
    }
  }
  &.size-md {
    .dropdown-trigger {
      min-height: 44px;
      padding: var(--spacing-s) var(--spacing-m);
      font-size: var(--defaultFontSize);
    }
    .dropdown-label {
      font-size: var(--defaultFontSize);
      margin-bottom: var(--spacing-xs);
    }
  }
  &.size-lg {
    .dropdown-trigger {
      min-height: 52px;
      padding: var(--spacing-m) var(--spacing-l);
      font-size: var(--titleFontSize);
    }
    .dropdown-label {
      font-size: var(--titleFontSize);
      margin-bottom: var(--spacing-s);
    }
  }
  &.variant-default {
    .dropdown-trigger {
      background: var(--colorBackgroundPrimary);
      border: var(--borderInput);
      &:hover:not(.is-disabled) {
        border-color: var(--colorTextTertiary);
      }
      &.is-focused {
        border-color: var(--colorBackgroundAccent);
        box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
      }
    }
  }
  &.variant-filled {
    .dropdown-trigger {
      border: var(--borderInput);
      &:hover:not(.is-disabled) {
        border: var(--borderInput);
        border-color: var(--colorBackgroundAccent);
      }
      &.is-focused {
        background: var(--colorBackgroundPrimary);
        border-color: var(--colorBackgroundAccent);
        box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
      }
    }
  }
  &.variant-outlined {
    .dropdown-trigger {
      background: transparent;
      border: 2px solid var(--borderDefault);
      &:hover:not(.is-disabled) {
        border-color: var(--colorTextTertiary);
      }
      &.is-focused {
        border-color: var(--colorBackgroundAccent);
        box-shadow: 0 0 0 3px rgba(var(--colorPrimary-rgb), 0.1);
      }
    }
  }
  &.has-error {
    .dropdown-trigger {
      border-color: var(--colorTextRed);
      &.is-focused {
        box-shadow: 0 0 0 3px rgba(226, 46, 34, 0.1);
      }
    }
    .dropdown-label {
      color: var(--colorTextRed);
    }
  }
  &.is-disabled {
    opacity: 0.6;
    .dropdown-trigger {
      cursor: not-allowed;
      background: var(--colorBackgroundTertiary);
    }
  }
  &.has-left-icon .dropdown-trigger {
    padding-left: var(--spacing-s);
  }
}
.dropdown-label {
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
.dropdown-trigger {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  border-radius: var(--borderRadiusSmall);
  transition: var(--transitionAll);
  cursor: pointer;
  outline: none;
  font-family: var(--fontFamilyBody);
  font-weight: var(--defaultFontWeight);
  line-height: 1.5;
  &:hover {
    border: var(--borderInput);
  }
  &:focus-visible {
    outline: 2px solid var(--colorBackgroundAccent);
    outline-offset: 2px;
  }
}
.dropdown-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &.left {
    order: -1;
  }
}
.selected-content {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-height: 20px;
  overflow: hidden;
  .selected-value {
    color: var(--colorTextPrimary);
    font-weight: var(--defaultFontWeight);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .placeholder {
    color: var(--colorTextTertiary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.dropdown-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  flex-shrink: 0;
  height: var(--iconSizeDefault);
  overflow: visible;
  .dropdown-clear,
  .dropdown-indicator {
    transition: var(--transitionAll);
    border-radius: 50%;
    &:hover {
      border-radius: 50%;
      box-shadow: var(--boxShadowLite);
      background: var(--colorBackgroundPrimary);
      color: var(--colorPrimary);
    }
  }
  .dropdown-indicator {
    transition: var(--transitionTransformSlowly);
    &.rotated {
      transform: rotate(calc(-180deg * var(--animEnabled)));
    }
  }
}
.dropdown-menu {
  position: absolute;
  left: 0;
  width: v-bind(menuWidth);
  background: var(--colorBackgroundPrimary);
  border: var(--borderInput);
  border-radius: var(--borderRadiusSmall);
  box-shadow: var(--boxShadowStrong);
  z-index: var(--z-modal);
  margin-top: var(--spacing-xxs);
  overflow: hidden;
  animation: modalSlideIn var(--animDuration) ease-in-out;
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--colorBackgroundTertiary);
    border-radius: var(--borderRadiusLittle);
  }
}
.dropdown-search {
  padding: var(--spacing-s);
  border-bottom: var(--borderInput);
  .search-container {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
    .search-input {
      flex: 1;
      border: none;
      background: none;
      outline: none;
      color: var(--colorTextPrimary);
      font-family: var(--fontFamilyBody);
      font-size: var(--defaultFontSize);
      font-weight: var(--defaultFontWeight);
      &::placeholder {
        color: var(--colorTextTertiary);
      }
    }
  }
}
.dropdown-options {
  max-height: v-bind(maxHeight);
  overflow-y: auto;
}
.dropdown-option {
  display: flex;
  align-items: center;
  gap: var(--spacing-s);
  padding: var(--spacing-s) var(--spacing-m);
  cursor: pointer;
  transition: var(--transitionBackground);
  font-family: var(--fontFamilyBody);
  font-size: var(--defaultFontSize);
  font-weight: var(--defaultFontWeight);
  &:hover:not(.disabled) {
    background: var(--colorBackgroundSecondary);
  }
  &.selected {
    background: var(--colorBackgroundSecondary);
    font-weight: var(--textFontWeight);
  }
  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
.option-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  .option-label {
    color: var(--colorTextPrimary);
    font-family: var(--fontFamilyBody);
    font-weight: var(--defaultFontWeight);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .option-description {
    color: var(--colorTextTertiary);
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    font-weight: var(--defaultFontWeight);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.dropdown-no-results {
  padding: var(--spacing-m);
  text-align: center;
  color: var(--colorTextTertiary);
  font-family: var(--fontFamilyBody);
  font-style: italic;
  font-size: var(--descriptionFontSize);
}
.dropdown-feedback {
  margin-top: var(--spacing-xs);
  margin-left: var(--spacing-s);
  .error-message {
    color: var(--colorTextRed);
    font-size: var(--descriptionFontSize);
  }
  .helper-text {
    color: var(--colorTextTertiary);
    font-size: var(--descriptionFontSize);
  }
}
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: var(--transitionAll);
}
.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(calc(-8px * var(--animEnabled)));
}
[data-theme='dark'] {
  .universal-dropdown.variant-filled {
    .dropdown-trigger {
      background: var(--colorBackgroundPrimary);
      .is-disabled {
        background: var(--colorBackgroundTertiary);
      }
    }
  }
}
@media (max-width: 768px) {
  .universal-dropdown.size-lg {
    .dropdown-trigger {
      min-height: 48px;
      padding: var(--spacing-s) var(--spacing-m);
    }
  }
  .dropdown-menu {
    width: 100%;
    max-width: 100vw;
    left: 0;
    right: 0;
  }
}
</style>

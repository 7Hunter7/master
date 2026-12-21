<template>
  <div
    class="segmented-control"
    :class="{ 'is-disabled': disabled }"
    role="group"
    :aria-label="ariaLabel"
  >
    <span
      v-if="hasIndicator"
      class="segmented-control__indicator"
      :style="indicatorStyle"
      aria-hidden="true"
    ></span>
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="segmented-control__item"
      :class="{ 'is-active': option.value === modelValue }"
      :aria-pressed="option.value === modelValue"
      :disabled="disabled || option.disabled"
      @click="select(option.value)"
    >
      <UniversalIcon
        v-if="option.icon"
        :icon="option.icon"
        size="var(--iconSizeDefault)"
        color="currentColor"
        :hover-effect="false"
      />
      <span class="segmented-control__label">{{ option.label }}</span>
    </button>
  </div>
</template>

<script>
import UniversalIcon from "@/components/UI/UniversalIcon.vue";

/**
 * UniversalSegmentedControl — сегментированный переключатель.
 *
 * @example
 * <UniversalSegmentedControl
 *   v-model="format"
 *   :options="[
 *     { value: 'label', label: 'Этикетка', icon: '/icons/printing-page.svg' },
 *     { value: 'qr', label: 'QR-код', icon: '/icons/scan-qr-code.svg' },
 *   ]"
 * />
 *
 * @prop {String|Number|Boolean} modelValue - выбранное значение
 * @prop {Array} options - элементы [{ value, label, icon?, disabled? }]
 * @prop {String} ariaLabel - ARIA-метка группы
 * @prop {Boolean} disabled - блокирует весь переключатель
 */
export default {
  name: "UniversalSegmentedControl",
  components: { UniversalIcon },
  props: {
    modelValue: {
      type: [String, Number, Boolean],
      default: null,
    },
    options: {
      type: Array,
      required: true,
    },
    ariaLabel: {
      type: String,
      default: "Переключатель",
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["update:modelValue", "change"],
  computed: {
    activeIndex() {
      return this.options.findIndex(
        (option) => option.value === this.modelValue,
      );
    },
    hasIndicator() {
      return this.activeIndex >= 0 && this.options.length > 1;
    },
    indicatorStyle() {
      const count = this.options.length || 1;
      return {
        width: `calc((100% - 8px) / ${count})`,
        transform: `translateX(${this.activeIndex * 100}%)`,
      };
    },
  },
  methods: {
    select(value) {
      if (this.disabled || value === this.modelValue) return;
      this.$emit("update:modelValue", value);
      this.$emit("change", value);
    },
  },
};
</script>

<style lang="scss" scoped>
.segmented-control {
  position: relative;
  display: flex;
  align-items: stretch;
  width: 100%;
  padding: 4px;
  background: var(--colorBackgroundTertiary);
  border: var(--borderDefault);
  border-radius: var(--borderRadiusDefault);

  &.is-disabled {
    opacity: 0.6;
    pointer-events: none;
  }

  &__indicator {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    background: var(--colorBackgroundPrimary);
    border-radius: calc(var(--borderRadiusDefault) - 4px);
    box-shadow: var(--boxShadowLite);
    transition: transform var(--animDuration) cubic-bezier(0.4, 0, 0.2, 1);
    pointer-events: none;
  }

  &__item {
    position: relative;
    z-index: 1;
    flex: 1 1 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-xs);
    min-width: 0;
    min-height: 36px;
    padding: var(--spacing-xs) var(--spacing-s);
    background: transparent;
    border: none;
    border-radius: calc(var(--borderRadiusDefault) - 4px);
    color: var(--colorTextSecondary);
    font-family: var(--fontFamilyHeading);
    font-size: var(--descriptionFontSize);
    font-weight: var(--textFontWeight);
    line-height: 1.2;
    cursor: pointer;
    transition: color var(--animDuration) ease;

    &:hover:not(.is-active):not(:disabled) {
      color: var(--colorTextPrimary);
    }

    &:focus-visible {
      outline: 2px solid var(--colorPrimary);
      outline-offset: 2px;
    }

    &.is-active {
      color: var(--colorPrimary);
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 480px) {
    &__item {
      gap: var(--spacing-xxs);
      padding: var(--spacing-xs);
    }
  }
}
</style>

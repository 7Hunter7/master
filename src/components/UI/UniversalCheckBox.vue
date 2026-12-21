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
      <IconComponent
        :icon="state ? '/icons/check.svg' : '/icons/checkbox_unchecked.svg'"
        :color="'var(--colorPrimary)'"
        :size="iconSize"
      />
      <div class="checkbox__content">
        <slot>
          <p class="checkbox__label">{{ label }}</p>
        </slot>
      </div>
    </div>
  </div>
</template>

<script>
import IconComponent from "@/components/UI/UniversalIcon.vue";

/**
 * UniversalCheckBox — универсальный компонент чекбокса.
 *
 * Используется для:
 * - согласия с условиями (обработка ПДн, пользовательское соглашение);
 * - выбора опций в формах;
 * - фильтров и настроек.
 *
 * Поддерживает:
 * - v-model через `state` + `update:state`;
 * - кастомный контент через слот (например, ссылку на политику);
 * - размеры: large, medium, small;
 * - состояния: active, disabled;
 * - растяжение по родителю (`stretched`).
 *
 * @example
 * <!-- Простой чекбокс -->
 * <UniversalCheckBox
 *   v-model:state="agreed"
 *   label="Я согласен с условиями"
 * />
 *
 * @example
 * <!-- Чекбокс со ссылкой на политику -->
 * <UniversalCheckBox
 *   v-model:state="agreementAccepted"
 *   size="medium"
 *   stretched
 * >
 *   <p class="checkbox-label">
 *     Я согласен на обработку персональных данных
 *     в соответствии с
 *     <a href="/privacy" target="_blank" rel="noopener">
 *       Политикой обработки персональных данных
 *     </a>
 *   </p>
 * </UniversalCheckBox>
 */
export default {
  name: "UniversalCheckBox",
  components: { IconComponent },

  /**
   * @property {Boolean} state — Текущее состояние чекбокса (true — отмечен).
   * @property {String} label — Текст чекбокса (если не используется слот).
   * @property {String} size — Размер: 'large' | 'medium' | 'small'. По умолчанию 'medium'.
   * @property {Boolean} disabled — Отключает чекбокс (некликабельный, opacity 0.5).
   * @property {Boolean} stretched — Растягивает чекбокс по ширине родителя.
   * @property {Boolean} required — Помечает чекбокс как обязательный (визуально).
   */
  props: {
    state: { type: Boolean, default: false },
    label: { type: String, default: "" },
    size: { type: String, default: "medium" },
    disabled: { type: Boolean, default: false },
    stretched: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
  },

  /**
   * @event update:state — Обновление состояния чекбокса (для v-model).
   * @event change — Событие изменения состояния (альтернатива update:state).
   */
  emits: ["update:state", "change"],

  computed: {
    /**
     * @returns {String} CSS-класс размера (checkbox--large | checkbox--medium | checkbox--small).
     */
    sizeClass() {
      return `checkbox--${this.size}`;
    },

    /**
     * @returns {Number} Размер иконки в пикселях (16 | 20 | 24).
     */
    iconSize() {
      return { large: 24, medium: 20, small: 16 }[this.size] || 20;
    },
  },

  methods: {
    /**
     * Переключает состояние чекбокса.
     * Игнорируется, если `disabled = true`.
     * Эмитит `update:state` и `change`.
     */
    toggle() {
      if (this.disabled) return;
      const newState = !this.state;
      this.$emit("update:state", newState);
      this.$emit("change", newState);
    },
  },
};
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

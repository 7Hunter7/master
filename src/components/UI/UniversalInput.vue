<template>
  <div class="universal-input" :class="inputClasses">
    <label v-if="label" :for="fieldId" class="input-label">
      {{ label }}
      <span v-if="required" class="required-asterisk">*</span>
    </label>

    <div class="input-container" @click="focusInput">
      <div
        v-if="leftIcon || $slots.leftIcon"
        class="input-icon flex-center left"
      >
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
        :id="fieldId"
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
          v-for="option in options"
          :key="option.value || option"
          :value="option.value || option"
        >
          {{ option.label || option }}
        </option>
        <option v-if="allowCustom" value="__custom__">
          {{ customOptionText }}
        </option>
      </select>

      <textarea
        v-else-if="type === 'textarea'"
        :id="fieldId"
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
        :id="fieldId"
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
          :icon="
            passwordVisible ? '/icons/view_show.svg' : '/icons/view_hide.svg'
          "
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
      <div v-if="error" class="error-message">
        {{ error }}
      </div>
      <div v-else-if="helperText" class="helper-text">
        {{ helperText }}
      </div>
      <div v-if="maxlength && type !== 'select'" class="character-count">
        {{ localValue?.length || 0 }}/{{ maxlength }}
      </div>
    </div>
  </div>
</template>

<script>
/**
 * UniversalInput - Универсальный компонент ввода
 *
 * @component
 * @description Поддерживает различные типы полей ввода с единым интерфейсом.
 * Включает валидацию, иконки, состояния загрузки и фильтрацию контента.
 *
 * @example Базовое текстовое поле
 * <UniversalInput
 *   v-model="name"
 *   label="Имя"
 *   placeholder="Введите ваше имя"
 *   required
 * />
 *
 * @example Поле с иконкой и валидацией
 * <UniversalInput
 *   v-model="email"
 *   type="email"
 *   label="Email"
 *   left-icon="/icons/email.svg"
 *   :error="emailError"
 *   helper-text="Введите корректный email"
 * />
 *
 * @example Поле пароля с требованиями
 * <UniversalInput
 *   v-model="password"
 *   type="password"
 *   label="Пароль"
 *   :error="passwordError"
 *   left-icon="/icons/lock.svg"
 *   :filter-profanity="false"
 * />
 *
 * @example Select с опциями
 * <UniversalInput
 *   v-model="selectedOption"
 *   type="select"
 *   label="Выберите опцию"
 *   :options="options"
 *   placeholder="Выберите из списка"
 * />
 *
 * @example Textarea с ограничением
 * <UniversalInput
 *   v-model="description"
 *   type="textarea"
 *   label="Описание"
 *   :maxlength="500"
 *   :rows="5"
 * />
 *
 * @example Поле с фильтрацией мата
 * <UniversalInput
 *   v-model="comment"
 *   label="Комментарий"
 *   :filter-profanity="true"
 *   profanity-category="all"
 * />
 *
 * @example Поле даты с кастомным календарем
 * <UniversalInput
 *   v-model="date"
 *   type="date"
 *   label="Дата"
 *   left-icon="/icons/calendar.svg"
 *   @calendar-click="openCalendar"
 * />
 *
 * @prop {*} modelValue - Значение input/select/textarea
 * @prop {String} type - Тип поля: 'text', 'email', 'password', 'number', 'tel', 'url', 'select', 'textarea'
 * @prop {String} label - Метка поля
 * @prop {String} placeholder - Placeholder текст
 * @prop {String} fieldId - ID поля (генерируется автоматически если не указан)
 * @prop {Boolean} disabled - Отключенное состояние
 * @prop {Boolean} readonly - Только для чтения
 * @prop {Boolean} required - Обязательное поле
 * @prop {Boolean} clearable - Показывать кнопку очистки
 * @prop {String} leftIcon - Левая иконка (URL или имя компонента)
 * @prop {String} rightIcon - Правая иконка (URL или имя компонента)
 * @prop {String} suffix - Суффикс (например, 'kg', '%')
 * @prop {String} error - Текст ошибки валидации
 * @prop {String} helperText - Вспомогательный текст
 * @prop {Array} options - Опции для select
 * @prop {Boolean} allowCustom - Разрешить пользовательский ввод в select
 * @prop {String} customOptionText - Текст для кастомной опции
 * @prop {String} customPlaceholder - Placeholder для кастомного ввода
 * @prop {Number} rows - Количество строк для textarea
 * @prop {Number} maxlength - Максимальная длина
 * @prop {Number} min - Минимальное значение для number
 * @prop {Number} max - Максимальное значение для number
 * @prop {Number} step - Шаг для number
 * @prop {String} size - Размер: 'sm', 'md', 'lg'
 * @prop {String} variant - Вариант: 'default', 'filled', 'outlined'
 * @prop {Boolean} filterProfanity - Фильтрация мата (по умолчанию true)
 * @prop {String} profanityCategory - Категория фильтрации мата ('all' | 'russian' | 'english' | 'soft' )
 */

import UniversalIcon from "@/components/UI/UniversalIcon.vue";
import { filterProfanity } from "@/utils/profanityFilter";
import { PROFANITY_CATEGORIES } from "@/constants/profanity";

export default {
  name: "UniversalInput",
  inheritAttrs: false,
  components: {
    UniversalIcon,
  },
  props: {
    modelValue: {
      type: [String, Number, Array, Object],
      default: "",
    },
    type: {
      type: String,
      default: "text",
      validator: (value) =>
        [
          "text",
          "email",
          "password",
          "number",
          "tel",
          "url",
          "select",
          "textarea",
          "search",
          "date",
        ].includes(value),
    },
    label: {
      type: String,
      default: "",
    },
    placeholder: {
      type: String,
      default: "",
    },
    fieldId: {
      type: String,
      default: "",
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    readonly: {
      type: Boolean,
      default: false,
    },
    required: {
      type: Boolean,
      default: false,
    },
    clearable: {
      type: Boolean,
      default: false,
    },
    leftIcon: {
      type: String,
      default: "",
    },
    rightIcon: {
      type: String,
      default: "",
    },
    suffix: {
      type: String,
      default: "",
    },
    error: {
      type: String,
      default: "",
    },
    helperText: {
      type: String,
      default: "",
    },
    options: {
      type: Array,
      default: () => [],
    },
    allowCustom: {
      type: Boolean,
      default: false,
    },
    customOptionText: {
      type: String,
      default: "Другое...",
    },
    customPlaceholder: {
      type: String,
      default: "Введите значение",
    },
    filterProfanity: {
      type: Boolean,
      default: true,
    },
    profanityCategory: {
      type: String,
      default: PROFANITY_CATEGORIES.ALL,
      validator: (value) => Object.values(PROFANITY_CATEGORIES).includes(value),
    },
    rows: {
      type: Number,
      default: 3,
    },
    maxlength: {
      type: Number,
      default: null,
    },
    min: {
      type: Number,
      default: null,
    },
    max: {
      type: Number,
      default: null,
    },
    step: {
      type: Number,
      default: 1,
    },
    size: {
      type: String,
      default: "md",
      validator: (value) => ["sm", "md", "lg"].includes(value),
    },
    variant: {
      type: String,
      default: "default",
      validator: (value) => ["default", "filled", "outlined"].includes(value),
    },
  },
  emits: [
    "update:modelValue",
    "focus",
    "blur",
    "change",
    "clear",
    "calendar-click",
    "profanity-detected",
  ],

  data() {
    return {
      isFocused: false,
      passwordVisible: false,
      customValue: "",
      generatedId: `input_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`,
    };
  },
  computed: {
    // ID поля
    computedFieldId() {
      return this.fieldId || this.generatedId;
    },
    // Локальное значение для v-model
    localValue: {
      get() {
        return this.modelValue;
      },
      set(value) {
        this.$emit("update:modelValue", value);
      },
    },
    // Тип input с учетом переключения пароля
    inputType() {
      if (this.type === "password" && this.passwordVisible) {
        return "text";
      }
      return this.type;
    },
    // Классы компонента
    inputClasses() {
      return [
        `size-${this.size}`,
        `variant-${this.variant}`,
        {
          "has-error": this.error,
          "is-focused": this.isFocused,
          "is-disabled": this.disabled,
          "is-readonly": this.readonly,
          "has-value": this.hasValue,
          "has-left-icon": this.leftIcon || this.$slots.leftIcon,
          "has-right-icon": this.rightIcon || this.$slots.rightIcon,
          "has-suffix": this.suffix,
        },
      ];
    },
    // Есть ли значение
    hasValue() {
      if (this.type === "select") {
        return this.localValue && this.localValue !== "";
      }
      return this.localValue != null && this.localValue !== "";
    },
    // Показывать кастомный input для select
    showCustomInput() {
      return (
        this.type === "select" &&
        this.allowCustom &&
        this.localValue === "__custom__"
      );
    },
    // Есть ли feedback (ошибка или helper)
    hasFeedback() {
      return (
        this.error ||
        this.helperText ||
        (this.maxlength && this.type !== "select")
      );
    },
    // Лейблы для accessibility
    clearLabel() {
      return `Очистить поле ${this.label || ""}`.trim();
    },
    passwordToggleLabel() {
      return this.passwordVisible ? "Скрыть пароль" : "Показать пароль";
    },
  },
  methods: {
    // Фокус на input
    focusInput() {
      if (this.disabled || this.readonly) return;
      this.$refs.inputRef?.focus();
    },
    // Обработчик input
    handleInput(event) {
      let value = event.target.value;
      if (this.filterProfanity) {
        const hasProfanity = filterProfanity(
          value,
          false,
          this.profanityCategory,
        );
        this.$emit("profanity-detected", hasProfanity);
      }
      this.localValue = value;
    },
    // Обработчик change
    handleChange(event) {
      this.$emit("change", event.target.value);
    },
    // Обработчик focus
    handleFocus(event) {
      this.isFocused = true;
      this.$emit("focus", event);
    },
    // Обработчик blur
    handleBlur(event) {
      this.isFocused = false;
      this.$emit("blur", event);
    },
    // Обработчик keydown
    handleKeydown(event) {
      // Можно добавить специальную логику для разных клавиш
    },
    // Очистка значения
    clearValue() {
      this.localValue = "";
      this.$emit("clear");
      this.$nextTick(() => {
        this.focusInput();
      });
    },
    // Переключение видимости пароля
    togglePasswordVisibility() {
      this.passwordVisible = !this.passwordVisible;
    },
    // Обработчик кастомного ввода
    handleCustomInput(event) {
      let value = event.target.value;
      if (this.filterProfanity) {
        const hasProfanity = filterProfanity(
          value,
          false,
          this.profanityCategory,
        );
        this.$emit("profanity-detected", hasProfanity);
      }
      this.customValue = value;
    },
    // Обработчик blur кастомного input
    handleCustomBlur() {
      if (this.customValue.trim()) {
        this.localValue = this.customValue;
      }
    },
    // Обработчик клика правой иконки (календарь)
    handleRightIconClick() {
      if (this.type === "date" && (this.rightIcon || this.$slots.rightIcon)) {
        this.$emit("calendar-click");
      }
    },
    // Проверка является ли иконка компонентом
    isIconComponent(icon) {
      return icon && !icon.includes("/") && !icon.includes(".");
    },
  },
  watch: {
    // Сброс кастомного значения при изменении select
    localValue(newValue) {
      if (this.type === "select" && newValue !== "__custom__") {
        this.customValue = "";
      }
    },
  },
};
</script>

<style lang="scss">
/* Глобальное скрытие браузерного календаря */
input[type="date"]::-webkit-calendar-picker-indicator {
  display: none !important;
  -webkit-appearance: none !important;
}

input[type="date"]::-webkit-inner-spin-button,
input[type="date"]::-webkit-clear-button {
  display: none !important;
  -webkit-appearance: none !important;
  margin: 0 !important;
}

input[type="date"] {
  -moz-appearance: textfield;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
}

/* Для IE */
input[type="date"]::-ms-clear {
  display: none;
}

input[type="date"]::-ms-reveal {
  display: none;
}
</style>

<style lang="scss" scoped>
.universal-input {
  width: 100%;
  // Размеры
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

  // Варианты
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

  // Состояния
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

  // Иконки
  .input-icon {
    flex-shrink: 0;
    &.left {
      order: -1;
    }
    &.right {
      order: 1;
    }
  }

  // Поля ввода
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

    // Специфичные стили для разных типов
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

  // Правая часть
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

// Кастомный input для select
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

// Feedback секция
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

// Адаптивность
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

// Темная тема адаптации
[data-theme="dark"] {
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

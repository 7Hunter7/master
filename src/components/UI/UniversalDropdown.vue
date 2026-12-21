<template>
  <div class="universal-dropdown" :class="dropdownClasses">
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
          {{ placeholder || "Select an option" }}
        </span>
      </div>

      <div class="dropdown-actions">
        <UniversalIcon
          v-if="clearable && hasValue && !disabled"
          icon="/icons/close.svg"
          size="var(--iconSizeDefault)"
          color="currentColor"
          clickable
          :aria-label="`Clear selection`"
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
      <div
        v-if="isOpen"
        class="dropdown-menu"
        :class="menuClasses"
        v-click-outside="{
          handler: closeDropdown,
          middleware: (target) => !target.closest('.dropdown-trigger'),
        }"
        role="listbox"
      >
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
              :aria-label="`Clear search`"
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
              <span
                v-if="getOptionDescription(option)"
                class="option-description"
              >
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
                (opt) =>
                  getOptionLabel(opt).toLowerCase() ===
                  searchQuery.toLowerCase(),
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
            <span class="option-label"
              >{{ customOptionText }}: "{{ filteredSearchQuery }}"</span
            >
          </div>

          <div v-if="filteredOptions.length === 0" class="dropdown-no-results">
            {{ noResultsText }}
          </div>
        </div>
      </div>
    </transition>

    <div v-if="hasFeedback" class="dropdown-feedback">
      <div v-if="error" class="error-message">
        {{ error }}
      </div>
      <div v-else-if="helperText" class="helper-text">
        {{ helperText }}
      </div>
    </div>
  </div>
</template>

<script>
/**
 * Универсальный компонент выпадающего списка с поддержкой одиночного и множественного выбора
 *
 * @component
 * @description Поддерживает одиночный выбор, поиск, кастомные значения
 * и фильтрацию нецензурной лексики.
 *
 * @example Базовый выпадающий список
 * <UniversalDropdown
 *   v-model="selectedCategory"
 *   :options="categories"
 *   label="Категория"
 *   placeholder="Выберите категорию"
 * />
 *
 * @example С объектами и кастомными полями
 * <UniversalDropdown
 *   v-model="selectedUser"
 *   :options="users"
 *   label="Пользователь"
 *   option-label="fullName"
 *   option-value="id"
 *   option-description="email"
 *   left-icon="/icons/user.svg"
 * />
 *
 * @example С различными состояниями
 * <UniversalDropdown
 *   v-model="selectedOption"
 *   :options="options"
 *   label="Статус"
 *   :error="fieldError"
 *   helper-text="Выберите один из доступных статусов"
 *   :disabled="isLoading"
 *   required
 * />
 * @example С кастомными значениями и фильтрацией мата
 * <UniversalDropdown
 *   v-model="selectedValue"
 *   :options="options"
 *   label="Значение"
 *   :allow-custom="true"
 *   :filter-profanity="true"
 *   searchable
 * />
 *
 * @prop {*} value - Выбранное значение/значения
 * @prop {Array} options - Массив опций
 * @prop {Boolean} multiple - Режим множественного выбора
 * @prop {String} label - Метка поля
 * @prop {String} placeholder - Текст placeholder
 * @prop {String} fieldId - ID поля (автогенерация если не указан)
 * @prop {Boolean} allowCustom - Разрешить пользовательский вариант
 * @prop {Boolean} disabled - Отключенное состояние
 * @prop {Boolean} required - Обязательное поле
 * @prop {Boolean} clearable - Показывать кнопку очистки
 * @prop {Boolean} searchable - Включить поиск по опциям
 * @prop {Boolean} selectAll - Показывать опцию "Выбрать все" (только для multiple)
 * @prop {Boolean} filterProfanity - Фильтрация мата (по умолчанию false)
 * @prop {String} profanityCategory - Категория фильтрации ('all' | 'russian' | 'english' | 'soft')
 * @prop {String} size - Размер: 'sm' | 'md' | 'lg'
 * @prop {String} variant - Вариант стиля: 'default' | 'filled' | 'outlined'
 * @prop {String} leftIcon - Левая иконка (URL или имя компонента)
 * @prop {String} optionLabel - Поле для отображения label в объектах опций
 * @prop {String} optionValue - Поле для значения в объектах опций
 * @prop {String} optionIcon - Поле для иконки в объектах опций
 * @prop {String} optionDescription - Поле для описания в объектах опций
 * @prop {String} error - Текст ошибки валидации
 * @prop {String} helperText - Вспомогательный текст
 * @prop {String} searchPlaceholder - Placeholder для поля поиска
 * @prop {String} noResultsText - Текст при отсутствии результатов
 * @prop {String} menuWidth - Ширина выпадающего меню
 * @prop {String} maxHeight - Максимальная высота выпадающего меню
 *
 * @emit input - Обновление значения
 * @emit change - Изменение значения
 * @emit focus - Фокус на компоненте
 * @emit blur - Потеря фокуса
 * @emit clear - Очистка значения
 * @emit search - Поисковый запрос
 * @emit custom-value - Добавление кастомного значения
 * @emit select - Выбор опции
 */

import UniversalIcon from "@/components/UI/UniversalIcon.vue";
import { filterProfanity } from "@/utils/profanityFilter";
import { PROFANITY_CATEGORIES } from "@/constants/profanity";

export default {
  name: "UniversalDropdown",
  inheritAttrs: false,
  components: {
    UniversalIcon,
  },
  props: {
    // Basic Props
    value: {
      type: [String, Number, Object, Array],
      default: null,
    },
    options: {
      type: Array,
      default: () => [],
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

    // State Props
    disabled: {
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
    searchable: {
      type: Boolean,
      default: false,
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

    // Styling Props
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
    leftIcon: {
      type: String,
      default: "",
    },

    // Content Props
    optionLabel: {
      type: String,
      default: "label",
    },
    optionValue: {
      type: String,
      default: "value",
    },
    optionIcon: {
      type: String,
      default: "icon",
    },
    optionDescription: {
      type: String,
      default: "description",
    },
    // Необязательный уникальный идентификатор опции. Нужен, когда у разных
    // пунктов совпадает value (например, «12 месяцев» и «1 год»).
    optionId: {
      type: String,
      default: "",
    },

    // Feedback Props
    error: {
      type: String,
      default: "",
    },
    helperText: {
      type: String,
      default: "",
    },

    // Search Props
    searchPlaceholder: {
      type: String,
      default: "Поиск...",
    },
    noResultsText: {
      type: String,
      default: "Нет результатов",
    },

    // Menu Props
    menuWidth: {
      type: String,
      default: "100%",
    },
    maxHeight: {
      type: String,
      default: "200px",
    },
    allowCustom: {
      type: Boolean,
      default: false,
    },
    customOptionText: {
      type: String,
      default: "Добавить новое",
    },
  },
  emits: [
    "input",
    "change",
    "focus",
    "blur",
    "clear",
    "search",
    "custom-value",
    "select",
    "profanity-detected",
  ],

  data() {
    return {
      isOpen: false,
      searchQuery: "",
      generatedId: `dropdown_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`,
      // АРХИТЕКТУРА:
      internalValue: null, // Внутреннее значение (ID или массив ID)
      internalLabel: "", // Отображаемый текст
      internalOption: null, // Полный объект опции для внутреннего использования
      internalOptionId: null, // Уникальный id выбранной опции (если задан optionId)
    };
  },

  computed: {
    computedFieldId() {
      return this.fieldId || this.generatedId;
    },
    dropdownClasses() {
      return [
        `size-${this.size}`,
        `variant-${this.variant}`,
        {
          "has-error": this.error,
          "is-open": this.isOpen,
          "is-disabled": this.disabled,
          "has-value": this.hasValue,
          "has-left-icon": this.leftIcon || this.$slots.leftIcon,
        },
      ];
    },
    triggerClasses() {
      return {
        "is-focused": this.isOpen,
        "has-error": this.error,
      };
    },
    menuClasses() {
      return {
        "with-search": this.searchable,
      };
    },
    // Выбранная опция для отображения
    selectedItem() {
      return this.internalOption;
    },
    // Значение считается выбранным и при 0 — это валидное значение.
    hasValue() {
      return (
        this.internalValue !== null &&
        this.internalValue !== undefined &&
        this.internalValue !== ""
      );
    },
    // Текст для отображения в триггере
    displayText() {
      if (this.internalLabel) return this.internalLabel;
      return this.placeholder || "Select an option";
    },
    // Отфильтрованный поисковый запрос
    filteredSearchQuery() {
      if (this.filterProfanity && this.searchQuery) {
        return filterProfanity(this.searchQuery, true, this.profanityCategory);
      }
      return this.searchQuery;
    },
    filteredOptions() {
      if (!this.searchQuery) return this.options;

      const query = this.searchQuery.toLowerCase();
      return this.options.filter((option) => {
        const label = this.getOptionLabel(option).toLowerCase();
        const description =
          this.getOptionDescription(option)?.toLowerCase() || "";
        return label.includes(query) || description.includes(query);
      });
    },
    hasFeedback() {
      return this.error || this.helperText;
    },
  },
  watch: {
    // Синхронизация с внешним значением
    value: {
      handler(newValue, oldValue) {
        // Предотвращаем бесконечные обновления при одинаковых значениях
        if (JSON.stringify(newValue) === JSON.stringify(oldValue)) {
          return;
        }

        // console.log("UniversalDropdown: external value changed:", newValue);
        this.initializeFromExternalValue(newValue);
      },
      immediate: true,
      deep: true,
    },
    options: {
      handler(newOptions, oldOptions) {
        // Обновляем только если options действительно изменились
        if (JSON.stringify(newOptions) !== JSON.stringify(oldOptions)) {
          this.initializeFromExternalValue(this.value);
        }
      },
      deep: true,
    },
    isOpen(newVal) {
      if (newVal) {
        this.searchQuery = "";
      }
    },
  },

  methods: {
    /**
     * Инициализация из внешнего значения
     * Поддерживает: string, number, object, null
     */
    initializeFromExternalValue(externalValue) {
      // console.log("initializeFromExternalValue:", externalValue);

      // Очистка
      if (
        externalValue === null ||
        externalValue === undefined ||
        externalValue === ""
      ) {
        this.internalValue = null;
        this.internalLabel = "";
        this.internalOption = null;
        this.internalOptionId = null;
        return;
      }

      // Поиск опции в массиве options
      const foundOption = this.findOptionByValue(externalValue);

      if (foundOption) {
        // Нашли в options
        this.internalValue = this.getOptionValue(foundOption);
        this.internalLabel = this.getOptionLabel(foundOption);
        this.internalOption = foundOption;
        this.internalOptionId = this.getOptionId(foundOption);
        // console.log("Found option:", foundOption);
      } else {
        // Если кастомное значение
        this.internalValue = externalValue;
        this.internalLabel = String(externalValue);
        this.internalOption = {
          label: String(externalValue),
          value: externalValue,
          isCustom: true,
        };
        this.internalOptionId = null;
        // console.log("Custom value:", this.internalOption);
      }
    },

    getOptionId(option) {
      if (!this.optionId || typeof option !== "object" || option === null) {
        return null;
      }
      const id = option[this.optionId];
      return id === null || id === undefined ? null : String(id);
    },

    /**
     * Поиск опции по значению
     * Поддерживает поиск по string, number, object
     */
    findOptionByValue(value) {
      if (value === null || value === undefined || value === "") return null;
      if (!this.options || !this.options.length) return null;
      // Приводим к строке для сравнения
      const stringValue = String(
        typeof value === "object" ? this.getOptionValue(value) : value,
      );
      const matches = this.options.filter((option) => {
        const optionValue = this.getOptionValue(option);
        return String(optionValue) === stringValue;
      });
      if (!matches.length) return null;

      // При совпадении value у нескольких пунктов сохраняем уже выбранный
      // пункт (по optionId), чтобы подпись не «схлопывалась» к первому.
      if (this.internalOptionId) {
        const selectedMatch = matches.find(
          (option) => this.getOptionId(option) === this.internalOptionId,
        );
        if (selectedMatch) return selectedMatch;
      }

      return matches[0];
    },

    /**
     * Выбор опции
     */
    selectOption(option) {
      if (this.disabled) return;
      // console.log("UniversalDropdown: selectOption called with:", option);

      // Извлечение значения для эмита
      const optionValue = this.getOptionValue(option);
      const optionLabel = this.getOptionLabel(option);

      // Установка внутренниго значения
      this.internalValue = optionValue;
      this.internalLabel = optionLabel;
      this.internalOption = option;
      this.internalOptionId = this.getOptionId(option);

      // Эмит только значение (для v-model)
      this.$emit("input", optionValue);
      this.$emit("change", optionValue);

      // Эмит full объекта опции
      this.$emit("select", {
        value: optionValue,
        label: optionLabel,
        option: option,
      });

      // Эмит custom-value если это новое значение
      if (this.allowCustom && option.isCustom) {
        /*console.log(
          "UniversalDropdown: also emitting custom-value:",
          optionValue,
        );*/
        this.$emit("custom-value", optionValue);
      }

      this.closeDropdown();
    },

    /**
     * Добавление кастомной опции с фильтрацией мата
     */
    addCustomOption() {
      if (this.allowCustom && this.searchQuery.trim()) {
        let customValue = this.searchQuery.trim();
        // Применяем фильтрацию нецензурной лексики
        if (this.filterProfanity) {
          const hasProfanity = filterProfanity(
            customValue,
            false,
            this.profanityCategory,
          );
          this.$emit("profanity-detected", hasProfanity);
        }
        const customOption = {
          label: customValue,
          value: customValue,
          isCustom: true,
        };
        // Выбираем кастомную опцию
        this.selectOption(customOption);
      }
    },

    /**
     * Очистка выбора
     */
    clearSelection() {
      if (this.disabled) return;
      this.internalValue = null;
      this.internalLabel = "";
      this.internalOption = null;
      this.internalOptionId = null;

      this.$emit("input", null);
      this.$emit("change", null);
      this.$emit("clear");
    },

    /**
     * Проверка выбранности опции
     */
    isSelected(option) {
      if (!this.hasValue) return false;
      if (this.optionId) {
        const optionId = this.getOptionId(option);
        if (optionId !== null) {
          return optionId === this.internalOptionId;
        }
      }
      const optionValue = this.getOptionValue(option);
      return String(optionValue) === String(this.internalValue);
    },
    findOptionInList(value) {
      if (!value && value !== 0) return null;
      if (!this.options || this.options.length === 0) return null;
      // Определяем значение для поиска
      let valueToFind;
      if (typeof value === "object" && value !== null) {
        valueToFind = this.getOptionValue(value);
      } else {
        valueToFind = String(value);
      }
      // Ищем точное совпадение по значению
      return this.options.find((option) => {
        const optionValue = this.getOptionValue(option);
        return String(optionValue) === String(valueToFind);
      });
    },
    // Dropdown State
    toggleDropdown() {
      if (this.disabled) return;
      const wasOpen = this.isOpen;
      this.isOpen = !wasOpen;

      if (this.isOpen) {
        this.$emit("focus");
        // Добавляем глобальный обработчик Escape
        document.addEventListener("keydown", this.handleDocumentKeydown);

        this.$nextTick(() => {
          if (this.searchable && this.$refs.searchInput) {
            this.$refs.searchInput.focus();
          }
          // Выбранный пункт может быть ниже видимой области списка.
          this.scrollSelectedIntoView();
        });
      } else {
        this.$emit("blur");
        // Убираем глобальный обработчик
        document.removeEventListener("keydown", this.handleDocumentKeydown);
      }
    },
    closeDropdown() {
      if (this.isOpen) {
        this.isOpen = false;
        this.searchQuery = "";
        this.$emit("blur");
        // Возвращаем фокус на триггер
        this.$nextTick(() => {
          const trigger = this.$el.querySelector(".dropdown-trigger");
          if (trigger) trigger.focus();
        });
        // Убираем глобальный обработчик
        document.removeEventListener("keydown", this.handleDocumentKeydown);
      }
    },
    /**
     * Прокручивает список к выбранному пункту, чтобы отметка была видна
     * сразу при открытии, а не только после ручной прокрутки.
     */
    scrollSelectedIntoView() {
      const menu = this.$el.querySelector(".dropdown-options");
      const selected = menu?.querySelector(".dropdown-option.selected");
      if (!menu || !selected) return;

      const menuRect = menu.getBoundingClientRect();
      const itemRect = selected.getBoundingClientRect();
      const padding = 4;

      if (itemRect.top < menuRect.top) {
        menu.scrollTop -= menuRect.top - itemRect.top + padding;
      } else if (itemRect.bottom > menuRect.bottom) {
        menu.scrollTop += itemRect.bottom - menuRect.bottom + padding;
      }
    },
    // Option Helpers
    getOptionValue(option) {
      if (!option) return null;
      // Для кастомных объектов
      if (option.isCustom) {
        return option.value;
      }
      // Для обычных объектов
      if (typeof option === "object") {
        // Сначала optionValue, потом value, потом сам объект
        if (option[this.optionValue] !== undefined) {
          return option[this.optionValue];
        } else if (option.value !== undefined) {
          return option.value;
        }
        // console.log("getOptionValue, option:", option);
        return option;
      }
      // Для примитивов
      return option;
    },
    getOptionLabel(option) {
      if (!option) return "";
      if (typeof option === "object") {
        // Для кастомных
        if (option.isCustom) {
          return option.label || option.value;
        }
        // Для обычных
        if (option[this.optionLabel] !== undefined) {
          return option[this.optionLabel];
        } else if (option.label !== undefined) {
          return option.label;
        }
        return String(option);
      }
      return String(option);
    },
    getOptionIcon(option) {
      if (typeof option === "object" && option !== null) {
        return option[this.optionIcon];
      }
      return null;
    },
    getOptionDescription(option) {
      if (typeof option === "object" && option !== null) {
        return option[this.optionDescription];
      }
      return null;
    },
    getOptionClasses(option) {
      return {
        selected: this.isSelected(option),
        disabled: option.disabled,
      };
    },
    // Key Methods
    getOptionKey(option, index) {
      const value = this.getOptionId(option) ?? this.getOptionValue(option);
      return value !== null && value !== undefined
        ? `${String(value)}_${index}`
        : `option_${index}`;
    },
    // Search Methods
    handleSearch() {
      // Фильтруем поисковый запрос
      if (this.filterProfanity) {
        const hasProfanity = filterProfanity(
          this.searchQuery,
          false,
          this.profanityCategory,
        );
        this.$emit("profanity-detected", hasProfanity);
      }
      this.$emit("search", this.searchQuery);
    },
    clearSearch() {
      this.searchQuery = "";
      this.$emit("search", "");
    },
    // Event Handlers
    handleTriggerKeydown(event) {
      if (this.disabled) return;
      switch (event.key) {
        case " ":
        case "Enter":
          event.preventDefault();
          this.toggleDropdown();
          break;
        case "Escape":
          this.closeDropdown();
          break;
        case "ArrowDown":
          event.preventDefault();
          if (!this.isOpen) {
            this.toggleDropdown();
          }
          break;
      }
    },
    handleSearchKeydown(event) {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          this.closeDropdown();
          break;
        case "ArrowDown":
          event.preventDefault();
          // Focus first option
          break;
      }
    },
    handleDocumentKeydown(event) {
      if (this.isOpen && event.key === "Escape") {
        this.closeDropdown();
      }
    },
    // Icon Helpers
    isIconComponent(icon) {
      return icon && !icon.includes("/") && !icon.includes(".");
    },
    debugState() {
      console.group("UniversalDropdown Debug State");
      console.log(
        "External value (prop):",
        this.value,
        "type:",
        typeof this.value,
      );
      console.log("Internal selected:", this.internalValue);
      console.log("Options:", this.options);
      console.log("Filtered options:", this.filteredOptions);
      console.log("Search query:", this.searchQuery);
      console.groupEnd();
    },
  },
  mounted() {
    // this.debugState(); // Для отладки
  },
  beforeUnmount() {
    // Гарантированно убираем обработчики при уничтожении компонента
    document.removeEventListener("keydown", this.handleDocumentKeydown);
  },
};
</script>

<style lang="scss" scoped>
.universal-dropdown {
  width: 100%;
  position: relative;
  font-family: var(--fontFamilyBody);
  // Sizes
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

  // Variants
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

  // States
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
  // top: 100%;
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

// Transitions
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: var(--transitionAll);
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(calc(-8px * var(--animEnabled)));
}

// Dark theme
[data-theme="dark"] {
  .universal-dropdown {
    &.variant-filled {
      .dropdown-trigger {
        background: var(--colorBackgroundPrimary);
        .is-disabled {
          background: var(--colorBackgroundTertiary);
        }
      }
    }
  }
}

// Responsive
@media (max-width: 768px) {
  .universal-dropdown {
    &.size-lg {
      .dropdown-trigger {
        min-height: 48px;
        padding: var(--spacing-s) var(--spacing-m);
      }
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

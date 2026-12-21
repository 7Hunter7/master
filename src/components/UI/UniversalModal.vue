<template>
  <div
    v-if="visible"
    class="modal-overlay flex-center"
    @click.self="handleOverlayClick"
  >
    <div
      class="modal-content"
      :class="modalClasses"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
    >
      <div v-if="showHeader" class="modal-header flex-center">
        <h2 class="modal-title text-gradient">{{ title }}</h2>
        <UniversalButton
          v-if="closable"
          variant="ghost"
          minimal
          rounded
          left-icon="/icons/close.svg"
          @click="closeModal"
          :aria-label="closeLabel"
        />
      </div>

      <div class="modal-body" :class="bodyClasses">
        <slot :close="closeModal" :confirm="confirmModal">
          <p v-if="description" class="modal-description">{{ description }}</p>
        </slot>
      </div>

      <div v-if="showActions || $slots.actions" class="modal-actions">
        <slot name="actions">
          <UniversalButton
            v-if="showCancel"
            class="action-button"
            variant="secondary"
            :size="actionsSize"
            @click="closeModal"
            :disabled="isLoading"
            left-icon="/icons/undo.svg"
          >
            {{ cancelText }}
          </UniversalButton>
          <UniversalButton
            class="action-button"
            variant="primary"
            :size="actionsSize"
            @click="confirmModal"
            :is-loading="isLoading"
            :disabled="isConfirmDisabled"
            left-icon="/icons/apply.svg"
          >
            {{ confirmText }}
          </UniversalButton>
        </slot>
      </div>
    </div>
  </div>
</template>

<script>
import UniversalButton from "@/components/UI/UniversalButton.vue";
import UniversalIcon from "@/components/UI/UniversalIcon.vue";

/**
 * Универсальное модальное окно
 * @example
 * <!-- Базовое использование -->
 * <UniversalModal
 *   :visible="showModal"
 *   title="Заголовок"
 *   @confirm="handleConfirm"
 *   @close="showModal = false"
 * >
 *   <p>Произвольный контент</p>
 * </UniversalModal>
 *
 * <!-- Использование с календарем -->
 * <UniversalModal
 *   :visible="showCalendar"
 *   title="Выберите дату"
 *   :show-actions="false"
 *   :closable="true"
 *   size="sm"
 *   @close="showCalendar = false"
 * >
 *   <UniversalCalendar
 *     :selected-date="selectedDate"
 *     @date-select="handleDateSelect"
 *   />
 * </UniversalModal>
 */
export default {
  name: "UniversalModal",
  components: { UniversalButton, UniversalIcon },

  props: {
    // Основные пропсы
    visible: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },

    // Внешний вид
    size: {
      type: String,
      default: "md",
      validator: (value) => ["sm", "md", "lg", "xl", "full"].includes(value),
    },
    maxWidth: {
      type: String,
      default: "",
    },
    height: {
      type: String,
      default: "auto",
    },

    // Поведение
    closable: {
      type: Boolean,
      default: true,
    },
    closeOnOverlay: {
      type: Boolean,
      default: true,
    },
    closeOnEscape: {
      type: Boolean,
      default: true,
    },
    showHeader: {
      type: Boolean,
      default: true,
    },
    showActions: {
      type: Boolean,
      default: true,
    },
    showCancel: {
      type: Boolean,
      default: true,
    },

    // Кнопки действий
    confirmText: {
      type: String,
      default: "Подтвердить",
    },
    cancelText: {
      type: String,
      default: "Отмена",
    },
    closeLabel: {
      type: String,
      default: "Закрыть модальное окно",
    },
    actionsSize: {
      type: String,
      default: "md",
      validator: (value) => ["sm", "md", "lg"].includes(value),
    },

    // Состояния
    isLoading: {
      type: Boolean,
      default: false,
    },
    isConfirmDisabled: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },

    // Стилизация
    noPadding: {
      type: Boolean,
      default: false,
    },
    scrollable: {
      type: Boolean,
      default: false,
    },
    centered: {
      type: Boolean,
      default: true,
    },
  },

  emits: ["confirm", "close", "update:visible"],
  data() {
    return {
      touchStartY: 0,
    };
  },
  computed: {
    // Классы модального окна
    modalClasses() {
      return [
        `size-${this.size}`,
        {
          "no-header": !this.showHeader,
          "no-actions": !this.showActions,
          "no-padding": this.noPadding,
          "is-centered": this.centered,
        },
      ];
    },

    // Классы тела модального окна
    bodyClasses() {
      return {
        "is-scrollable": this.scrollable,
        "no-padding": this.noPadding,
      };
    },
  },

  methods: {
    // Подтверждение модального окна
    confirmModal() {
      if (!this.isConfirmDisabled && !this.isLoading) {
        this.$emit("confirm");
      }
    },
    // Закрытие модального окна
    closeModal() {
      if (this.closable && !this.isLoading) {
        this.$emit("close");
        this.$emit("update:visible", false);
      }
    },
    // Обработчик клика по оверлею
    handleOverlayClick() {
      if (this.closeOnOverlay && this.closable && !this.isLoading) {
        this.closeModal();
      }
    },
    // Обработчик клавиш
    handleKeydown(event) {
      if (event.key === "Enter" && this.showActions) {
        this.confirmModal();
      } else if (
        event.key === "Escape" &&
        this.closeOnEscape &&
        this.closable
      ) {
        this.closeModal();
      }
    },
    // Блокировка скролла body
    lockBodyScroll() {
      document.body.classList.add("modal-open");
    },
    // Разблокировка скролла body
    unlockBodyScroll() {
      document.body.classList.remove("modal-open");
    },
    handleTouchStart(event) {
      this.touchStartY = event.touches[0].clientY;
    },
    handleTouchMove(event) {
      if (event.touches[0].clientY - this.touchStartY > 100) {
        this.closeModal();
      }
    },
  },

  watch: {
    // Отслеживание видимости для управления обработчиками
    visible(newVal) {
      if (newVal) {
        if (this.closeOnEscape) {
          document.addEventListener("keydown", this.handleKeydown);
        }
        this.lockBodyScroll();

        // Автофокус на первом интерактивном элементе
        this.$nextTick(() => {
          const focusable = this.$el?.querySelector(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
          );
          focusable?.focus();
        });
      } else {
        document.removeEventListener("keydown", this.handleKeydown);
        this.unlockBodyScroll();
      }
    },
  },

  mounted() {
    if (this.visible) {
      if (this.closeOnEscape) {
        document.addEventListener("keydown", this.handleKeydown);
      }
      this.lockBodyScroll();
    }
  },

  beforeUnmount() {
    document.removeEventListener("keydown", this.handleKeydown);
    this.unlockBodyScroll();
  },
};
</script>

<style scoped lang="scss">
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: var(--colorBackgroundModal);
  z-index: var(--z-banner);
  padding: var(--spacing-m);
  backdrop-filter: blur(4px);
  animation: fade var(--transitionMedium) ease-out;
  overflow-y: auto;
  .modal-content {
    background: var(--colorBackgroundPrimary);
    border-radius: var(--borderRadiusDefault);
    box-shadow: var(--boxShadowStrong);
    width: 100%;
    max-width: 480px;
    max-height: 90vh;
    min-height: 300px;
    height: v-bind(height);
    display: flex;
    flex-direction: column;
    animation: modalSlideIn var(--transitionMedium) ease-out;
    border: var(--borderDefault);
    overflow: hidden;
    // Размеры модального окна
    &.size-sm {
      max-width: 400px;
    }
    &.size-md {
      max-width: 480px;
    }
    &.size-lg {
      max-width: 560px;
    }
    &.size-xl {
      max-width: 720px;
    }
    &.size-full {
      max-width: 95vw;
      width: 95vw;
    }
    // Модификаторы
    &.no-header {
      .modal-body {
        padding-top: var(--spacing-xl);
      }
    }
    &.no-actions {
      .modal-body {
        padding-bottom: var(--spacing-xl);
      }
    }
    &.no-padding {
      .modal-body {
        padding: 0;
      }
    }
    &.is-centered {
      align-self: center;
    }
  }
  .modal-header {
    flex-shrink: 0;
    justify-content: space-between;
    padding: var(--spacing-l);
    border-bottom: var(--borderDefault);
    .modal-title {
      margin: 0;
      font-family: var(--fontFamilyHeading);
      font-size: var(--subtitleFontSize);
      font-weight: var(--titleFontWeight);
      letter-spacing: 0.01em;
      line-height: 1.3;
      text-align: center;
      flex: 1;
    }
  }
  .modal-body {
    padding: var(--spacing-l);
    flex: 1;
    display: flex;
    flex-direction: column;
    &.is-scrollable {
      overflow-y: auto;
    }
    &.no-padding {
      padding: 0;
    }
    .modal-description {
      font-family: var(--fontFamilyBody);
      color: var(--colorTextSecondary);
      font-size: var(--defaultFontSize);
      line-height: 1.5;
      margin-bottom: var(--spacing-m);
      text-align: center;
    }
  }
  .modal-actions {
    display: flex;
    gap: var(--spacing-m);
    justify-content: flex-end;
    padding: var(--spacing-l);
    border-top: var(--borderDefault);
    flex-shrink: 0;
    .action-button {
      min-width: 120px;
      &:only-child {
        width: 100%;
      }
    }
  }
}

// Адаптивность
@media (max-width: 768px) {
  .modal-overlay {
    padding: var(--spacing-s);
    align-items: flex-end;
    .modal-content {
      &.size-full {
        max-width: 100vw;
        width: 100vw;
        border-radius: 0;
        height: 100vh;
        max-height: 100vh;
      }
      .modal-header {
        padding: var(--spacing-m);
      }
      .modal-body {
        padding: var(--spacing-m);
      }
    }
  }
}
@media (max-width: 480px) {
  .modal-overlay {
    .modal-content {
      position: absolute;
      bottom: 0;
      max-height: 85vh;
      border-radius: var(--borderRadiusDefault) var(--borderRadiusDefault) 0 0;
      .modal-header {
        width: 100%;
        padding: var(--spacing-s);
        .modal-title {
          max-width: 90%;
        }
      }
      .modal-body {
        padding: var(--spacing-s);
      }
      .modal-actions {
        flex-direction: column;
        padding: var(--spacing-s);
        gap: var(--spacing-s);
        .action-button {
          min-width: auto;
          width: 100%;
        }
      }
    }
  }
}

// Темная тема адаптации
[data-theme="dark"] {
  .modal-overlay {
    .modal-content {
      background: var(--colorBackgroundSecondary);
    }
  }
}

// Блокировка скролла body при открытом модальном окне
body.modal-open {
  overflow: hidden;
}
</style>

<template>
  <div class="universal-tooltip" :class="tooltipClasses">
    <div
      class="tooltip-trigger"
      @mouseenter="showTooltip"
      @mouseleave="hideTooltip"
      @focus="showTooltip"
      @blur="hideTooltip"
    >
      <slot></slot>
    </div>
    <transition
      :name="transitionName"
      @enter="handleEnter"
      @leave="handleLeave"
    >
      <div v-if="visible" class="tooltip-content" :class="positionClass">
        {{ text }}
        <div class="tooltip-arrow"></div>
      </div>
    </transition>
  </div>
</template>

<script>
/**
 * Универсальный компонент подсказки
 * @example
 * <UniversalTooltip text="Редактировать запись" position="top">
 *   <UniversalButton variant="tertiary" left-icon="/icons/edit.svg" />
 * </UniversalTooltip>
 *
 * @prop {String} text - Текст подсказки
 * @prop {String} position - Позиция: 'top', 'bottom', 'left', 'right'
 * @prop {String} variant - Вариант стиля: 'default', 'light', 'dark'
 * @prop {Number} delay - Задержка показа (мс)
 * @prop {Boolean} disabled - Отключить подсказку
 */
export default {
  name: "UniversalTooltip",
  props: {
    text: {
      type: String,
      default: "",
      required: true,
    },
    position: {
      type: String,
      default: "top",
      validator: (value) => ["top", "bottom", "left", "right"].includes(value),
    },
    variant: {
      type: String,
      default: "default",
      validator: (value) => ["default", "light", "dark"].includes(value),
    },
    delay: {
      type: Number,
      default: 50,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      visible: false,
      timeout: null,
    };
  },
  computed: {
    tooltipClasses() {
      return [
        `variant-${this.variant}`,
        {
          "is-visible": this.visible,
          "is-disabled": this.disabled,
        },
      ];
    },
    positionClass() {
      return `position-${this.position}`;
    },
    transitionName() {
      return `tooltip-${this.position}`;
    },
  },
  methods: {
    showTooltip() {
      if (this.disabled) return;

      if (this.delay > 0) {
        this.timeout = setTimeout(() => {
          this.visible = true;
        }, this.delay);
      } else {
        this.visible = true;
      }
    },
    hideTooltip() {
      if (this.timeout) {
        clearTimeout(this.timeout);
        this.timeout = null;
      }
      this.visible = false;
    },
    handleEnter(el) {
      // Force reflow для плавной анимации
      el.offsetHeight;
    },
    handleLeave(el) {
      el.offsetHeight;
    },
  },
  created() {
    // Ссылка на один и тот же обработчик нужна для снятия слушателя.
    this.globalHideHandler = () => this.hideTooltip();
  },
  mounted() {
    document.addEventListener("row-drag-start", this.globalHideHandler);
    document.addEventListener("row-drag-end", this.globalHideHandler);
  },
  beforeUnmount() {
    if (this.timeout) {
      clearTimeout(this.timeout);
    }
    document.removeEventListener("row-drag-start", this.globalHideHandler);
    document.removeEventListener("row-drag-end", this.globalHideHandler);
  },
};
</script>

<style lang="scss" scoped>
@use "@/assets/scss/mixins/tooltip" as tooltip;

.universal-tooltip {
  position: relative;
  display: inline-block;
}

.tooltip-trigger {
  display: inline-block;
}

.tooltip-content {
  @include tooltip.tooltip-content;

  // Позиционирование top с анимацией снизу-вверх
  @include tooltip.tooltip-position(
    top,
    translateX(-50%) translateY(0),
    translateX(-50%) translateY(10px)
  ) {
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    margin-bottom: var(--spacing-xs);
    @include tooltip.tooltip-arrow(top, 6px, var(--colorBackgroundTertiary));
  }

  // Позиционирование bottom с анимацией сверху-вниз
  @include tooltip.tooltip-position(
    bottom,
    translateX(-50%) translateY(0),
    translateX(-50%) translateY(-10px)
  ) {
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    margin-top: var(--spacing-xs);
    @include tooltip.tooltip-arrow(bottom, 6px, var(--colorBackgroundTertiary));
  }

  // Позиционирование left с анимацией справа-налево
  @include tooltip.tooltip-position(
    left,
    translateY(-50%) translateX(0),
    translateY(-50%) translateX(10px)
  ) {
    right: 100%;
    top: 50%;
    transform: translateY(-50%);
    margin-right: var(--spacing-xs);
    @include tooltip.tooltip-arrow(left, 6px, var(--colorBackgroundTertiary));
  }

  // Позиционирование right с анимацией слева-направо
  @include tooltip.tooltip-position(
    right,
    translateY(-50%) translateX(0),
    translateY(-50%) translateX(-10px)
  ) {
    left: 100%;
    top: 50%;
    transform: translateY(-50%);
    margin-left: var(--spacing-xs);
    @include tooltip.tooltip-arrow(right, 6px, var(--colorBackgroundTertiary));
  }
}

// Варианты стилей
.variant-default {
  .tooltip-content {
    background: var(--colorBackgroundTertiary);
    color: var(--colorTextPrimary);
  }
}

.variant-light {
  .tooltip-content {
    background: var(--colorBackgroundPrimary);
    color: var(--colorTextPrimary);
    border: var(--borderDefault);
  }
}

.variant-dark {
  .tooltip-content {
    background: var(--colorTextPrimary);
    color: var(--colorTextContrast);
  }
}

// Адаптивность
@media (max-width: 768px) {
  .tooltip-content {
    font-size: var(--descriptionFontSize);
    padding: var(--spacing-xxs) var(--spacing-xs);
    max-width: 200px;
    white-space: normal;
    text-align: center;

    // На мобильных уменьшаем отступы для боковых позиций
    &.position-left,
    &.position-right {
      margin-left: var(--spacing-xxs);
      margin-right: var(--spacing-xxs);
    }
  }
}

// Темная тема адаптации
[data-theme="dark"] {
  .variant-default {
    .tooltip-content {
      background: var(--colorBackgroundSecondary);
      color: var(--colorTextPrimary);
    }
  }

  .variant-light {
    .tooltip-content {
      background: var(--colorBackgroundTertiary);
      color: var(--colorTextPrimary);
    }
  }
}
</style>

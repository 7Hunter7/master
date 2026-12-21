<template>
  <button
    class="scroll-to-top flex-center"
    :class="{
      visible: showButton,
      [`size-${size}`]: true,
      [`variant-${variant}`]: true,
    }"
    @click="scrollToTop"
    :aria-label="ariaLabel"
    :disabled="!showButton"
  >
    <UniversalIcon
      :icon="iconPath"
      size="var(--iconSizeMedium)"
      color="var(--colorWhite)"
      :hover-effect="false"
      class="scroll-icon"
    />
  </button>
</template>

<script>
import UniversalIcon from "@/components/UI/UniversalIcon.vue";

export default {
  name: "UniversalScrollTopButton",
  components: {
    UniversalIcon,
  },
  props: {
    size: {
      type: String,
      default: "md", // sm, md, lg
      validator: (value) => ["sm", "md", "lg"].includes(value),
    },
    variant: {
      type: String,
      default: "primary", // primary, secondary, accent
      validator: (value) => ["primary", "secondary", "accent"].includes(value),
    },
    showThreshold: {
      type: Number,
      default: 300, // Показать кнопку после прокрутки на 300px
    },
    ariaLabel: {
      type: String,
      default: "Прокрутить к началу страницы",
    },
    icon: {
      type: String,
      default: "fast-arrow-up",
    },
    scrollContainer: {
      type: [String, HTMLElement],
      default: null, // автоопределение
    },
  },
  data() {
    return {
      showButton: false,
      scrollElement: null, // Элемент, который скроллится
    };
  },
  computed: {
    iconPath() {
      return `/icons/${this.icon}.svg`;
    },
  },
  mounted() {
    this.initScrollListener();
  },
  beforeUnmount() {
    this.removeScrollListener();
  },
  methods: {
    // Определяем, какой элемент прокручивается
    getScrollElement() {
      if (this.scrollContainer) {
        // Если передан селектор или элемент
        return typeof this.scrollContainer === "string"
          ? document.querySelector(this.scrollContainer)
          : this.scrollContainer;
      }
      // Проверяем, где есть скролл
      if (document.documentElement.scrollHeight > window.innerHeight) {
        // Если скролл на HTML
        if (window.scrollY > 0 || document.documentElement.scrollTop > 0) {
          return document.documentElement;
        }
      }
      // Ищем первый родительский элемент с overflow-y: auto/scroll
      let element = this.$el?.parentElement;
      while (element) {
        const style = window.getComputedStyle(element);
        const overflow = style.getPropertyValue("overflow-y");
        if (overflow === "auto" || overflow === "scroll") {
          if (element.scrollHeight > element.clientHeight) {
            return element;
          }
        }
        element = element.parentElement;
      }
      // Fallback: body или html
      return document.documentElement;
    },
    initScrollListener() {
      this.$nextTick(() => {
        this.scrollElement = this.getScrollElement();
        // Универсальный слушатель: и window, и элемент
        window.addEventListener("scroll", this.handleScroll, { passive: true });
        if (this.scrollElement && this.scrollElement !== window) {
          this.scrollElement.addEventListener("scroll", this.handleScroll, {
            passive: true,
          });
        }
        this.handleScroll();
      });
    },
    removeScrollListener() {
      window.removeEventListener("scroll", this.handleScroll);
      if (this.scrollElement && this.scrollElement !== window) {
        this.scrollElement.removeEventListener("scroll", this.handleScroll);
      }
    },
    handleScroll() {
      let scrollPosition = 0;
      // Получаем позицию скролла из правильного источника
      if (this.scrollElement === document.documentElement) {
        scrollPosition = window.scrollY || document.documentElement.scrollTop;
      } else if (this.scrollElement) {
        scrollPosition = this.scrollElement.scrollTop;
      } else {
        scrollPosition = window.scrollY || document.documentElement.scrollTop;
      }
      this.showButton = scrollPosition > this.showThreshold;
    },
    scrollToTop() {
      if (!this.showButton) return;
      if (this.scrollElement === document.documentElement) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (this.scrollElement) {
        this.scrollElement.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.scroll-to-top {
  position: fixed;
  right: var(--spacing-m);
  bottom: var(--spacing-xxxl);
  border: none;
  border-radius: var(--borderRadiusLarge);
  box-shadow: var(--boxShadowLite);
  cursor: pointer;
  opacity: 0;
  transform: translateY(calc(30px * var(--animEnabled)))
    scale(calc(0.8 + 0.2 * (1 - var(--animEnabled))));
  transition: var(--transitionAll);
  z-index: var(--z-nav);
  &:focus-visible {
    outline: 2px solid var(--colorBackgroundAccent);
    outline-offset: 2px;
  }
  &:disabled {
    cursor: not-allowed;
    opacity: 0;
  }
  &.visible:not(:disabled) {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  // Размеры
  &.size-sm {
    width: 40px;
    height: 40px;
  }
  &.size-md {
    width: 50px;
    height: 50px;
  }
  &.size-lg {
    width: 60px;
    height: 60px;
  }

  // Варианты стилей
  &.variant-primary {
    background: var(--gradientPrimary);
    color: var(--colorTextContrast);
    box-shadow: var(--boxShadowStrong);
    &:hover:not(:disabled) {
      transform: translateY(calc(-2px * var(--animEnabled))) scale(1);
      box-shadow: 0 8px 25px -5px rgba(var(--colorPrimary-rgb), 0.3);
    }
    &:active:not(:disabled) {
      transform: translateY(0) scale(calc(1 - 0.02 * var(--animEnabled)));
    }
  }
  &.variant-secondary {
    background: var(--colorBackgroundSecondary);
    color: var(--colorTextPrimary);
    border: var(--borderDefault);
    box-shadow: var(--boxShadow);
    &:hover:not(:disabled) {
      background: var(--colorBackgroundTertiary);
      transform: translateY(calc(-2px * var(--animEnabled))) scale(1);
      box-shadow: var(--boxShadowStrong);
    }
    &:active:not(:disabled) {
      transform: translateY(0) scale(calc(1 - 0.02 * var(--animEnabled)));
    }
  }
  &.variant-accent {
    background: var(--colorBackgroundAccent);
    color: var(--colorTextContrast);
    box-shadow: var(--boxShadowStrong);
    &:hover:not(:disabled) {
      background: var(--colorBackgroundAccentHover);
      transform: translateY(calc(-2px * var(--animEnabled))) scale(1);
      box-shadow: 0 8px 25px -5px rgba(var(--colorPrimary-rgb), 0.4);
    }
    &:active:not(:disabled) {
      transform: translateY(0) scale(calc(1 - 0.02 * var(--animEnabled)));
      background: var(--colorBackgroundAccentActive);
    }
  }
}

.scroll-icon {
  transition: var(--transitionTransform);
}

@media (max-width: 768px) {
  .scroll-to-top {
    right: var(--spacing-s);
    bottom: var(--spacing-s);
    &.size-sm {
      width: 36px;
      height: 36px;
    }
    &.size-md {
      width: 44px;
      height: 44px;
    }
    &.size-lg {
      width: 52px;
      height: 52px;
    }
  }
}

@media (max-width: 480px) {
  .scroll-to-top {
    right: var(--spacing-xs);
    bottom: var(--spacing-xs);
    &.size-sm {
      width: 34px;
      height: 34px;
    }
    &.size-md {
      width: 40px;
      height: 40px;
    }
    &.size-lg {
      width: 46px;
      height: 46px;
    }
  }
}

// Темная тема адаптации
[data-theme="dark"] {
  .scroll-to-top {
    &.variant-secondary {
      background: var(--colorBackgroundTertiary);
      border-color: var(--colorBorderDefault);
      &:hover:not(:disabled) {
        background: var(--colorBackgroundSecondary);
      }
    }
  }
}
</style>

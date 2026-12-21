<template>
  <div
    class="universal-icon"
    :class="{
      'is-clickable': clickable,
      'has-hover': hoverEffect,
    }"
    @click="handleClick"
    role="img"
    :aria-label="ariaLabel"
  >
    <span class="universal-icon__mask" :style="maskStyle"></span>
  </div>
</template>

<script>
/**
 * Универсальный компонент иконки на основе mask-image
 * @example
 * <!-- Обычная иконка с лёгким ховером -->
 * <UniversalIcon icon="/icons/info.svg" :size="20" />
 * <!-- Иконка без ховера -->
 * <UniversalIcon icon="/icons/status.svg" :size="20" :hover-effect="false" />
 * <!-- Кликабельная -->
 * <UniversalIcon icon="/icons/close.svg" :size="20" clickable @click="close" />
 *
 * @prop {String} icon - URL иконки (SVG)
 * @prop {String} color - Цвет иконки (CSS цвет)
 * @prop {Number} size - Размер в px
 * @prop {Boolean} clickable - Кликабельность (ховер-эффект)
 * @prop {Boolean} hoverEffect - Показывать ховер при наведении
 * @prop {String} ariaLabel - ARIA метка
 */
export default {
  name: "UniversalIcon",
  props: {
    icon: { type: String, required: true },
    color: { type: String, default: "var(--colorTextPrimary)" },
    size: { type: [Number, String], default: "var(--iconSizeMedium)" },
    clickable: { type: Boolean, default: false },
    hoverEffect: { type: Boolean, default: true },
    ariaLabel: { type: String, default: "icon" },
  },
  emits: ["click"],
  computed: {
    maskStyle() {
      const sizeValue =
        typeof this.size === "number" ? `${this.size}px` : this.size;
      return {
        mask: `url('${this.icon}') no-repeat center / contain`,
        "-webkit-mask": `url('${this.icon}') no-repeat center / contain`,
        width: sizeValue,
        height: sizeValue,
        backgroundColor: this.color,
      };
    },
  },
  methods: {
    handleClick() {
      if (this.clickable) {
        this.$emit("click");
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.universal-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  flex-shrink: 0;
  // Кликабельная иконка — увеличенная область нажатия
  &.is-clickable {
    cursor: pointer;
    padding: var(--spacing-xxs);
    &:hover {
      background: var(--colorBackgroundTertiary);
      border-radius: var(--borderRadiusLittle);
      /*.universal-icon__mask {
        transform: scale(calc(1 + 0.05 * var(--animEnabled)));
      }*/
    }
    &:active {
      background: var(--colorBackgroundTertiary);
      border-radius: var(--borderRadiusLittle);
      /*.universal-icon__mask {
        transform: scale(calc(1 - 0.05 * var(--animEnabled)));
      }*/
    }
  }
  // Некликабельная иконка — лёгкий ховер
  &.has-hover:not(.is-clickable) {
    &:hover .universal-icon__mask {
      opacity: 0.8;
    }
  }
  &__mask {
    display: block;
    transition: var(--transitionAll);
  }
}

@media (max-width: 480px) {
  .universal-icon {
    &.is-clickable {
      padding: var(--spacing-xxxs);
    }
  }
}
</style>

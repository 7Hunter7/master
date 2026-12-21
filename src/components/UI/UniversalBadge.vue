<template>
  <div class="universal-badge" :class="[variant, { 'is-hint': isHint }]">
    <div class="badge-icon-container flex-center">
      <slot name="icon">
        <UniversalIcon
          v-if="defaultIcon"
          :icon="defaultIcon"
          :size="badgeIconSize"
          color="currentColor"
          :hover-effect="false"
        />
      </slot>
    </div>
    <span class="badge-content">
      <slot></slot>
    </span>
  </div>
</template>

<script>
/**
 * UniversalBadge - Универсальный бейдж с иконкой и текстом
 *
 * @component
 * @description Компактный компонент-индикатор для отображения статусов,
 * уведомлений и подсказок. Поддерживает несколько цветовых вариантов
 * с автоматическим выбором иконки и размера.
 *
 * @example Базовый бейдж успеха
 * <UniversalBadge variant="success">
 *   Операция выполнена
 * </UniversalBadge>
 *
 * @example Бейдж ошибки
 * <UniversalBadge variant="error">
 *   Не удалось сохранить данные
 * </UniversalBadge>
 *
 * @example Информационная подсказка (во всю ширину)
 * <UniversalBadge variant="hint" is-hint>
 *   Заполните все обязательные поля перед сохранением
 * </UniversalBadge>
 *
 * @example С кастомной иконкой через слот
 * <UniversalBadge variant="warning">
 *   <template #icon>
 *     <UniversalIcon icon="/icons/custom.svg" />
 *   </template>
 *   Внимание
 * </UniversalBadge>
 *
 * @prop {String} variant - Вариант бейджа: 'default' | 'success' | 'warning' | 'error' | 'hint'
 * @prop {Boolean} isHint - Растянуть на всю ширину (используется с variant='hint')
 *
 * @slot icon - Кастомная иконка вместо стандартной
 * @slot default - Текст бейджа
 */
import UniversalIcon from "./UniversalIcon.vue";

export default {
  name: "UniversalBadge",
  components: { UniversalIcon },
  props: {
    variant: {
      type: String,
      default: "default",
      validator: (value) =>
        ["default", "success", "warning", "error", "hint"].includes(value),
    },
    isHint: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    defaultIcon() {
      const icons = {
        success: "/icons/apply.svg",
        warning: "/icons/warning.svg",
        error: "/icons/error.svg",
        hint: "/icons/info.svg",
        default:"/icons/info.svg",
      };
      return icons[this.variant];
    },
    badgeIconSize() {
      return this.variant === "hint"
        ? "var(--iconSizeSmall)"
        : "var(--iconSizeDefault)";
    },
  },
};
</script>

<style lang="scss" scoped>
.universal-badge {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--spacing-xs);
  border-radius: var(--borderRadiusLittle);
  margin: var(--spacing-m) 0;
  padding: var(--spacing-xs) var(--spacing-s);
  transition: var(--transitionAll);
  .badge-icon-container {
    flex-shrink: 0;
  }
  .badge-content {
    text-align: left;
    font-family: var(--fontFamilyHeading);
    font-size: var(--descriptionFontSize);
    font-weight: var(--textFontWeight);
    letter-spacing: 0.02em;
    line-height: 1.4;
  }
  &.default {
    background: var(--colorBackgroundTertiary);
    color: var(--colorTextSecondary);
  }
  &.success {
    background: rgba(72, 187, 120, 0.1);
    color: var(--colorTextGreen);
    border: 1px solid rgba(72, 187, 120, 0.3);
  }
  &.warning {
    background: rgba(237, 137, 54, 0.1);
    color: var(--colorTextWarning);
    border: 1px solid rgba(237, 137, 54, 0.3);
  }
  &.error {
    background: rgba(245, 101, 101, 0.1);
    color: var(--colorTextRed);
    border: 1px solid rgba(245, 101, 101, 0.3);
  }
  &.hint {
    display: flex;
    width: 100%;
    margin: var(--spacing-m) 0;
    padding: var(--spacing-s);
    background: rgba(var(--colorPrimary-rgb), 0.1);
    border: 1px solid rgba(var(--colorPrimary-rgb), 0.2);
    border-radius: var(--borderRadiusSmall);
    font-family: var(--fontFamilyBody);
    color: var(--colorTextSecondary);
  }
}

@media (max-width: 480px) {
  .universal-badge {
    width: 100%;
    justify-content: center;
    margin: var(--spacing-s) 0;
    .badge-content {
      text-align: center;
    }
    &.hint {
      margin: var(--spacing-s) 0;
    }
  }
}

[data-theme="dark"] {
  .universal-badge.hint {
    background: rgba(var(--colorPrimary-rgb), 0.15);
    border-color: rgba(var(--colorPrimary-rgb), 0.3);
  }
}
</style>

<template>
  <div class="error-state flex-center-column">
    <div class="error-state__icon flex-center">
      <UniversalIcon
        :icon="icon"
        :size="iconSize"
        color="var(--colorError)"
        :hover-effect="false"
      />
    </div>
    <h3 class="error-state__title">{{ title }}</h3>
    <p class="error-state__message">{{ message }}</p>
    <div class="error-state__actions flex-center">
      <slot name="actions">
        <UniversalButton
          v-if="showRetry"
          variant="outline"
          size="md"
          left-icon="/icons/refresh.svg"
          @click="$emit('retry')"
        >
          {{ retryText }}
        </UniversalButton>
      </slot>
    </div>
  </div>
</template>

<script>
import UniversalIcon from "@/components/UI/UniversalIcon.vue";
import UniversalButton from "@/components/UI/UniversalButton.vue";

/**
 * Универсальный компонент отображения ошибки
 * @example
 *
 * С кнопкой по умолчанию:
 * <UniversalErrorState
 *  title="Ошибка загрузки"
 *  :message="error"
 *  @retry="refreshStats"
 * />
 *
 * Без кнопки:
 * <UniversalErrorState
 *  title="Ошибка"
 *  :message="error"
 *  :show-retry="false"
 * />
 *
 * С кастомной кнопкой:
 * <UniversalErrorState
 *  title="Ошибка"
 *  :message="error"
 *  :show-retry="false"
 * >
 *  <template #actions>
 *    <UniversalButton variant="primary" @click="customRetry">
 *      Свой вариант
 *    </UniversalButton>
 *  </template>
 * </UniversalErrorState>
 *
 * @prop {String} icon - URL иконки
 * @prop {String} title - Заголовок
 * @prop {String} message - Сообщение об ошибке
 * @prop {Number|String} iconSize - Размер иконки
 * @prop {Boolean} showRetry - Показывать кнопку повтора
 * @prop {String} retryText - Текст кнопки повтора
 */
export default {
  name: "UniversalErrorState",
  components: {
    UniversalIcon,
    UniversalButton,
  },
  props: {
    icon: { type: String, default: "/icons/error.svg" },
    title: { type: String, default: "Ошибка" },
    message: { type: String, default: "" },
    iconSize: { type: [Number, String], default: "var(--iconSizeLarge)" },
    showRetry: { type: Boolean, default: true },
    retryText: { type: String, default: "Повторить" },
  },
  emits: ["retry"],
};
</script>

<style lang="scss" scoped>
.error-state {
  gap: var(--spacing-m);
  min-height: 300px;
  text-align: center;
  padding: var(--spacing-xxl);
  &__icon {
    width: 64px;
    height: 64px;
    background: rgba(var(--colorError-rgb), 0.1);
    border-radius: 50%;
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    letter-spacing: 0.01em;
    color: var(--colorTextPrimary);
  }
  &__message {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    color: var(--colorTextSecondary);
  }
  &__actions {
    gap: var(--spacing-s);
    margin-top: var(--spacing-s);
  }
}
</style>

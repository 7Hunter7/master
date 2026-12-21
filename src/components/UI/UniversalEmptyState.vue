<template>
  <div class="empty-state">
    <UniversalIcon
      v-if="icon"
      :icon="icon"
      :size="iconSize"
      :hover-effect="false"
      color="var(--colorTextTertiary)"
      class="empty-state__icon"
    />

    <h3 v-if="title" class="empty-state__title">{{ title }}</h3>
    <p v-if="description" class="empty-state__description">{{ description }}</p>

    <div v-if="$slots.actions" class="empty-state__actions">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script>
import UniversalIcon from "@/components/UI/UniversalIcon.vue";

/**
 * Универсальный компонент пустого состояния
 * @example
 * <UniversalEmptyState
 *   icon="/icons/history.svg"
 *   title="История пуста"
 *   description="Здесь будут отображаться все операции"
 * />
 *
 * <UniversalEmptyState
 *   icon="/icons/ppe-all.svg"
 *   title="Нет данных"
 *   description="Попробуйте изменить параметры фильтрации"
 * >
 *   <template #actions>
 *     <UniversalButton variant="outline" @click="reset">Сбросить фильтры</UniversalButton>
 *   </template>
 * </UniversalEmptyState>
 *
 * @prop {String} icon - URL иконки
 * @prop {String} title - Заголовок
 * @prop {String} description - Описание
 * @prop {Number} iconSize - Размер иконки
 */
export default {
  name: "UniversalEmptyState",
  components: { UniversalIcon },
  props: {
    icon: { type: String, default: "" },
    title: { type: String, default: "" },
    description: { type: String, default: "" },
    iconSize: { type: Number, default: 64 },
  },
};
</script>

<style lang="scss" scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xxl);
  text-align: center;
  background: var(--colorBackgroundSecondary);
  border-radius: var(--borderRadiusDefault);
  border: var(--borderDefault);
  margin: var(--spacing-l) 0;
  &__icon {
    margin-bottom: var(--spacing-m);
    opacity: 0.5;
  }
  &__title {
    font-family: var(--fontFamilyHeading);
    font-size: var(--titleFontSize);
    font-weight: var(--titleFontWeight);
    letter-spacing: 0.01em;
    color: var(--colorTextSecondary);
    margin-bottom: var(--spacing-s);
  }
  &__description {
    font-family: var(--fontFamilyBody);
    font-size: var(--defaultFontSize);
    color: var(--colorTextTertiary);
  }
  &__actions {
    margin-top: var(--spacing-l);
    display: flex;
    gap: var(--spacing-s);
  }
}

[data-theme="dark"] {
  .empty-state {
    background: var(--colorBackgroundTertiary);
  }
}
</style>

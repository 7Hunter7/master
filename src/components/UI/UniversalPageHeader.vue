<template>
  <header class="page-header" :class="headerClasses">
    <div class="page-header__main flex-center-column">
      <h1 class="page-header__title text-gradient" :class="titleSizeClass">
        <slot name="title">{{ title }}</slot>
      </h1>
      
      <p v-if="subtitle || $slots.subtitle" class="page-header__subtitle" :class="subtitleSizeClass">
        <slot name="subtitle">{{ subtitle }}</slot>
      </p>
    </div>

    <div v-if="$slots.actions || actions" class="page-header__actions flex-center">
      <slot name="actions">
        <UniversalButton
          v-for="action in actions"
          :key="action.label"
          v-bind="action"
          @click="action.handler"
        />
      </slot>
    </div>

    <nav v-if="breadcrumbs.length" class="page-header__breadcrumbs flex-center">
      <UniversalButton
        v-for="crumb in breadcrumbs"
        :key="crumb.path"
        variant="ghost"
        size="sm"
        @click="$router.push(crumb.path)"
      >
        {{ crumb.label }}
      </UniversalButton>
    </nav>

    <div v-if="$slots.info || info" class="page-header__info">
      <slot name="info">{{ info }}</slot>
    </div>
  </header>
</template>

<script>
import UniversalButton from './UniversalButton.vue';

export default {
  name: 'UniversalPageHeader',
  components: {
    UniversalButton,
  },
  props: {
    title: {
      type: String,
      default: '',
    },
    subtitle: {
      type: String,
      default: '',
    },
    size: {
      type: String,
      default: 'default', // 'sm', 'default', 'lg', 'xl'
      validator: (value) => ['sm', 'default', 'lg', 'xl'].includes(value),
    },
    align: {
      type: String,
      default: 'center', // 'left', 'center', 'right'
      validator: (value) => ['left', 'center', 'right'].includes(value),
    },
    breadcrumbs: {
      type: Array,
      default: () => [],
    },
    actions: {
      type: Array,
      default: () => [],
    },
    info: {
      type: String,
      default: '',
    },
    withBorder: {
      type: Boolean,
      default: false,
    },
    compact: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    headerClasses() {
      return [
        `align-${this.align}`,
        `size-${this.size}`,
        {
          'with-border': this.withBorder,
          'compact': this.compact,
          'has-actions': this.actions.length || this.$slots.actions,
          'has-breadcrumbs': this.breadcrumbs.length,
        },
      ];
    },
    titleSizeClass() {
      const sizeMap = {
        sm: 'title-sm',
        default: 'title-default',
        lg: 'title-lg',
        xl: 'title-xl',
      };
      return sizeMap[this.size];
    },
    subtitleSizeClass() {
      const sizeMap = {
        sm: 'subtitle-sm',
        default: 'subtitle-default',
        lg: 'subtitle-lg',
        xl: 'subtitle-xl',
      };
      return sizeMap[this.size];
    },
  },
};
</script>

<style lang="scss" scoped>
.page-header {
  margin-bottom: var(--spacing-xl);
  // Размеры
  &.size-sm {
    margin-bottom: var(--spacing-l);
    .page-header__main {
      gap: var(--spacing-xs);
    }
  }
  &.size-default {
    margin-bottom: var(--spacing-l);
    .page-header__main {
      gap: var(--spacing-xs);
    }
  }
  &.size-lg {
    margin-bottom: var(--spacing-xxl);
    .page-header__main {
      gap: var(--spacing-m);
    }
  }
  &.size-xl {
    margin-bottom: var(--spacing-xxxl);
    .page-header__main {
      gap: var(--spacing-l);
    }
  }
  // Компактный режим
  &.compact {
    margin-bottom: var(--spacing-m);
    .page-header__main {
      gap: var(--spacing-xs);
    }
  }
  // С границей
  &.with-border {
    padding-bottom: var(--spacing-l);
    border-bottom: var(--borderDefault);
  }
}

.page-header__main {
  margin-top: var(--spacing-m);
}
.page-header__title {
  text-align: center;
  font-family: var(--fontFamilyHeading);
  font-weight: var(--titleFontWeight);
  color: var(--colorTextPrimary);
  margin: 0;
  letter-spacing: 0.01em;
  line-height: 1.2;
  &.title-sm {
    font-size: var(--titleFontSize);
  }
  &.title-default {
    font-size: var(--subtitleFontSize);
  }
  &.title-lg {
    font-size: var(--bigTitleFontSize);
  }
  &.title-xl {
    font-size: var(--largeTitleFontSize);
  }
}

.page-header__subtitle {
  text-align: center;
  font-family: var(--fontFamilyBody);
  color: var(--colorTextSecondary);
  margin: 0;
  line-height: 1.5;
  &.subtitle-sm {
    font-size: var(--descriptionFontSize);
  }
  &.subtitle-default {
    font-size: var(--defaultFontSize);
  }
  &.subtitle-lg {
    font-size: var(--titleFontSize);
  }
  &.subtitle-xl {
    font-size: var(--subtitleFontSize);
  }
}

.page-header__actions {
  margin-top: var(--spacing-l);
  gap: var(--spacing-s);
  .align-left & {
    justify-content: flex-start;
  }
  .align-right & {
    justify-content: flex-end;
  }
}

.page-header__breadcrumbs {
  margin-top: var(--spacing-m);
  gap: var(--spacing-xs);
  .align-left & {
    justify-content: flex-start;
  }
  .align-right & {
    justify-content: flex-end;
  }
}

.page-header__info {
  margin-top: var(--spacing-m);
  padding: var(--spacing-m);
  background: var(--colorBackgroundSecondary);
  border-radius: var(--borderRadiusSmall);
  border-left: 4px solid var(--colorBackgroundAccent);
}

// Адаптивность
@media (max-width: 768px) {
  .page-header {
    margin-bottom: var(--spacing-m);
    &.size-lg,
    &.size-xl {
      margin-bottom: var(--spacing-m);
    }
    &.with-border {
      padding-bottom: var(--spacing-m);
    }
  }
  .page-header__main {
    margin-top: var(--spacing-s);
  }
  .page-header__title {
    &.title-xl {
      font-size: var(--bigTitleFontSize);
    }
    &.title-lg {
      font-size: var(--subtitleFontSize);
    }
    &.title-default {
      font-size: var(--titleFontSize);
    }
    &.title-sm {
      font-size: var(--titleFontSize);
    }
  }
  .page-header__subtitle {
    &.subtitle-xl {
      font-size: var(--titleFontSize);
    }
    &.subtitle-lg {
      font-size: var(--defaultFontSize);
    }
    &.subtitle-default {
      font-size: var(--descriptionFontSize);
    }
    &.subtitle-sm {
      font-size: var(--descriptionFontSize);
    }
  }
  .page-header__actions {
    flex-direction: column;
    align-items: stretch;
  }
  .page-header__breadcrumbs {
    flex-wrap: wrap;
  }
}
@media (max-width: 320px) {
  .page-header {
    margin-bottom: var(--spacing-s);
    &.size-lg,
    &.size-xl {
      margin-bottom: var(--spacing-s);
    }
    &.with-border {
      padding-bottom: var(--spacing-s);
    }
  }
}
// Темная тема
[data-theme="dark"] {
  .page-header__info {
    background: var(--colorBackgroundTertiary);
  }
}
</style>
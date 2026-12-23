<template>
  <div class="app">
    <nav class="app__nav">
      <RouterLink to="/" class="app__link" active-class="is-active"> Проекты </RouterLink>
      <RouterLink
        v-if="store.activeProject"
        to="/estimate"
        class="app__link"
        active-class="is-active"
      >
        Смета: {{ store.activeProject.name }}
      </RouterLink>
      <RouterLink
        v-if="store.activeProject"
        to="/planner"
        class="app__link"
        active-class="is-active"
      >
        Планировщик
      </RouterLink>
    </nav>

    <main class="app__main">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useProjectStore } from '@/stores/useProjectStore'

const store = useProjectStore()
</script>

<style scoped lang="scss">
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--colorBackgroundPrimary);
  color: var(--colorTextPrimary);
  &__nav {
    display: flex;
    gap: var(--spacing-s);
    padding: var(--spacing-s) var(--spacing-l);
    background: var(--colorBackgroundSecondary);
    border-bottom: var(--borderDefault);
    font-family: var(--fontFamilyHeading);
    font-size: var(--defaultFontSize);
    flex-wrap: wrap;
  }
  &__link {
    padding: var(--spacing-xs) var(--spacing-s);
    border-radius: var(--borderRadiusLittle);
    color: var(--colorTextSecondary);
    text-decoration: none;
    transition: var(--transitionAll);
    &:hover {
      background: var(--colorBackgroundTertiary);
      color: var(--colorTextPrimary);
    }
    &.is-active {
      background: var(--colorBackgroundAccent);
      color: var(--colorTextContrast);
    }
  }
  &__main {
    flex: 1;
  }
}
</style>

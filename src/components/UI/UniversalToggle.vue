<template>
  <label class="toggle-switch">
    <input
      type="checkbox"
      :checked="value"
      @change="$emit('change', $event.target.checked)"
      class="toggle-input"
    />
    <span class="toggle-slider"></span>
  </label>
</template>

<script>
/*
 * Использование с размерами:
 * <UniversalToggle class="small" :value="setting" @change="updateSetting" />
 * <UniversalToggle :value="setting" @change="updateSetting" /> <!-- normal -->
 * <UniversalToggle class="large" :value="setting" @change="updateSetting" />
 */
export default {
  name: "UniversalToggle",
  props: {
    value: {
      type: Boolean,
      required: true,
    },
  },
  emits: ["change"],
};
</script>

<style scoped lang="scss">
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 28px;
  &:hover {
    .toggle-slider {
      box-shadow: 0 0 0 2px rgba(var(--colorBackgroundAccent-rgb), 0.1);
    }
  }
  &:active {
    .toggle-slider:before {
      transform: scale(0.95);
    }
  }
}

.toggle-input {
  opacity: 0;
  width: 0;
  height: 0;
  &:focus + .toggle-slider {
    box-shadow: 0 0 0 3px rgba(var(--colorBackgroundAccent-rgb), 0.2);
  }
  &:disabled + .toggle-slider {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--colorTextTertiary);
  transition: var(--transitionAll);
  border-radius: 34px;
  // Глубина
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.1);
  &:before {
    position: absolute;
    content: "";
    height: var(--iconSizeDefault);
    width: var(--iconSizeDefault);
    left: 4px;
    bottom: 4px;
    background-color: var(--colorWhite);
    transition: var(--transitionAll);
    border-radius: 50%;
    // Тень для кнопки переключателя
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  }

  .toggle-input:checked + & {
    background-color: var(--colorBackgroundAccent);
    // Внешний вид в активном состоянии
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.2);
  }
  .toggle-input:checked + &:before {
    transform: translateX(24px);
  }
  // Анимация для плавного перехода
  .toggle-input:not(:checked) + &:before {
    transform: translateX(0);
  }
}

// Темная тема
[data-theme="dark"] {
  .toggle-slider {
    background-color: var(--colorTextSecondary);
    &:before {
      background-color: var(--colorBackgroundPrimary);
    }
  }
}

// Размеры
.toggle-switch {
  &.small {
    width: 44px;
    height: var(--iconSizeMedium);
    .toggle-slider:before {
      height: var(--iconSizeSmall);
      width: var(--iconSizeSmall);
      left: 4px;
      bottom: 4px;
    }
    .toggle-input:checked + .toggle-slider:before {
      transform: translateX(20px);
    }
  }

  &.large {
    width: 60px;
    height: 32px;
    .toggle-slider:before {
      height: var(--iconSizeMedium);
      width: var(--iconSizeMedium);
      left: 4px;
      bottom: 4px;
    }
    .toggle-input:checked + .toggle-slider:before {
      transform: translateX(28px);
    }
  }
}

// Анимация для плавного переключения
.toggle-input:checked + .toggle-slider:before {
  transition:
    transform var(--animDuration) cubic-bezier(0.68, -0.55, 0.265, 1.55),
    box-shadow var(--animDuration) ease;
}

.toggle-input:not(:checked) + .toggle-slider:before {
  transition:
    transform var(--animDuration) cubic-bezier(0.68, -0.55, 0.265, 1.55),
    box-shadow var(--animDuration) ease;
}
</style>

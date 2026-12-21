<template>
  <div class="universal-loader flex-center-column" :class="loaderClasses" :style="loaderStyles">
    <div class="loader-content flex-center-column">
      <svg
        class="loader-svg"
        viewBox="0 0 100 100"
        :width="computedSize"
        :height="computedSize"
        :style="svgStyles"
      >
        <!-- Внешнее кольцо -->
        <path
          :fill="computedColor"
          d="M31.6,3.5C5.9,13.6-6.6,42.7,3.5,68.4c10.1,25.7,39.2,38.3,64.9,28.1l-3.1-7.9c-21.3,8.4-45.4-2-53.8-23.3c-8.4-21.3,2-45.4,23.3-53.8L31.6,3.5z"
        >
          <animateTransform
            attributeName="transform"
            attributeType="XML"
            type="rotate"
            :dur="`${outerDuration}s`"
            from="0 50 50"
            to="360 50 50"
            repeatCount="indefinite"
          />
        </path>

        <!-- Среднее кольцо -->
        <path
          :fill="computedColor"
          d="M42.3,39.6c5.7-4.3,13.9-3.1,18.1,2.7c4.3,5.7,3.1,13.9-2.7,18.1l4.1,5.5c8.8-6.5,10.6-19,4.1-27.7c-6.5-8.8-19-10.6-27.7-4.1L42.3,39.6z"
          :opacity="middleOpacity"
        >
          <animateTransform
            attributeName="transform"
            attributeType="XML"
            type="rotate"
            :dur="`${middleDuration}s`"
            from="0 50 50"
            to="-360 50 50"
            repeatCount="indefinite"
          />
        </path>

        <!-- Внутреннее кольцо -->
        <path
          :fill="computedColor"
          d="M82,35.7C74.1,18,53.4,10.1,35.7,18S10.1,46.6,18,64.3l7.6-3.4c-6-13.5,0-29.3,13.5-35.3s29.3,0,35.3,13.5L82,35.7z"
          :opacity="innerOpacity"
        >
          <animateTransform
            attributeName="transform"
            attributeType="XML"
            type="rotate"
            :dur="`${innerDuration}s`"
            from="0 50 50"
            to="360 50 50"
            repeatCount="indefinite"
          />
        </path>
      </svg>

      <div
        v-if="text || $slots.default"
        class="loader-text"
        :class="[
          textSizeClass,
          { 'animated-text': animatedText },
          textAnimationClass,
        ]"
      >
        <template v-if="animatedText && text">
          <span
            v-for="(char, index) in textChars"
            :key="index"
            class="text-char"
            :style="getCharStyle(index)"
          >
            {{ char === " " ? "&nbsp;" : char }}
          </span>
        </template>
        <slot v-else>{{ text }}</slot>
      </div>

      <div v-if="subtext" class="loader-subtext">
        {{ subtext }}
      </div>

      <div v-if="showProgress" class="loader-progress flex-center-column">
        <div class="progress-track">
          <div
            class="progress-bar"
            :class="`progress-${type}`"
            :style="{ width: `${progress}%` }"
          ></div>
        </div>
        <div v-if="showProgressLabel" class="progress-label">
          {{ progress }}%
        </div>
      </div>
    </div>

    <div
      v-if="overlay"
      class="loader-overlay"
      @click="handleOverlayClick"
    ></div>
  </div>
</template>

<script>
/**
 * Универсальный компонент лоадера с анимацией и прогресс-баром
 * @example
 * <!-- Базовый лоадер -->
 * <UniversalLoader />
 *
 * <!-- Лоадер с анимированным текстом -->
 * <UniversalLoader
 *   text="Загрузка данных..."
 *   type="primary"
 *   size="lg"
 *   overlay
 *   animated-text
 * />
 *
 * <!-- Лоадер с прогрессом -->
 * <UniversalLoader
 *   :progress="75"
 *   text="Обработка файлов"
 *   show-progress-label
 *   animated-text
 * />
 *
 * @prop {String} type - Тип: 'primary' | 'accent' | 'success' | 'warning' | 'error'
 * @prop {String} size - Размер: 'sm' | 'md' | 'lg' | 'xl'
 * @prop {String} text - Основной текст
 * @prop {String} subtext - Дополнительный текст
 * @prop {Number} progress - Прогресс (0-100)
 * @prop {Boolean} showProgressLabel - Показывать процент прогресса
 * @prop {Boolean} overlay - Затемнение фона
 * @prop {Boolean} centered - Центрирование по странице
 * @prop {Boolean} inline - Встроенный режим
 * @prop {String} color - Кастомный цвет
 * @prop {Number} outerDuration - Длительность анимации внешнего кольца
 * @prop {Number} middleDuration - Длительность анимации среднего кольца
 * @prop {Number} innerDuration - Длительность анимации внутреннего кольца
 * @prop {Boolean} animatedText - Анимировать текст по буквам
 * @prop {String} textAnimation - Тип анимации: 'fade' | 'bounce' | 'wave' | 'pulse'
 * @prop {Number} textAnimationDuration - Длительность анимации текста (секунды)
 */
export default {
  name: "UniversalLoader",
  props: {
    type: {
      type: String,
      default: "primary",
      validator: (value) =>
        ["primary", "accent", "success", "warning", "error"].includes(value),
    },
    size: {
      type: String,
      default: "md",
      validator: (value) => ["sm", "md", "lg", "xl"].includes(value),
    },
    text: {
      type: String,
      default: "",
    },
    subtext: {
      type: String,
      default: "",
    },
    progress: {
      type: Number,
      default: 0,
      validator: (value) => value >= 0 && value <= 100,
    },
    showProgressLabel: {
      type: Boolean,
      default: false,
    },
    overlay: {
      type: Boolean,
      default: false,
    },
    centered: {
      type: Boolean,
      default: true,
    },
    inline: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: "",
    },
    outerDuration: {
      type: Number,
      default: 2,
    },
    middleDuration: {
      type: Number,
      default: 1,
    },
    innerDuration: {
      type: Number,
      default: 2,
    },
    animatedText: {
      type: Boolean,
      default: false,
    },
    textAnimation: {
      type: String,
      default: "fade",
      validator: (value) => ["fade", "bounce", "wave", "pulse"].includes(value),
    },
    textAnimationDuration: {
      type: Number,
      default: 1.4,
    },
  },
  computed: {
    // Классы компонента
    loaderClasses() {
      return [
        `size-${this.size}`,
        `type-${this.type}`,
        {
          "with-overlay": this.overlay,
          "is-centered": this.centered && !this.inline,
          "is-inline": this.inline,
          "has-text": this.text || this.$slots.default,
          "has-subtext": this.subtext,
          "has-progress": this.showProgress,
          "has-animated-text": this.animatedText,
        },
      ];
    },

    // Стили компонента
    loaderStyles() {
      return {
        "--loader-color": this.computedColor,
        "--outer-duration": `${this.outerDuration}s`,
        "--middle-duration": `${this.middleDuration}s`,
        "--inner-duration": `${this.innerDuration}s`,
        "--text-animation-duration": `${this.textAnimationDuration}s`,
      };
    },

    // Стили SVG
    svgStyles() {
      return {
        color: this.computedColor,
      };
    },

    // Вычисляемый цвет
    computedColor() {
      if (this.color) return this.color;

      const colorMap = {
        primary: "var(--colorPrimary)",
        accent: "var(--colorAccent)",
        success: "var(--colorSuccess)",
        warning: "var(--colorWarning)",
        error: "var(--colorError)",
      };

      return colorMap[this.type] || colorMap.primary;
    },

    // Вычисляемый размер
    computedSize() {
      const sizeMap = {
        sm: 40,
        md: 60,
        lg: 80,
        xl: 100,
      };
      return sizeMap[this.size] || sizeMap.md;
    },

    // Класс размера текста
    textSizeClass() {
      const sizeMap = {
        sm: "text-sm",
        md: "text-md",
        lg: "text-lg",
        xl: "text-xl",
      };
      return sizeMap[this.size] || sizeMap.md;
    },

    // Показывать прогресс
    showProgress() {
      return this.progress > 0;
    },

    // Прозрачность среднего кольца
    middleOpacity() {
      return this.size === "sm" ? 0.7 : 0.8;
    },

    // Прозрачность внутреннего кольца
    innerOpacity() {
      return this.size === "sm" ? 0.5 : 0.6;
    },

    // Разбиваем текст на символы для анимации
    textChars() {
      return this.text ? this.text.split("") : [];
    },
    textAnimationClass() {
      return `text-animation-${this.textAnimation}`;
    },
  },
  methods: {
    handleOverlayClick() {
      if (this.overlay) {
        this.$emit("overlay-click");
      }
    },

    // Получаем стиль для каждого символа
    getCharStyle(index) {
      const delay = index * 0.1; // Задержка для каждого символа
      return {
        animationDelay: `${delay}s`,
      };
    },
  },
  emits: ["overlay-click"],
};
</script>

<style lang="scss" scoped>
.universal-loader {
  position: relative;
  z-index: var(--z-modal);

  // Размеры
  &.size-sm {
    .loader-content {
      gap: var(--spacing-s);
    }
    .loader-text {
      font-size: var(--descriptionFontSize);
    }
    .loader-subtext {
      font-size: var(--descriptionFontSize);
    }
  }

  &.size-md {
    .loader-content {
      gap: var(--spacing-m);
    }
    .loader-text {
      font-size: var(--defaultFontSize);
    }
    .loader-subtext {
      font-size: var(--descriptionFontSize);
    }
  }

  &.size-lg {
    .loader-content {
      gap: var(--spacing-l);
    }
    .loader-text {
      font-size: var(--titleFontSize);
    }
    .loader-subtext {
      font-size: var(--defaultFontSize);
    }
  }

  &.size-xl {
    .loader-content {
      gap: var(--spacing-xl);
    }
    .loader-text {
      font-size: var(--subtitleFontSize);
    }
    .loader-subtext {
      font-size: var(--titleFontSize);
    }
  }

  // Позиционирование
  &.is-centered {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
  }

  &.is-inline {
    display: inline-flex;
    width: auto;
    height: auto;
  }

  // Контент лоадера
  .loader-content {
    z-index: calc(var(--z-modal) + 1);
  }

  // SVG анимация
  .loader-svg {
    color: var(--loader-color);
  }

  // Текст
  .loader-text {
    font-family: var(--fontFamilyHeading);
    font-weight: var(--titleFontWeight);
    line-height: 1.4;
    letter-spacing: 0.02em;
    text-align: center;
    color: var(--colorTextPrimary);

    // Анимированный текст
    &.animated-text {
      font-family: var(--fontFamilyHeading);
      font-weight: var(--titleFontWeight);

      .text-char {
        display: inline-block;
        margin: 0 -0.02em;
        animation-duration: var(--text-animation-duration);
        animation-iteration-count: infinite;
        animation-direction: alternate;
        animation-timing-function: ease-in-out;
      }
      // Анимация fade (по умолчанию)
      &.text-animation-fade .text-char {
        animation-name: textFade;
      }
      // Анимация bounce
      &.text-animation-bounce .text-char {
        animation-name: textBounce;
      }
      // Анимация wave
      &.text-animation-wave .text-char {
        animation-name: textWave;
      }
      // Анимация pulse
      &.text-animation-pulse .text-char {
        animation-name: textPulse;
      }
    }
  }

  .loader-subtext {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    text-align: center;
    line-height: 1.4;
    color: var(--colorTextTertiary);
  }

  // Прогресс-бар
  .loader-progress {
    width: 100%;
    max-width: 200px;
    gap: var(--spacing-xs);
  }

  .progress-track {
    width: 100%;
    height: 4px;
    background: var(--colorBackgroundTertiary);
    border-radius: var(--borderRadiusLittle);
    overflow: hidden;
  }

  .progress-bar {
    height: 100%;
    border-radius: var(--borderRadiusLittle);
    background: var(--loader-color);
    transition: var(--transitionAll);

    // Типы прогресс-бара
    &.progress-primary {
      background: var(--colorPrimary);
    }
    &.progress-accent {
      background: var(--colorAccent);
    }
    &.progress-success {
      background: var(--colorSuccess);
    }
    &.progress-warning {
      background: var(--colorWarning);
    }
    &.progress-error {
      background: var(--colorError);
    }
  }

  .progress-label {
    font-family: var(--fontFamilyBody);
    font-size: var(--descriptionFontSize);
    font-weight: var(--textFontWeight);
    text-align: center;
    color: var(--colorTextTertiary);
  }

  // Оверлей
  .loader-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: var(--colorBackgroundModal);
    backdrop-filter: blur(2px);
    cursor: pointer;
  }
}

// Адаптивность
@media (max-width: 768px) {
  .universal-loader {
    &.size-xl {
      .loader-content {
        gap: var(--spacing-l);
      }
      .loader-text {
        font-size: var(--titleFontSize);
      }
      .loader-subtext {
        font-size: var(--defaultFontSize);
      }
    }

    // На мобильных уменьшаем анимацию текста
    .loader-text.animated-text {
      .text-char {
        margin: 0 -0.01em;
      }
    }
  }
}

// Темная тема
[data-theme="dark"] {
  .universal-loader {
    .progress-track {
      background: var(--colorBackgroundSecondary);
    }
  }
}
</style>

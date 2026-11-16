<script setup lang="ts">
import type { NewsDetailItem } from '#shared/types/news'

const props = defineProps<{
  item: NewsDetailItem
}>()

/** Картинки API (`/storage/…` стенда) идут через ipx: прямой запрос к хранилищу без Basic не отдаётся. */
const mediaSrc = useMediaSrc()
const galleryImages = computed(() =>
  (props.item.gallery ?? []).map((src) => mediaSrc(src, 1536)),
)

/** Блок источника: арендатор записи или издание, опубликовавшее её. */
const infoKind = computed<'tenant' | 'media' | null>(() => {
  if (props.item.tenant) return 'tenant'
  return props.item.source ? 'media' : null
})

/** Плитка блока: логотип арендатора или СМИ; у СМИ без логотипа в плитке его название. */
const infoLogoSrc = computed(() => {
  const src = props.item.tenant?.logoSrc || props.item.source?.logoSrc
  return src ? mediaSrc(src, 480) : ''
})

const infoLogoAlt = computed(() => {
  if (props.item.tenant) return props.item.tenant.logoAlt || props.item.category
  return props.item.source?.name || ''
})
</script>

<template>
  <div :class="$style.root">
    <header :class="$style.header">
      <div :class="$style.meta">
        <UiTag :variant="item.tagVariant">{{ item.tagLabel }}</UiTag>
        <UiTag
          v-if="item.period"
          variant="period"
          icon="local:calendar"
        >
          Срок акции: {{ item.period }}
        </UiTag>
        <time
          v-else
          :class="$style.date"
          :datetime="item.publishedAtIso ?? item.date"
        >
          {{ item.publishedAt ?? item.date }}
        </time>
      </div>

      <h1 :class="$style.title">{{ item.title }}</h1>
    </header>

    <div :class="$style.layout">
      <NewsDetailGallery
        v-if="galleryImages.length"
        :class="$style.gallery"
        :images="galleryImages"
        :alt="item.imageAlt || item.title"
      />

      <div :class="$style.content">
        <div
          v-if="infoKind"
          :class="$style.info"
          :data-kind="infoKind"
        >
          <div :class="$style.infoLogo">
            <img
              v-if="infoLogoSrc"
              :class="$style.infoLogoImage"
              :src="infoLogoSrc"
              :alt="infoLogoAlt"
            >
            <span v-else-if="item.source" :class="$style.infoName">
              {{ item.source.name }}
            </span>
            <UiLogo v-else :class="$style.infoLogoFallback" />
          </div>

          <div v-if="item.tenant || item.source?.url" :class="$style.infoBody">
            <template v-if="item.tenant">
              <UiTag v-if="item.tenant.floor" variant="other">{{ item.tenant.floor }}</UiTag>

              <UiIconLink
                v-if="item.tenant.mapUrl"
                icon="local:map"
                :to="item.tenant.mapUrl"
              >
                Смотреть на схеме
              </UiIconLink>
            </template>

            <UiIconLink
              v-else-if="item.source?.url"
              icon="local:globe"
              :to="item.source.url"
              external
            >
              Ссылка на статью
            </UiIconLink>
          </div>
        </div>

        <div :class="$style.article">
          <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
          <div v-if="item.bodyHtml" :class="$style.body" v-html="item.bodyHtml" />

          <template v-else>
            <div v-if="item.intro?.length" :class="$style.intro">
              <p v-for="(paragraph, index) in item.intro" :key="index">
                {{ paragraph }}
              </p>
            </div>

            <section
              v-for="(section, index) in item.sections"
              :key="index"
              :class="$style.section"
            >
              <h2 v-if="section.heading" :class="$style.sectionTitle">
                {{ section.heading }}
              </h2>

              <ul v-if="section.list?.length" :class="$style.list">
                <li v-for="(listItem, listIndex) in section.list" :key="listIndex">
                  {{ listItem }}
                </li>
              </ul>

              <div v-if="section.paragraphs?.length" :class="$style.paragraphs">
                <p v-for="(paragraph, paragraphIndex) in section.paragraphs" :key="paragraphIndex">
                  {{ paragraph }}
                </p>
              </div>

              <blockquote v-if="section.quote" :class="$style.quote">
                {{ section.quote }}
              </blockquote>
            </section>
          </template>

          <UiShareMenu />
        </div>
      </div>
    </div>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

/* Mob Figma 971:55022: Top gap 24 (title/photo/info), Section→Article 40, Article 32. */
.root {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  width: 100%;

  @include from-desktop {
    gap: var(--fs-space-5);
  }
}

.header {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-2);
  align-items: center;
}

.date {
  @include fs-text;
  color: var(--fs-color-gray);

  @include from-desktop {
    font-size: var(--fs-text-h4-size);
  }
}

.title {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
}

.layout {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);

  @include from-desktop {
    flex-direction: row;
    gap: var(--fs-space-3);
    align-items: flex-start;
    justify-content: space-between;
  }
}

.content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--fs-space-5);
  min-width: 0;

  @include from-desktop {
    flex-basis: rem(768);
    max-width: rem(768);
  }
}

.gallery {
  flex: 1 1 auto;
  min-width: 0;

  @include from-desktop {
    position: sticky;
    top: var(--fs-space-5);
    flex-basis: rem(768);
    /* DOM: gallery → content; order ставит галерею справа */
    order: 1;
    max-width: rem(768);
  }
}

/* Блок источника (Figma 619:25927): светлая карточка, белая плитка логотипа, строка-ссылка.
   У СМИ на mob радиус 32 против 24 у арендатора. */
.info {
  display: inline-flex;
  gap: var(--fs-space-2);
  align-items: center;
  width: fit-content;
  max-width: 100%;
  padding: var(--fs-space-2) var(--fs-space-3) var(--fs-space-2) var(--fs-space-2);
  border-radius: rem(24);
  background-color: var(--fs-color-light);

  &[data-kind='media'] {
    border-radius: rem(32);
  }

  @include from-desktop {
    border-radius: rem(32);
  }
}

.infoLogo {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(80);
  height: rem(80);
  border-radius: rem(16);
  background-color: var(--fs-color-white);
  overflow: clip;

  @include from-desktop {
    width: rem(100);
    height: rem(100);
  }
}

.infoLogoImage {
  display: block;
  width: rem(68);
  height: rem(68);
  object-fit: contain;
  object-position: center;

  @include from-desktop {
    width: rem(72);
    height: rem(72);
  }
}

/* Заглушка вместо логотипа СМИ: название из админки, пока поля логотипа нет. */
.infoName {
  display: block;
  padding: rem(8);
  color: var(--fs-color-black);
  text-align: center;
  overflow-wrap: anywhere;
  @include fs-text-sm;
}

.infoLogoFallback {
  width: rem(56);
  opacity: 0.25;
}

.infoBody {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  align-items: flex-start;
}

.article {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-4);
  width: 100%;
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-5);
  }
}

.intro,
.paragraphs {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);

  p {
    margin: 0;
    @include fs-text-lg;
    color: var(--fs-color-black);
  }
}

/* Текст из CMS: теги приходят оттуда, поэтому типографику задаём здесь. */
.body {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-2);

  p,
  li {
    margin: 0;
    @include fs-text-lg;
    color: var(--fs-color-black);
  }

  ul,
  ol {
    display: flex;
    flex-direction: column;
    gap: rem(12);
    margin: 0;
    padding-left: rem(20);
  }

  h2,
  h3 {
    margin: 0;
    @include fs-text-lg;
    font-weight: 700;
    color: var(--fs-color-black);
  }

  a {
    color: var(--fs-color-black);
  }
}

.section {
  display: flex;
  flex-direction: column;
  gap: rem(12);
}

.sectionTitle {
  margin: 0;
  @include fs-h2;
  color: var(--fs-color-black);
}

.list {
  display: flex;
  flex-direction: column;
  gap: rem(12);
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    position: relative;
    padding-left: rem(16);
    @include fs-text-lg;
    color: var(--fs-color-black);

    &::before {
      position: absolute;
      top: rem(8);
      left: 0;
      width: rem(8);
      height: rem(8);
      border-radius: 50%;
      background-color: var(--fs-color-beige);
      content: '';
    }
  }
}

.quote {
  --quote-pattern-size: #{rem(240)};
  --quote-pattern-offset: #{rem(-72)};

  position: relative;
  margin: 0;
  padding: var(--fs-space-2);
  border-radius: rem(24);
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);
  overflow: clip;
  isolation: isolate;
  @include fs-text-md;

  @include from-desktop {
    --quote-pattern-size: #{rem(400)};
    --quote-pattern-offset: #{rem(-140)};
    padding: var(--fs-space-4);
    border-radius: rem(32);
  }

  &::before,
  &::after {
    position: absolute;
    top: 50%;
    z-index: -1;
    width: var(--quote-pattern-size);
    height: var(--quote-pattern-size);
    background-color: var(--fs-color-white);
    pointer-events: none;
    content: '';
    transform: translateY(-50%);
    mask: url('/images/home/categories/pattern.svg') center / contain no-repeat;
  }

  &::before {
    left: var(--quote-pattern-offset);
  }

  &::after {
    right: var(--quote-pattern-offset);
    transform: translateY(-50%) scaleX(-1);
  }
}
</style>

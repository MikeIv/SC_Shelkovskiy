<script setup lang="ts">
const { title, html, watermarkSrc } = defineProps<{
  title: string
  /** HTML из CMS: маппер отдаёт его после `sanitizeApiHtml`. */
  html: string
  watermarkSrc: string
}>()
</script>

<template>
  <section :class="$style.root" aria-labelledby="about-lead-title">
    <img
      :class="$style.watermark"
      :src="watermarkSrc"
      alt=""
      width="1348"
      height="1344"
      aria-hidden="true"
      decoding="async"
    >

    <div :class="$style.inner">
      <h2 id="about-lead-title" :class="$style.title">{{ title }}</h2>
      <!-- eslint-disable-next-line vue/no-v-html -- HTML из CMS прошёл sanitizeApiHtml: script/style сняты, из атрибутов остаётся только безопасный href -->
      <div v-if="html" :class="$style.desc" v-html="html" />
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-block: rem(110);
  overflow: clip;

  @include from-desktop {
    padding-block: var(--fs-space-section);
  }
}

.watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(100%, rem(900));
  height: auto;
  pointer-events: none;
  transform: translate(-50%, -45%);

  @include from-desktop {
    width: rem(1348);
  }
}

.inner {
  position: relative;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: rem(12);
  align-items: flex-start;
  max-width: rem(1296);
  margin-inline: auto;
  padding-inline: var(--fs-grid-margin);
  text-align: left;

  @include from-desktop {
    gap: var(--fs-space-3);
    align-items: center;
    text-align: center;
  }
}

.title {
  @include fs-h1;
  margin: 0;
  overflow-wrap: break-word;
}

.desc {
  max-width: rem(844);
  margin: 0;
  overflow-wrap: break-word;
  @include fs-text-lg;

  p {
    margin: 0;

    & + p {
      margin-top: var(--fs-space-2);
    }
  }
}
</style>

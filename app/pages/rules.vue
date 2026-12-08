<script setup lang="ts">
import { rulesPagePolicy } from '~/data/rulesPage'

const { page, error, refresh } = await useRulesPage()

const breadcrumbItems = computed(() => [
  { label: 'Главная', to: '/' },
  { label: page.value.title },
])

/** Тексты состояний держим в компоненте: контент этой страницы приходит без них. */
const labels = {
  error: 'Не удалось загрузить документы.',
  empty: 'Документы пока не опубликованы.',
  retry: 'Обновить',
} as const

/** Повторный запрос из состояния ошибки: `useApiFetch` перезапишет `error` и `data`. */
async function retry() {
  await refresh()
}

useSeoMeta({
  description: () => page.value.seoDescription,
  ogImage: () => page.value.seoOgImage,
})

/**
 * `keywords` нет в `MetaFlat`/`UseSeoMetaInput` unhead 3, поэтому тег ставим через
 * `useHead`: ключ известен схеме (`MetaNames`), ограничение только в типах `useSeoMeta`.
 */
useHead(() => ({
  meta: page.value.seoKeywords
    ? [{ name: 'keywords', content: page.value.seoKeywords }]
    : [],
}))
</script>

<template>
  <LayoutInnerPage
    :title="page.title"
    :seo-title="page.seoTitle"
  >
    <template #lead>
      <UiBreadcrumbs :items="breadcrumbItems" />
    </template>

    <p
      v-if="error"
      :class="$style.note"
      role="alert"
    >
      {{ labels.error }}
      <button
        type="button"
        :class="$style.retry"
        @click="retry"
      >
        {{ labels.retry }}
      </button>
    </p>

    <p
      v-else-if="!page.documents.length"
      :class="$style.note"
    >
      {{ labels.empty }}
    </p>

    <RulesList
      v-else
      :items="page.documents"
    />

    <section
      id="policy"
      :class="$style.policy"
      aria-labelledby="rules-policy-title"
    >
      <h2 id="rules-policy-title" :class="$style.policyTitle">
        {{ rulesPagePolicy.title }}
      </h2>
      <RulesList
        :items="rulesPagePolicy.documents"
        label="Документы политики"
      />
    </section>
  </LayoutInnerPage>
</template>

<style module lang="scss">
@use 'tools' as *;

.note {
  @include fs-copy(var(--fs-color-gray));
}

.retry {
  margin: 0;
  padding: 0;
  border: 0;
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  color: var(--fs-color-black);
  text-decoration: underline;
  background: none;
  cursor: pointer;

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.policy {
  @include fs-stack(var(--fs-space-3));
  scroll-margin-top: var(--fs-space-6);

  @include from-desktop {
    scroll-margin-top: rem(80);
  }
}

.policyTitle {
  @include fs-h2;
  margin: 0;
  overflow-wrap: break-word;
}
</style>

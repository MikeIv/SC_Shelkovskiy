<script setup lang="ts">
definePageMeta({
  patternSide: 'left',
  patternSideDesktop: 'right',
})

const route = useRoute()
const filmId = String(route.params.id ?? '')

const { item } = await useCinemaFilm(filmId)

if (!item.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Страница не найдена',
  })
}

const breadcrumbItems = computed(() => [
  { label: 'Главная', to: '/' },
  { label: 'Кино', to: '/cinema' },
  { label: item.value?.title ?? '' },
])

useSeoMeta({
  title: () => item.value?.title,
  description: () => item.value?.description || item.value?.genres,
  ogImage: () => item.value?.posterSrc,
})
</script>

<template>
  <LayoutInnerPage v-if="item">
    <template #lead>
      <UiBreadcrumbs :items="breadcrumbItems" />
    </template>

    <CinemaDetailArticle :item="item" />
  </LayoutInnerPage>
</template>
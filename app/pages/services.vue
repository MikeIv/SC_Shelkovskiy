<script setup lang="ts">
const { label } = getSiteNavItem('/services')

const breadcrumbItems = computed(() => [
  { label: 'Главная', to: '/' },
  { label },
])

const {
  query,
  category,
  floor,
  loyaltyOnly,
  actionsOnly,
  viewMode,
  categoryOptions,
  floorOptions,
  searchOptions,
  filteredItems,
  apiCategory,
} = useCatalogFilters('services')

await useCatalog('services', apiCategory)
</script>

<template>
  <LayoutInnerPage :title="label">
    <template #lead>
      <UiBreadcrumbs :items="breadcrumbItems" />
    </template>

    <template #title-aside>
      <CatalogSearch v-model="query" variant="services" :options="searchOptions" />
    </template>

    <CatalogFilters
      v-model:query="query"
      v-model:category="category"
      v-model:floor="floor"
      v-model:loyalty-only="loyaltyOnly"
      v-model:actions-only="actionsOnly"
      v-model:view-mode="viewMode"
      variant="services"
      :category-options="categoryOptions"
      :floor-options="floorOptions"
      :search-options="searchOptions"
    />

    <CatalogGrid :items="filteredItems" :layout="viewMode" />
  </LayoutInnerPage>
</template>

import type { UiDropdownOption } from '~/components/ui/Dropdown.vue'
import type { UiSearchOption } from '~/components/ui/Search.vue'
import type { CatalogCardItem, CatalogCardLayout, CatalogFilterChoice } from '#shared/types/catalog'
import type { TenantCatalog } from '#shared/types/tenantDetail'
import type { SearchEntry } from '#shared/utils/searchText'
import { buildSearchEntry, buildSearchQuery, searchQueryScore } from '#shared/utils/searchText'

/** Пустая запись: карточки без индекса не находятся, но фильтры не падают. */
const EMPTY_SEARCH_ENTRY: SearchEntry = { forms: [], words: [] }

function buildSelectOptions(values: string[], placeholder: string): UiDropdownOption[] {
  return [{ value: '', label: placeholder }, ...values.map((value) => ({ value, label: value }))]
}

function choicesToOptions(
  choices: CatalogFilterChoice[],
  placeholder: string,
  withCount = true,
): UiDropdownOption[] {
  return [
    { value: '', label: placeholder },
    ...choices.map((choice) => ({
      value: choice.value,
      label: choice.label,
      ...(withCount ? { count: choice.count } : {}),
    })),
  ]
}

export interface UseCatalogFiltersOptions {
  categoryPlaceholder?: string
}

/**
 * Фильтры раздела. Карточки и счётчики читает из `useCatalogStore` —
 * страница сначала вызывает `useCatalog`.
 *
 * Категория берётся ещё и из адреса (`/shops?category=…`): так на каталог ведут
 * плитки категорий на главной и внешние ссылки.
 */
export function useCatalogFilters(catalog: TenantCatalog, options: UseCatalogFiltersOptions = {}) {
  const { categoryPlaceholder = 'Все категории' } = options
  const route = useRoute()
  const store = useCatalogStore()
  const source = computed(() => store.sections[catalog]?.items ?? [])
  const apiFilters = computed(() => store.sections[catalog]?.filters)

  const query = ref('')
  const category = ref('')
  const floor = ref('')
  const loyaltyOnly = ref(false)
  const actionsOnly = ref(false)
  const breakfastOnly = ref(false)
  const businessLunchOnly = ref(false)
  const viewMode = ref<CatalogCardLayout>('card')

  const showBreakfast = computed(() => source.value.some((item) => item.breakfast))
  const showBusinessLunch = computed(() =>
    source.value.some((item) => item.tags?.includes('lunch')),
  )

  const categoryOptions = computed(() => {
    const fromApi = apiFilters.value?.categories ?? []
    if (fromApi.length) return choicesToOptions(fromApi, categoryPlaceholder)

    return buildSelectOptions(
      [...new Set(source.value.map((item) => item.category).filter(Boolean))].sort(),
      categoryPlaceholder,
    )
  })

  /**
   * Категория из адреса (`/shops?category=…`) — так ведут плитки главной и внешние ссылки.
   * Неизвестный slug игнорируем, иначе пользователь получит пустой каталог.
   * Применяем после гидрации: в пререндеренной статике query-параметров нет.
   */
  const queryCategory = computed(() => {
    const raw = route.query.category
    if (typeof raw === 'string') return raw.trim()
    if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim()

    return ''
  })

  function applyCategoryFromQuery(): void {
    const value = queryCategory.value
    if (!value || value === category.value) return
    if (!categoryOptions.value.some((option) => option.value === value)) return

    category.value = value
  }

  onMounted(applyCategoryFromQuery)
  watch([queryCategory, categoryOptions], applyCategoryFromQuery)

  const floorOptions = computed(() => {
    const fromApi = apiFilters.value?.floors ?? []
    if (fromApi.length) return choicesToOptions(fromApi, 'Все этажи', false)

    return buildSelectOptions(
      [...new Set(source.value.map((item) => item.floor).filter(Boolean))].sort(),
      'Все этажи',
    )
  })

  const searchOptions = computed((): UiSearchOption[] => {
    const seen = new Set<string>()

    return source.value.flatMap((item) => {
      if (seen.has(item.title)) return []

      seen.add(item.title)
      return [
        {
          value: item.id,
          label: item.title,
          ...(item.searchTerms?.length ? { keywords: item.searchTerms } : {}),
        },
      ]
    })
  })

  /** Записи поиска считаем один раз на список: названия не нормализуются на каждый ввод. */
  const searchEntries = computed(
    () =>
      new Map(
        source.value.map((item) => [
          item,
          buildSearchEntry([item.title, ...(item.searchTerms ?? [])]),
        ]),
      ),
  )

  /** Запрос разбираем один раз: транслит и слова не пересчитываются на каждую карточку. */
  const parsedQuery = computed(() => buildSearchQuery(query.value))

  const filteredItems = computed(() => {
    const matched = source.value.filter((item) => {
      if (!matchesCategory(item, category.value)) return false
      if (floor.value && item.floor !== floor.value) return false
      if (loyaltyOnly.value && !item.tags?.includes('loyalty')) return false
      if (actionsOnly.value && !item.tags?.includes('action')) return false
      if (breakfastOnly.value && !item.breakfast) return false
      if (businessLunchOnly.value && !item.tags?.includes('lunch')) return false

      return true
    })

    const activeQuery = parsedQuery.value
    if (!activeQuery) return matched

    /* «Аскона» находит ASKONA: совпадение — по нормализованному названию и синонимам. */
    return matched
      .map((item) => ({
        item,
        score: searchQueryScore(searchEntries.value.get(item) ?? EMPTY_SEARCH_ENTRY, activeQuery),
      }))
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((hit) => hit.item)
  })

  return {
    query,
    category,
    floor,
    loyaltyOnly,
    actionsOnly,
    breakfastOnly,
    businessLunchOnly,
    viewMode,
    showBreakfast,
    showBusinessLunch,
    categoryOptions,
    floorOptions,
    searchOptions,
    filteredItems,
  }
}

function matchesCategory(item: CatalogCardItem, selected: string): boolean {
  if (!selected) return true
  if (item.categorySlug) return item.categorySlug === selected
  return item.category === selected
}

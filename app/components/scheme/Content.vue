<script setup lang="ts">
import type { UiSearchOption } from '~/components/ui/Search.vue'
import type { SchemeZoomInset } from '~/composables/useSchemeMapZoom'
import type {
  SchemeAmenityCode,
  SchemeAmenityMarker,
  SchemeMode,
  SchemePageContent,
  SchemeUnit,
  SchemeUnitInfo,
} from '#shared/types/scheme'
import { getSchemeAmenityMarkers, getSchemeFloorAmenityTypes } from '~/data/schemeAmenities'
import { flattenSchemeUnits } from '~/data/schemePage'
import {
  buildSchemeTenantIndex,
  findSchemeUnitByTenant,
  getSchemeUnitInfo,
} from '~/data/schemeTenants'

const props = defineProps<{
  content: SchemePageContent
}>()

const route = useRoute()
const { items: tenantItems } = useMapTenants()

/** Элементы схемы, клик по которым не считается кликом мимо попапа. */
const SCHEME_CONTROL_SELECTOR =
  '[data-scheme-popup], [data-scheme-zoom], [data-scheme-search], [data-unit], [data-amenity]'

const tenantIndex = computed(() => buildSchemeTenantIndex(tenantItems.value))

const mode = ref<SchemeMode>(props.content.modes[0]?.id ?? 'mall')
const query = ref('')
const activeFloorId = ref(props.content.defaultMallFloorId)
const selectedUnitId = ref<string | null>(null)
const appliedTenantQuery = ref<string | null>(null)
/** Набор удобств режима: на паркинге он отличается от набора ТРЦ. */
const modeAmenityTypes = computed(() => props.content.amenityTypes[mode.value])

/**
 * Выбранный вид удобств: по умолчанию фильтр выключен — чипы под схемой не активны,
 * пока пользователь не выбрал вид.
 */
const amenityCode = ref<SchemeAmenityCode | null>(null)
const selectedAmenityId = ref<string | null>(null)

const floors = computed(() =>
  mode.value === 'mall' ? props.content.mallFloors : props.content.parkingFloors,
)

/** Оба режима: поиск находит арендатора с любой вкладки и сам открывает его этаж. */
const allFloors = computed(() => [...props.content.mallFloors, ...props.content.parkingFloors])

const activeFloor = computed(
  () => floors.value.find((floor) => floor.id === activeFloorId.value) ?? floors.value[0]!,
)

const selectedUnitInfo = computed((): SchemeUnitInfo | null => {
  const unit = activeFloor.value.units.find((item) => item.id === selectedUnitId.value)
  return unit
    ? getSchemeUnitInfo(unit, `${activeFloor.value.label} этаж`, tenantIndex.value)
    : null
})

/** Чипы только для того, что нарисовано на этаже: нет гардероба — нет и чипа. */
const amenityTypes = computed(() =>
  getSchemeFloorAmenityTypes(activeFloor.value, modeAmenityTypes.value),
)

/**
 * Активный вид удобств: чип подсвечивается, только если пользователь его выбрал
 * и такой вид есть на текущем этаже.
 */
const activeAmenityCode = computed(
  (): SchemeAmenityCode | null =>
    amenityTypes.value.find((type) => type.code === amenityCode.value)?.code ?? null,
)

const amenityMarkers = computed(() => {
  const code = activeAmenityCode.value

  return code ? getSchemeAmenityMarkers(activeFloor.value, amenityTypes.value, code) : []
})

const searchOptions = computed((): UiSearchOption[] =>
  flattenSchemeUnits(allFloors.value)
    .filter(({ unit }) => unit.status !== 'coming-soon')
    .map(({ unit }) => ({
      value: unit.id,
      label: unit.name,
    })),
)

const {
  scrollerRef,
  zoom,
  zoomPercent,
  canZoomIn,
  canZoomOut,
  isPanning,
  zoomIn,
  zoomOut,
  resetZoom,
  centerMap,
  zoomToUnit,
} = useSchemeMapZoom(activeFloor, { getInset: mapInset })

/**
 * Живой регион объявляет масштаб, когда изменение закончилось: при жесте двумя
 * пальцами `zoomPercent` меняется каждый кадр, и чтец не успевает за ним.
 */
const announcedZoom = ref(zoomPercent.value)
let announceTimer: ReturnType<typeof setTimeout> | undefined

watch(zoomPercent, (value) => {
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => {
    announcedZoom.value = value
  }, 400)
})

/**
 * Часть схемы, которую закрывает попап арендатора: он висит над верхним краем схемы,
 * поэтому выбранное помещение центрируем в оставшейся нижней части.
 */
function mapInset(): SchemeZoomInset {
  const empty: SchemeZoomInset = { top: 0, bottom: 0 }
  const scroller = scrollerRef.value
  const popup = document.querySelector<HTMLElement>('[data-scheme-popup]')
  if (!scroller || !popup) {
    return empty
  }

  const map = scroller.getBoundingClientRect()
  const card = popup.getBoundingClientRect()
  const overlap = Math.min(card.bottom, map.bottom) - Math.max(card.top, map.top)
  if (overlap <= 0) {
    return empty
  }

  return { top: Math.min(overlap, map.height / 2), bottom: 0 }
}

function focusPopup(): void {
  if (!import.meta.client) {
    return
  }

  document.querySelector<HTMLElement>('[data-scheme-popup]')?.focus({ preventScroll: true })
}

/** Выбор помещения: подписи на плане мелкие, поэтому приближаемся к контуру. */
function selectUnit(unit: SchemeUnit): void {
  selectedUnitId.value = unit.id
  void nextTick(() => {
    zoomToUnit(unit.bbox)
    focusPopup()
  })
}

function closeUnit(): void {
  const previousId = selectedUnitId.value
  selectedUnitId.value = null

  if (!previousId) {
    return
  }

  void nextTick(() => {
    scrollerRef.value
      ?.querySelector<HTMLElement>(`[data-unit="${previousId}"]`)
      ?.focus({ preventScroll: true })
  })
}

function focusUnit(unitId: string): void {
  const match = flattenSchemeUnits(allFloors.value).find(({ unit }) => unit.id === unitId)
  if (match) {
    revealUnit(match)
  }
}

function onFloorSelect(floorId: string): void {
  if (activeFloorId.value === floorId) {
    return
  }

  activeFloorId.value = floorId
  selectedUnitId.value = null
  selectedAmenityId.value = null
  resetZoom(false)
}

/** Точка удобства выбирается как помещение: повторный клик снимает подсветку. */
function onAmenitySelect(marker: SchemeAmenityMarker): void {
  selectedAmenityId.value = selectedAmenityId.value === marker.id ? null : marker.id
}

function onAmenityCodeSelect(code: SchemeAmenityCode): void {
  if (activeAmenityCode.value === code) {
    return
  }

  amenityCode.value = code
  selectedAmenityId.value = null
}

function onSearchSelect(option: UiSearchOption): void {
  focusUnit(option.value)
}

function onDocumentClick(event: MouseEvent): void {
  if (!selectedUnitId.value && !selectedAmenityId.value) {
    return
  }

  /**
   * `composedPath` помнит исходных предков даже после перерисовки: подсказка поиска
   * удаляется из DOM ещё до того, как клик дойдёт до документа.
   */
  const onSchemeControl = event
    .composedPath()
    .some((node) => node instanceof Element && node.matches(SCHEME_CONTROL_SELECTOR))

  if (onSchemeControl) {
    return
  }

  selectedAmenityId.value = null

  if (selectedUnitId.value) {
    closeUnit()
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') {
    return
  }

  selectedAmenityId.value = null

  if (selectedUnitId.value) {
    closeUnit()
  }
}

/** Режим схемы, в котором лежит этаж: зоны паркинга открываются на своём режиме. */
function modeOfFloor(floorId: string): SchemeMode {
  return props.content.parkingFloors.some((floor) => floor.id === floorId) ? 'parking' : 'mall'
}

/**
 * Открывает найденное помещение. Смена режима сбрасывает этаж и выделение
 * (`watch(mode)`), поэтому в этом случае этаж ставим после наблюдателя.
 */
function revealUnit(match: { floorId: string; unit: SchemeUnit }): void {
  const apply = (): void => {
    activeFloorId.value = match.floorId
    selectUnit(match.unit)
  }
  const targetMode = modeOfFloor(match.floorId)

  if (mode.value === targetMode) {
    apply()
    return
  }

  mode.value = targetMode
  void nextTick(apply)
}

function applyTenantFromQuery(): void {
  const raw = route.query.tenant
  const tenantId = typeof raw === 'string' ? raw : Array.isArray(raw) ? raw[0] : ''
  if (!tenantId || appliedTenantQuery.value === tenantId) {
    return
  }

  const match = findSchemeUnitByTenant(
    [...props.content.mallFloors, ...props.content.parkingFloors],
    tenantId,
    tenantIndex.value,
  )
  if (!match) {
    return
  }

  if (selectedUnitId.value && selectedUnitId.value !== match.unit.id) {
    return
  }

  appliedTenantQuery.value = tenantId
  revealUnit(match)
}

watch(mode, (next) => {
  activeFloorId.value =
    next === 'mall'
      ? props.content.defaultMallFloorId
      : props.content.defaultParkingFloorId
  selectedUnitId.value = null
  selectedAmenityId.value = null
  // Ряды чипов у режимов разные: фильтр удобств сбрасывается в выключенный.
  amenityCode.value = null
  query.value = ''
  resetZoom(false)
})

watch(() => route.query.tenant, applyTenantFromQuery, { immediate: true })

// Каталог арендаторов приходит из API уже после первого кадра: ссылка на схему
// должна открыться, как только данные загрузились.
watch(tenantIndex, applyTenantFromQuery)

onMounted(() => {
  centerMap()
  document.addEventListener('click', onDocumentClick)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  clearTimeout(announceTimer)
  document.removeEventListener('click', onDocumentClick)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <section :class="$style.root" aria-labelledby="scheme-title">
    <div :class="$style.top">
      <h1 id="scheme-title" :class="$style.title">{{ content.title }}</h1>

      <div :class="$style.toolbar">
        <div :class="$style.search" data-scheme-search>
          <UiSearch
            v-model="query"
            :label="content.searchPlaceholder"
            :placeholder="content.searchPlaceholder"
            :options="searchOptions"
            @select="onSearchSelect"
          />
        </div>

        <div :class="$style.modes" role="group" aria-label="Тип схемы">
          <UiTab
            v-for="item in content.modes"
            :key="item.id"
            :selected="mode === item.id"
            @click="mode = item.id"
          >
            {{ item.label }}
          </UiTab>
        </div>
      </div>
    </div>

    <div :class="$style.mapBlock">
      <div :class="$style.mapWrap">
        <div
          ref="scrollerRef"
          :class="$style.mapScroll"
          :style="{ aspectRatio: `${activeFloor.width} / ${activeFloor.height}` }"
          :data-zoomed="zoom > 1 ? 'true' : undefined"
          :data-zoomed-out="zoom < 1 ? 'true' : undefined"
          :data-panning="isPanning ? 'true' : undefined"
          tabindex="0"
          role="region"
          aria-label="Схема этажа. Прокрутите схему, приблизьте двумя пальцами или кнопками"
        >
          <SchemeMap
            :floor="activeFloor"
            :highlighted-unit-id="selectedUnitId"
            :amenities="amenityMarkers"
            :selected-amenity-id="selectedAmenityId"
            :zoom="zoom"
            @select-unit="selectUnit"
            @select-amenity="onAmenitySelect"
          />
        </div>

        <div :class="$style.zoom" role="group" aria-label="Масштаб схемы" data-scheme-zoom>
          <button
            type="button"
            :class="$style.zoomButton"
            :disabled="!canZoomIn"
            aria-label="Увеличить масштаб"
            @click="zoomIn()"
          >
            <UIcon name="local:plus" :class="$style.zoomIcon" aria-hidden="true" />
          </button>
          <button
            type="button"
            :class="$style.zoomButton"
            :disabled="!canZoomOut"
            aria-label="Уменьшить масштаб"
            @click="zoomOut()"
          >
            <UIcon name="local:minus" :class="$style.zoomIcon" aria-hidden="true" />
          </button>
        </div>

        <div
          :class="$style.floors"
          role="group"
          :aria-label="mode === 'mall' ? 'Этажи ТРЦ' : 'Этажи парковки'"
        >
          <button
            v-for="floor in floors"
            :key="floor.id"
            type="button"
            :class="$style.floor"
            :aria-pressed="activeFloorId === floor.id"
            :data-active="activeFloorId === floor.id ? 'true' : undefined"
            @click="onFloorSelect(floor.id)"
          >
            {{ floor.label }}
          </button>
        </div>
      </div>

      <p :class="$style.zoomStatus" role="status">Масштаб {{ announcedZoom }}%</p>

      <SchemeUnitPopup
        v-if="selectedUnitInfo"
        data-scheme-popup
        :unit="selectedUnitInfo"
        @close="closeUnit"
      />

      <div
        v-if="amenityTypes.length"
        :class="$style.amenities"
        role="group"
        aria-label="Удобства на схеме"
      >
        <UiTab
          v-for="type in amenityTypes"
          :key="type.code"
          :selected="activeAmenityCode === type.code"
          :icon="type.icon"
          @click="onAmenityCodeSelect(type.code)"
        >
          {{ type.label }}
        </UiTab>
      </div>
    </div>
  </section>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  @include fs-stack(var(--fs-space-5));
  min-width: 0;
}

.top {
  @include fs-stack(var(--fs-space-3));
  min-width: 0;
}

.title {
  @include fs-h1;
  margin: 0;
}

.toolbar {
  @include fs-stack(var(--fs-space-3));
  min-width: 0;

  @include from-desktop {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.search {
  width: 100%;

  @include from-desktop {
    flex: 0 1 rem(440);
    max-width: rem(440);
  }
}

.modes {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  align-items: center;
  min-width: 0;
}

.mapBlock {
  position: relative;
  @include fs-stack(rem(26));
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.amenities {
  display: flex;
  gap: rem(8);
  min-width: 0;
  padding-bottom: rem(2);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  /* Автоотступы центрируют ряд, пока чипы влезают, и не срезают край при прокрутке. */
  > * {
    flex-shrink: 0;

    &:first-child {
      margin-inline-start: auto;
    }

    &:last-child {
      margin-inline-end: auto;
    }
  }
}

.mapWrap {
  position: relative;
  width: 100%;
  min-width: 0;
  height: rem(500);
  border-radius: rem(32);
  background-color: var(--fs-color-scheme-bg);
  overflow: clip;

  @include from-desktop {
    height: auto;
    border-radius: 0;
    overflow: visible;
  }
}

.mapScroll {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  /* Жест двумя пальцами обрабатывает схема, а не браузер: он масштабирует подложку. */
  touch-action: pan-x pan-y;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @include from-desktop {
    display: block;
    height: auto;
    overscroll-behavior: auto;
  }

  /* Масштаб ниже 100%: схема меньше области — держим её по центру, а не в углу. */
  &[data-zoomed-out='true'] {
    display: flex;
    align-items: center;
    justify-content: safe center;
  }

  &[data-zoomed='true'] {
    cursor: grab;
    overscroll-behavior: contain;
  }

  &[data-panning='true'] {
    cursor: grabbing;
    user-select: none;

    * {
      cursor: grabbing;
    }
  }
}

.floors {
  position: absolute;
  top: 50%;
  right: 0;
  z-index: z('default');
  @include fs-stack(rem(4));
  transform: translateY(-50%);

  @include from-desktop {
    right: rem(16);
  }
}

.floor {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: rem(2) solid var(--fs-color-white);
  border-radius: 50%;
  @include fs-text-md;
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);
  cursor: pointer;
  appearance: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;

  @include from-desktop {
    width: rem(58);
    height: rem(58);
  }

  &[data-active='true'] {
    color: var(--fs-color-white);
    background-color: var(--fs-color-black);
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

/* Зеркально блоку этажей: слева по центру схемы, внутри её границ. */
.zoom {
  position: absolute;
  top: 50%;
  left: 0;
  z-index: z('default');
  display: flex;
  flex-direction: column;
  gap: rem(4);
  padding: rem(4);
  border-radius: var(--fs-radius-pill);
  background-color: var(--fs-color-white);
  box-shadow: 0 rem(2) rem(12) color-mix(in srgb, var(--fs-color-black) 12%, transparent);
  transform: translateY(-50%);

  @include from-desktop {
    left: rem(16);
  }
}

.zoomButton {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  @include fs-text-sm;
  color: var(--fs-color-black);
  background-color: transparent;
  cursor: pointer;
  appearance: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;

  &:disabled {
    color: var(--fs-color-gray);
    cursor: default;
  }

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (hover: hover) {
    &:not(:disabled):hover {
      background-color: var(--fs-color-light);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.zoomIcon {
  width: rem(20);
  height: rem(20);

  @include from-desktop {
    width: rem(24);
    height: rem(24);
  }
}

.zoomStatus {
  @include fs-visually-hidden;
}
</style>

<script setup lang="ts">
import type { DirectionsPlace } from '#shared/types/directions'
import { getYandexRouteHref } from '#shared/utils/yandexRouteHref'
import type { YandexMapSettings } from 'vue-yandex-maps'
import {
  YandexMap,
  YandexMapControls,
  YandexMapDefaultFeaturesLayer,
  YandexMapDefaultMarker,
  YandexMapDefaultSchemeLayer,
  YandexMapGeolocationControl,
  YandexMapZoomControl,
} from 'vue-yandex-maps'

const props = defineProps<{
  place: DirectionsPlace
}>()

const mapSettings = computed<YandexMapSettings>(() => ({
  location: {
    center: props.place.coordinates,
    zoom: 15,
  },
  behaviors: ['drag', 'pinchZoom', 'dblClick', 'magnifier', 'oneFingerZoom'],
}))

const markerSettings = computed(() => ({
  coordinates: props.place.coordinates,
  title: props.place.title,
  subtitle: props.place.address,
}))

/**
 * Маршрут строим на стороне Яндекс.Карт, а не панелью JS API: маршрутизация там
 * отдельный продукт, и ключ одной карты отвечает «Route requests is not allowed».
 */
const routeHref = computed(() => getYandexRouteHref(props.place))
</script>

<template>
  <div :class="$style.root">
    <YandexMap
      :settings="mapSettings"
      width="100%"
      height="100%"
    >
      <YandexMapDefaultSchemeLayer />
      <YandexMapDefaultFeaturesLayer />
      <YandexMapDefaultMarker :settings="markerSettings" />

      <YandexMapControls :settings="{ position: 'right' }">
        <YandexMapZoomControl />
        <YandexMapGeolocationControl />
      </YandexMapControls>
    </YandexMap>

    <a
      :class="$style.routeLink"
      :href="routeHref"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="`Построить маршрут до ${place.title} в Яндекс Картах`"
    >
      Маршрут
    </a>
  </div>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  width: 100%;
  height: 100%;
}

/* Своя ссылка вместо контрола Яндекса: у того текст вёрстан под иконку и без паддингов. */
.routeLink {
  @include fs-text-sm;
  position: absolute;
  top: rem(12);
  right: rem(12);
  z-index: 1;
  padding: rem(8) rem(16);
  border-radius: rem(12);
  color: var(--fs-color-black);
  text-decoration: none;
  background-color: var(--fs-color-white);
  box-shadow: 0 #{rem(4)} #{rem(16)} rgb(1 1 1 / 12%);

  &:focus-visible {
    @include fs-focus-outline;
  }
}
</style>

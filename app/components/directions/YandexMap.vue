<script setup lang="ts">
import type { DirectionsPlace } from '#shared/types/directions'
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

const mapSettings = computed(() => ({
  location: {
    center: props.place.coordinates,
    zoom: 15,
  },
}))

const markerSettings = computed(() => ({
  coordinates: props.place.coordinates,
  title: props.place.title,
  subtitle: props.place.address,
}))

/**
 * Маршрут строим на стороне Яндекс.Карт, а не панелью JS API: маршрутизация там
 * отдельный продукт, и ключ одной карты отвечает «Route requests is not allowed».
 * Точка назначения уже в ссылке — пользователю остаётся указать, откуда он едет.
 *
 * `rtext` берём адресом, а не координатами: по координате Карты подписывают конец
 * маршрута обратным геокодированием («3-й микрорайон»), по адресу — домом.
 */
const routeHref = computed(() => {
  const destination = props.place.address.trim() || props.place.coordinates.join(',')
  return `https://yandex.ru/maps/?rtext=~${encodeURIComponent(destination)}&rtt=auto`
})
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

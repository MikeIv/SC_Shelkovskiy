<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { LayoutMenuImageKey } from '#shared/types/layout'

const DESKTOP_MQ = '(min-width: 1280px)'
/** Кадр меню — круг до 338 px; просим у ipx двойную ширину. */
const MENU_MEDIA_WIDTH = 676

const props = defineProps<{
  open: boolean
  anchor: HTMLElement | null
  hoursOpen?: boolean
  hoursLabel?: string
}>()

const emit = defineEmits<{
  close: []
  'toggle-hours': []
  search: []
}>()

const contactsTitleId = useId()
const panelRef = ref<HTMLElement | null>(null)
const closeBtnRef = ref<HTMLButtonElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
/** Тёмная поверхность страницы (`header[data-surface=white]`): тень в multiply. */
const shadowMultiply = ref(false)
const shadowHeight = ref(0)
let shadowObserver: ResizeObserver | null = null
const shadowStyle = computed<CSSProperties>(() => ({
  ...panelStyle.value,
  ...(shadowHeight.value
    ? { height: `${shadowHeight.value}px` }
    : { visibility: 'hidden' }),
}))
/** Клип-контейнер живёт дольше панели: leave-анимация должна доиграть под клипом. */
const clipVisible = ref(false)
/** Desktop — dropdown, не модалка: без aria-modal и без focus trap. */
const isDesktopMenu = ref(false)

/** Запрошенный пункт vs показанный кадр (`load` + `naturalWidth`). */
const activePrimaryIndex = ref<number | null>(null)
const visiblePrimaryIndex = ref<number | null>(null)
const loadedPrimary = ref<boolean[]>(siteNavItems.map(() => false))

function markPrimaryMediaReady(index: number) {
  if (loadedPrimary.value[index]) {
    return
  }

  loadedPrimary.value[index] = true

  if (activePrimaryIndex.value === index) {
    visiblePrimaryIndex.value = index
  }
}

function tryMarkPrimaryMedia(index: number, el: unknown) {
  if (!(el instanceof HTMLImageElement) || !el.complete || el.naturalWidth === 0) {
    return
  }

  markPrimaryMediaReady(index)
}

function setActivePrimary(index: number) {
  activePrimaryIndex.value = index
  if (loadedPrimary.value[index]) {
    visiblePrimaryIndex.value = index
  }
}

function resetActivePrimary() {
  activePrimaryIndex.value = null
  visiblePrimaryIndex.value = null
}

function resetPrimaryMedia() {
  resetActivePrimary()
  loadedPrimary.value.fill(false)
}

const { setScrollLock } = useScrollLock()

useDialogFocus({
  open: () => props.open,
  container: panelRef,
  initialFocus: closeBtnRef,
  trap: () => !isDesktopMenu.value,
})

const mobileSecondary = [
  ...menuNavSecondary,
  { label: 'Контакты', to: '/contacts' },
] as const

const layout = useLayoutStore()
const mediaSrc = useMediaSrc()
const addressLine = computed(() => layout.contacts.address)

/** Фолбэк на файлы фронта уже подставлен в `layout.menuImages` (`resolveLayoutView`). */
const defaultMediaSrc = computed(() => mediaSrc(layout.menuImages.default, MENU_MEDIA_WIDTH))

function itemMediaSrc(key: LayoutMenuImageKey) {
  return mediaSrc(layout.menuImages[key], MENU_MEDIA_WIDTH)
}

function isDesktopViewport(): boolean {
  return window.matchMedia(DESKTOP_MQ).matches
}

function syncDesktopMenu(): void {
  if (!import.meta.client) {
    return
  }

  isDesktopMenu.value = isDesktopViewport()
}

function close(): void {
  emit('close')
}

function onMenuLeft(): void {
  clipVisible.value = false
  bindShadowBox(false)
}

function syncShadowBox(): void {
  shadowHeight.value = panelRef.value?.offsetHeight ?? 0
}

function bindShadowBox(bind: boolean): void {
  shadowObserver?.disconnect()
  shadowObserver = null

  if (!bind || !panelRef.value || typeof ResizeObserver === 'undefined') {
    if (!bind) {
      shadowHeight.value = 0
    }
    return
  }

  syncShadowBox()
  shadowObserver = new ResizeObserver(syncShadowBox)
  shadowObserver.observe(panelRef.value)
}

function updatePosition(): void {
  if (!import.meta.client) {
    return
  }

  syncDesktopMenu()

  if (!props.anchor || !isDesktopMenu.value) {
    panelStyle.value = {}
    return
  }

  const rect = props.anchor.getBoundingClientRect()
  const header = props.anchor.closest('header')
  // Не pinned — панель перекрывает nav-ряд шапки: верх вплотную к низу бара.
  // Pinned — ряд уже свёрнут, панель остаётся dropdown с отступом 16px.
  const pinned = header?.hasAttribute('data-pinned') ?? false
  // data-surface не сбрасывается при pin: это тон страницы, не цвет текста шапки.
  shadowMultiply.value = header?.getAttribute('data-surface') === 'white'
  const top = Math.round(rect.bottom + (pinned ? 16 : 0))
  panelStyle.value = {
    top: `${top}px`,
    '--fs-menu-panel-top': `${top}px`,
  }
}

function onDocumentPointerDown(event: Event): void {
  const target = event.target
  if (!(target instanceof Node)) {
    return
  }

  if (panelRef.value?.contains(target) || props.anchor?.contains(target)) {
    return
  }

  // На mobile меню на весь экран — закрытие только крестиком / Esc.
  if (!isDesktopMenu.value) {
    return
  }

  close()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') {
    return
  }

  event.preventDefault()

  // Сначала закрываем часы, затем меню.
  if (props.hoursOpen) {
    emit('toggle-hours')
    return
  }

  close()
}

function bindListeners(bind: boolean): void {
  if (!import.meta.client) {
    return
  }

  if (bind) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    document.addEventListener('keydown', onKeydown)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return
  }

  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
}

watch(
  () => [props.open, props.anchor] as const,
  async ([isOpen]) => {
    if (!import.meta.client) {
      return
    }

    bindListeners(false)
    setScrollLock(false)

    if (!isOpen) {
      resetPrimaryMedia()
      return
    }

    clipVisible.value = true

    // updatePosition → syncDesktopMenu (desktop dropdown vs mobile modal).
    updatePosition()
    bindListeners(true)
    // Прокрутка страницы блокируется на всех брейкпоинтах: desktop-панель — dropdown,
    // но уехавший под неподвижной прозрачной шапкой контент читается как дефект.
    setScrollLock(true)
    await nextTick()
    updatePosition()
    bindShadowBox(true)
  },
  // Lazy-компонент монтируется уже с open=true — без immediate первый кадр без позиции.
  { immediate: true },
)

watch(isDesktopMenu, (desktop) => {
  if (!desktop) {
    resetPrimaryMedia()
  }
})

onMounted(() => {
  syncDesktopMenu()
})

onBeforeUnmount(() => {
  bindListeners(false)
  bindShadowBox(false)
  setScrollLock(false)
})
</script>

<template>
  <!--
    Пустой Teleport на сервере даёт в body лишние анкоры и ломает гидратацию
    (Vue: «Hydration children mismatch on body»). Пока меню не открывали, в разметке
    телепорта нет — он появляется вместе с клипом и живёт до конца leave-анимации.
  -->
  <Teleport v-if="clipVisible" to="body">
    <LayoutPopupBackdrop v-if="open" :class="$style.backdrop" @close="close" />
    <div
      v-if="clipVisible && shadowMultiply && isDesktopMenu"
      :class="$style.shadow"
      :style="shadowStyle"
      aria-hidden="true"
    />
    <div
      v-if="clipVisible"
      :class="$style.panelClip"
      :style="panelStyle"
      :data-shadow="shadowMultiply ? 'multiply' : undefined"
    >
      <Transition
        appear
        :enter-active-class="$style.dropEnterActive"
        :enter-from-class="$style.dropEnterFrom"
        :leave-active-class="$style.dropLeaveActive"
        :leave-to-class="$style.dropLeaveTo"
        @after-leave="onMenuLeft"
      >
        <div
          v-if="open"
          ref="panelRef"
          :class="[$style.panel, hoursOpen && $style.panelHoursOpen]"
          role="dialog"
          :aria-modal="isDesktopMenu ? 'false' : 'true'"
          aria-label="Меню"
          @mouseleave="resetActivePrimary"
        >
          <div :class="$style.chrome">
            <div :class="$style.bar">
              <button
                :class="$style.iconBtn"
                type="button"
                aria-label="Поиск"
                @click="emit('search')"
              >
                <UIcon name="local:search" :class="$style.barIcon" aria-hidden="true" />
              </button>

              <NuxtLink
                :class="$style.brand"
                to="/"
                aria-label="Щёлковский"
                @click="close"
              >
                <UiLogo :class="$style.logo" variant="black" aria-hidden="true" />
              </NuxtLink>

              <div :class="$style.barEnd">
                <NuxtLink
                  :class="$style.iconBtn"
                  to="/map"
                  aria-label="Схема"
                  @click="close"
                >
                  <UIcon name="local:map" :class="$style.barIcon" aria-hidden="true" />
                </NuxtLink>
                <button
                  ref="closeBtnRef"
                  :class="$style.iconBtn"
                  type="button"
                  aria-label="Закрыть меню"
                  @click="close"
                >
                  <UIcon name="local:cross" :class="$style.barIcon" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div :class="$style.chromeBody">
              <div :class="$style.quick">
                <NuxtLink :class="$style.quickLink" to="/map" @click="close">
                  <UIcon name="local:map" :class="$style.quickIcon" aria-hidden="true" />
                  Схема
                </NuxtLink>
                <NuxtLink :class="$style.quickLink" to="/directions" @click="close">
                  <UIcon name="local:car" :class="$style.quickIcon" aria-hidden="true" />
                  Как добраться
                </NuxtLink>
              </div>

              <button
                :class="$style.hours"
                type="button"
                aria-haspopup="dialog"
                :aria-expanded="hoursOpen || undefined"
                @click="emit('toggle-hours')"
              >
                <span>{{ hoursLabel }}</span>
                <UIcon name="local:arrow-down" :class="$style.hoursIcon" aria-hidden="true" />
              </button>

              <LayoutHoursPanel
                v-if="hoursOpen"
                :class="$style.hoursPanel"
                variant="embedded"
              />
            </div>
          </div>

          <div
            v-if="hoursOpen"
            :class="$style.hoursOverlay"
            aria-hidden="true"
            @click="emit('toggle-hours')"
          />

          <div :class="$style.lead">
            <nav :class="$style.primary" aria-label="Разделы">
              <ul :class="$style.linkList">
                <li
                  v-for="(item, index) in siteNavItems"
                  :key="item.to"
                >
                  <NuxtLink
                    :class="[$style.link, $style.linkPrimary, $style.linkUnderline]"
                    :to="item.to"
                    :active-class="$style.linkActive"
                    @mouseenter="setActivePrimary(index)"
                    @focus="setActivePrimary(index)"
                    @click="close"
                  >
                    {{ item.label }}
                  </NuxtLink>
                </li>
              </ul>
            </nav>

            <div :class="$style.divider" aria-hidden="true" />

            <div
              v-if="isDesktopMenu"
              :class="$style.media"
              aria-hidden="true"
            >
              <img
                :class="[$style.mediaImg, $style.mediaImgBase]"
                :src="defaultMediaSrc"
                alt=""
                width="338"
                height="350"
                decoding="async"
              >
              <img
                v-for="(item, index) in siteNavItems"
                :key="`${item.to}-media`"
                :ref="(el) => tryMarkPrimaryMedia(index, el)"
                :class="[
                  $style.mediaImg,
                  visiblePrimaryIndex === index && $style.mediaImgVisible,
                ]"
                :src="itemMediaSrc(item.menuImageKey)"
                alt=""
                width="338"
                height="350"
                loading="eager"
                decoding="async"
                @load="tryMarkPrimaryMedia(index, $event.target)"
              >
            </div>
          </div>

          <nav :class="$style.secondary" aria-label="О центре">
            <ul :class="$style.linkList">
              <li
                v-for="item in mobileSecondary"
                :key="item.to"
                :class="$style.secondaryItem"
              >
                <NuxtLink
                  :class="[$style.link, $style.linkSecondary, $style.linkUnderline]"
                  :to="item.to"
                  :active-class="$style.linkActive"
                  @click="close"
                >
                  {{ item.label }}
                </NuxtLink>
              </li>
            </ul>
          </nav>

          <div :class="$style.divider" aria-hidden="true" />

          <section :class="$style.contacts" :aria-labelledby="contactsTitleId">
            <NuxtLink
              :id="contactsTitleId"
              :class="[$style.link, $style.linkUnderline, $style.contactsTitle]"
              to="/contacts"
              :active-class="$style.linkActive"
              @click="close"
            >
              Контакты
            </NuxtLink>
            <div :class="$style.contactsBody">
              <p :class="$style.address">
                <span :class="$style.addressMobile">{{ addressLine }}</span>
                <span :class="$style.addressDesk">
                  <template v-if="addressLine === footerContacts.address">
                    Москва,<br>
                    Щёлковское шоссе, 75
                  </template>
                  <template v-else>
                    {{ addressLine }}
                  </template>
                </span>
              </p>
              <a :class="$style.contactLink" :href="layout.contacts.phoneHref">
                {{ layout.contacts.phone }}
              </a>
              <a :class="$style.contactLink" :href="layout.contacts.emailHref">
                {{ layout.contacts.email }}
              </a>
              <ul :class="$style.socialList">
                <li v-for="item in layout.socials" :key="item.href">
                  <LayoutSocialLink :item="item" />
                </li>
              </ul>
            </div>
          </section>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style module lang="scss">
@use 'tools' as *;

$menu-media-ease: cubic-bezier(0.33, 1, 0.18, 1);
$menu-media-duration: 0.55s;
$menu-panel-top: var(--fs-menu-panel-top, var(--fs-menu-header-offset, #{rem(80)}));
$menu-panel-bottom-gap: rem(24);

.backdrop {
  display: none;

  @include from-tablet {
    top: var(--fs-menu-header-offset, #{rem(80)});
    display: block;
    background-color: color-mix(in srgb, var(--fs-color-black) 55%, transparent);
  }

  @include from-desktop {
    display: none;
  }
}

.panelClip {
  display: contents;

  @include from-desktop {
    position: fixed;
    top: $menu-panel-top;
    right: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
    left: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
    z-index: z('dropdown-panel');
    display: block;
    clip-path: inset(0 #{rem(-48)} #{rem(-64)} #{rem(-48)});
  }
}

.shadow {
  display: none;

  @include from-desktop {
    position: fixed;
    top: $menu-panel-top;
    right: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
    left: max(
      var(--fs-grid-margin),
      calc((100% - var(--fs-grid-content-max)) / 2)
    );
    z-index: z('dropdown-panel');
    display: block;
    border-radius: var(--fs-radius-4xl);
    box-shadow: 0 rem(12) rem(30) rgb(172 172 172 / 35%);
    mix-blend-mode: multiply;
    pointer-events: none;
    clip-path: inset(0 #{rem(-48)} #{rem(-64)} #{rem(-48)});

    &:has(+ .panelClip .dropEnterFrom),
    &:has(+ .panelClip .dropLeaveTo) {
      transform: translateY(-100%);
    }

    &:has(+ .panelClip .dropEnterActive) {
      transition: transform 0.5s $menu-media-ease;
    }

    &:has(+ .panelClip .dropLeaveActive) {
      transition: transform 0.3s ease;
    }

    @media (prefers-reduced-motion: reduce) {
      &,
      &:has(+ .panelClip .dropEnterActive),
      &:has(+ .panelClip .dropLeaveActive) {
        transition: none;
      }
    }
  }
}

.dropEnterActive {
  @include from-desktop {
    transition: transform 0.5s $menu-media-ease;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.dropEnterFrom {
  @include from-desktop {
    transform: translateY(-100%);
  }
}

.dropLeaveActive {
  @include from-desktop {
    pointer-events: none;
    transition: transform 0.3s ease;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.dropLeaveTo {
  @include from-desktop {
    transform: translateY(-100%);
  }
}

.panel {
  position: fixed;
  inset: 0;
  z-index: z('dropdown-panel');
  @include fs-stack(0);
  max-height: none;
  padding: 0;
  border-radius: 0;
  color: var(--fs-color-black);
  background-color: var(--fs-color-white);
  box-shadow: none;
  overflow: auto;
  @include from-tablet {
    inset: auto;
    top: var(--fs-menu-header-offset, #{rem(80)});
    right: 0;
    bottom: 0;
    width: rem(375);
  }

  @include from-desktop {
    position: relative;
    inset: auto;
    display: grid;
    grid-template-columns:
      minmax(0, 1fr) minmax(#{rem(200)}, #{rem(338)}) minmax(0, 1fr)
      #{rem(306)};
    gap: clamp(#{rem(24)}, 2.5vw, #{rem(48)});
    align-items: start;
    width: 100%;
    max-width: 100%;
    max-height: calc(100vh - #{$menu-panel-top} - #{$menu-panel-bottom-gap});
    padding: rem(80) clamp(#{rem(24)}, 2.5vw, #{rem(48)});
    border-radius: var(--fs-radius-4xl);
    box-shadow: 0 rem(12) rem(30) rgb(172 172 172 / 35%);
    overflow: auto;

    .panelClip[data-shadow='multiply'] & {
      box-shadow: none;
    }
  }
}

.panelHoursOpen {
  overflow: hidden;

  .chrome {
    flex-shrink: 0;
    max-height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .primary,
  .secondary,
  .contacts,
  .media,
  .lead,
  .divider {
    pointer-events: none;
  }
}

.chrome {
  position: relative;
  z-index: 2;
  @include fs-stack();
  padding-top: rem(20);
  padding-bottom: var(--fs-space-4);
  background-color: var(--fs-color-light);
  border-end-start-radius: var(--fs-radius-3xl);
  border-end-end-radius: var(--fs-radius-3xl);
  @include from-tablet {
    padding-top: var(--fs-space-4);
  }

  @include from-desktop {
    display: none;
  }
}

.hoursOverlay {
  position: absolute;
  inset: 0;
  z-index: 1;
  background-color: color-mix(in srgb, var(--fs-color-black) 55%, transparent);
  cursor: pointer;

  @include from-desktop {
    display: none;
  }
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--fs-space-2);
  padding-inline: var(--fs-grid-margin);

  @include from-tablet {
    display: none;
  }
}

.barEnd {
  display: flex;
  flex-shrink: 0;
  gap: var(--fs-space-1);
  align-items: center;
}

.iconBtn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: rem(44);
  height: rem(44);
  margin: 0;
  padding: 0;
  border: 0;
  color: inherit;
  text-decoration: none;
  background: none;
  cursor: pointer;
  appearance: none;

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.barIcon,
.quickIcon {
  display: block;
  flex-shrink: 0;
  width: rem(24);
  height: rem(24);
}

.brand {
  flex-shrink: 0;
  color: inherit;
  text-decoration: none;

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.logo {
  width: rem(161);
}

.chromeBody {
  @include fs-stack();
  padding-inline: var(--fs-grid-margin);
}

.quick {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--fs-space-2);
  align-items: center;
}

.quickLink {
  display: inline-flex;
  gap: rem(12);
  align-items: center;
  @include fs-text;
  color: inherit;
  text-decoration: none;

  &:focus-visible {
    @include fs-focus-outline;
  }
}

.hours {
  display: flex;
  gap: var(--fs-space-1);
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 0;
  padding: rem(10) 0;
  border: 0;
  @include fs-text;
  color: inherit;
  background: none;
  cursor: pointer;
  appearance: none;

  &:focus-visible {
    @include fs-focus-outline;
  }

  &[aria-expanded='true'] .hoursIcon {
    transform: rotate(180deg);
  }
}

.hoursIcon {
  display: block;
  flex-shrink: 0;
  width: rem(24);
  height: rem(24);
  transition: transform 0.2s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.hoursPanel {
  width: 100%;
}

.lead {
  @include from-desktop {
    display: contents;
  }
}

.primary,
.secondary,
.contacts {
  min-width: 0;
}

.primary {
  padding: var(--fs-space-4) var(--fs-grid-margin) 0;

  @include from-desktop {
    flex-shrink: 1;
    min-width: 0;
    padding: 0;
  }
}

.secondary {
  padding: var(--fs-space-4) var(--fs-grid-margin) 0;

  @include from-desktop {
    flex-shrink: 1;
    min-width: 0;
    padding: 0;
  }
}

.divider {
  width: 100%;
  height: 0;
  margin-top: var(--fs-space-4);
  border: 0;
  border-top: rem(2) solid var(--fs-color-light);

  @include from-desktop {
    display: none;
  }
}

.linkList {
  @include fs-stack(rem(4));
  margin: 0;
  padding: 0;
  list-style: none;

  .secondary & {
    gap: var(--fs-space-2);
  }

  @include from-desktop {
    gap: rem(4);

    .secondary & {
      gap: rem(4);
    }
  }
}

.secondaryItem {
  &:last-child {
    @include from-desktop {
      display: none;
    }
  }
}

.link {
  display: inline-flex;
  align-items: center;
  color: inherit;
  text-decoration: none;
  transition: border-color 0.2s ease;

  &:focus-visible {
    @include fs-focus-outline;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.linkUnderline {
  border-bottom: rem(2) solid transparent;

  &:focus-visible {
    border-bottom-color: var(--fs-color-black);
  }

  @media (hover: hover) {
    &:hover {
      border-bottom-color: var(--fs-color-black);
    }
  }
}

.linkPrimary {
  padding-block: rem(12) rem(4);
  @include fs-h3;

  @include from-desktop {
    padding-block: var(--fs-space-2) rem(4);
  }
}

.linkSecondary {
  @include fs-text-md;

  @include from-desktop {
    padding-block: var(--fs-space-2) rem(4);
    @include fs-h3;
  }
}

.linkActive {
  border-bottom-color: var(--fs-color-black);
}

.media {
  position: relative;
  flex-shrink: 0;
  align-self: start;
  width: clamp(#{rem(200)}, 22vw, #{rem(338)});
  aspect-ratio: 338 / 350;
  border-radius: 50%;
  overflow: hidden;

  @include from-desktop {
    justify-self: center;
    width: 100%;
    max-width: rem(338);
  }
}

.mediaImg {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity $menu-media-duration $menu-media-ease;
  object-fit: cover;
  object-position: center;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.mediaImgBase {
  z-index: 0;
  opacity: 1;
}

.mediaImgVisible {
  opacity: 1;
}

.contacts {
  @include fs-stack(rem(4));
  padding: var(--fs-space-4) var(--fs-grid-margin) var(--fs-space-5);

  @include from-desktop {
    justify-self: end;
    width: 100%;
    min-width: 0;
    max-width: rem(306);
    padding: 0;
  }
}

.contactsTitle {
  display: none;
  align-self: flex-start;
  @include fs-h3;

  @include from-desktop {
    display: inline-flex;
    padding-block: var(--fs-space-2) rem(4);
  }
}

.contactsBody {
  @include fs-stack();

  @include from-desktop {
    gap: var(--fs-space-3);
    margin-top: rem(12);
  }
}

.address,
.contactLink {
  margin: 0;
  @include fs-text;
  color: inherit;

  @include from-desktop {
    @include fs-h4;
    font-weight: 400;
  }
}

.addressMobile {
  @include from-desktop {
    display: none;
  }
}

.addressDesk {
  display: none;

  @include from-desktop {
    display: inline;
  }
}

.contactLink {
  align-self: flex-start;
  border-bottom: rem(2) solid transparent;
  text-decoration: none;
  overflow-wrap: break-word;
  transition: border-color 0.2s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    border-bottom-color: var(--fs-color-black);
    outline-offset: rem(2);
  }

  @media (hover: hover) {
    &:hover {
      text-decoration: none;
      border-bottom-color: var(--fs-color-black);
    }
  }
}

.socialList {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-2);
  margin: var(--fs-space-2) 0 0;
  padding: 0;
  list-style: none;

  @include from-desktop {
    margin-top: 0;
  }
}

</style>

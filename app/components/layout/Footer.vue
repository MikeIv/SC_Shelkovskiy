<script setup lang="ts">
import { NuxtLink } from '#components'
import { apiErrorStatus } from '#shared/api/errors'
import { firstFieldError, readFormError } from '#shared/api/formErrors'
import { isEmail } from '#shared/utils/isEmail'
import { useSubscribeNewsletter } from '~/composables/api/useSubscribeNewsletter'
import { footerNewsletterId } from '~/utils/siteFooter'
import type { FooterNavItem } from '~/utils/siteFooter'

/**
 * Состояние подписки. `done` / `rate-limit` / `error` — ответы API, остальные статусы —
 * проверка формы: поле почты и обязательное согласие.
 */
type NewsletterStatus =
  | 'idle'
  | 'need-consent'
  | 'need-email'
  | 'invalid-email'
  | 'sending'
  | 'done'
  | 'rate-limit'
  | 'error'

const layout = useLayoutStore()
const { subscribe } = useSubscribeNewsletter()
const email = ref('')
const consent = ref(false)
const honeypotUrl = ref('')
const submitting = ref(false)
const newsletterStatus = ref<NewsletterStatus>('idle')
const consentId = useId()
const consentLabelId = useId()

/** Ошибка поля: показывается под инпутом, как в остальных формах сайта. */
const emailError = computed(() => {
  if (newsletterStatus.value === 'need-email') return 'Обязательное поле'
  if (newsletterStatus.value === 'invalid-email') return 'Некорректный email'

  return ''
})

/** Строка статуса: только то, что относится к отправке, а не к полю. */
const statusMessage = computed(() => {
  switch (newsletterStatus.value) {
    case 'need-consent':
      return 'Нужно согласие на обработку персональных данных'
    case 'done':
      return 'Готово: адрес подписан на рассылку'
    case 'rate-limit':
      return 'Слишком много запросов — попробуйте позже'
    case 'error':
      return 'Не удалось подписаться, попробуйте ещё раз'
    default:
      return ''
  }
})

watch([email, consent], () => {
  if (newsletterStatus.value === 'sending') return

  newsletterStatus.value = 'idle'
})

function navTag(item: FooterNavItem) {
  if (item.href) return 'a'
  if (item.to) return NuxtLink

  return 'span'
}

function navBind(item: FooterNavItem) {
  if (item.href) {
    return {
      href: item.href,
      rel: 'noopener noreferrer',
      target: '_blank',
    }
  }

  return item.to ? { to: item.to } : {}
}

function navBindTo(to?: string) {
  return to ? { to } : {}
}

/**
 * Статус по ответу API: 429 — лимит запросов, 422 — поле формы (почта или согласие),
 * остальные сбои для подписчика неразличимы.
 */
function newsletterFailure(error: unknown): NewsletterStatus {
  const status = apiErrorStatus(error)

  if (status === 429) return 'rate-limit'

  if (status === 422) {
    const apiError = readFormError(error)

    return firstFieldError(apiError, 'consent') ? 'need-consent' : 'invalid-email'
  }

  return 'error'
}

async function onNewsletterSubmit(): Promise<void> {
  if (submitting.value) return

  if (!consent.value) {
    newsletterStatus.value = 'need-consent'
    return
  }

  const address = email.value.trim()

  if (!address) {
    newsletterStatus.value = 'need-email'
    return
  }

  if (!isEmail(address)) {
    newsletterStatus.value = 'invalid-email'
    return
  }

  const honeypot = honeypotUrl.value.trim()

  submitting.value = true
  newsletterStatus.value = 'sending'

  try {
    await subscribe({
      consent: true,
      email: address,
      ...(honeypot ? { website_url: honeypot } : {}),
    })

    newsletterStatus.value = 'done'
  } catch (error: unknown) {
    newsletterStatus.value = newsletterFailure(error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <footer :class="$style.root">
    <div :class="$style.inner">
      <div :class="$style.grid">
        <div :class="$style.brand">
          <NuxtLink :class="$style.logoLink" to="/" aria-label="Щёлковский">
            <UiLogo aria-hidden="true" />
          </NuxtLink>
          <p :class="$style.address">
            {{ layout.contacts.address }}
          </p>
        </div>

        <nav :class="[$style.nav, $style.navPrimary]" aria-label="О центре">
          <ul :class="$style.navList">
            <li v-for="item in footerNavPrimary" :key="item.label">
              <component
                :is="navTag(item)"
                :class="$style.navLink"
                v-bind="navBind(item)"
              >
                {{ item.label }}
              </component>
            </li>
          </ul>
        </nav>

        <nav :class="[$style.nav, $style.navSecondary]" aria-label="Сервисы">
          <ul :class="$style.navList">
            <li v-for="item in footerNavSecondary" :key="item.label">
              <component
                :is="navTag(item)"
                :class="$style.navLink"
                v-bind="navBind(item)"
              >
                {{ item.label }}
              </component>
            </li>
          </ul>
        </nav>

        <section
          :id="footerNewsletterId"
          :class="$style.newsletter"
          aria-labelledby="footer-newsletter-title"
        >
          <h2 id="footer-newsletter-title" :class="$style.newsletterTitle">
            Подписаться на рассылку
          </h2>
          <form
            :class="$style.newsletterForm"
            novalidate
            @submit.prevent="onNewsletterSubmit"
          >
            <!-- Хонейпот: `inert` убирает поле из фокуса и из дерева доступности, бот его заполнит. -->
            <UiHoneypot v-model="honeypotUrl" />
            <UiInput
              v-model="email"
              :class="$style.newsletterInput"
              variant="white"
              type="email"
              name="email"
              autocomplete="email"
              placeholder="Почта"
              label="Почта"
              :error="emailError"
              :disabled="submitting"
              required
            />
            <div :class="$style.consent">
              <UiCheckbox
                :id="consentId"
                v-model="consent"
                :class="$style.consentCheck"
                :aria-labelledby="consentLabelId"
              />
              <p :id="consentLabelId" :class="$style.consentText">
                <label :for="consentId">Соглашаюсь с</label>
                {{ ' ' }}
                <component
                  :is="footerContacts.privacyHref ? NuxtLink : 'span'"
                  :class="$style.consentLink"
                  v-bind="navBindTo(footerContacts.privacyHref)"
                >
                  политикой конфиденциальности
                </component>
                и
                <component
                  :is="footerContacts.privacyHref ? NuxtLink : 'span'"
                  :class="$style.consentLink"
                  v-bind="navBindTo(footerContacts.privacyHref)"
                >
                  обработки персональных данных
                </component>
              </p>
            </div>
            <p
              v-if="statusMessage"
              :class="$style.newsletterStatus"
              role="status"
              aria-live="polite"
            >
              {{ statusMessage }}
            </p>
            <UiButton
              :class="$style.newsletterBtn"
              type="submit"
              :disabled="submitting"
            >
              {{ submitting ? 'Отправка…' : 'Подписаться' }}
            </UiButton>
          </form>
        </section>

        <div :class="$style.contact">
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
      </div>

      <hr :class="$style.divider">

      <div :class="$style.bottom">
        <p :class="$style.copyright">
          {{ footerContacts.copyright }}
        </p>
        <component
          :is="footerContacts.privacyHref ? NuxtLink : 'span'"
          :class="$style.privacyLink"
          v-bind="navBindTo(footerContacts.privacyHref)"
        >
          {{ footerContacts.privacyLabel }}
        </component>
      </div>
    </div>
  </footer>
</template>

<style module lang="scss">
@use 'tools' as *;

.root {
  position: relative;
  z-index: z('default');
  margin-top: auto;
  border-top-left-radius: var(--fs-space-4);
  border-top-right-radius: var(--fs-space-4);
  color: var(--fs-color-black);
  background-color: var(--fs-color-light);

  @include from-desktop {
    border-top-left-radius: calc(var(--fs-space-6) + var(--fs-space-2));
    border-top-right-radius: calc(var(--fs-space-6) + var(--fs-space-2));
  }
}

.inner {
  --footer-pad-inline: max(
    var(--fs-grid-margin),
    calc((100% - var(--fs-grid-content-max)) / 2)
  );

  width: 100%;
  padding: var(--fs-space-6) var(--footer-pad-inline) var(--fs-space-6);

  @include from-desktop {
    padding-block: rem(80);
  }
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 172fr) minmax(0, 101fr);
  grid-template-areas:
    'brand brand'
    'nav-a nav-b'
    'newsletter newsletter'
    'contact contact';
  row-gap: var(--fs-space-6);
  column-gap: var(--fs-space-3);

  @include from-tablet {
    grid-template-columns: minmax(0, 334fr) minmax(0, 172fr) minmax(0, 101fr);
    grid-template-areas:
      'brand nav-a nav-b'
      'contact nav-a nav-b'
      'newsletter newsletter newsletter';
    row-gap: var(--fs-space-4);
  }

  @include from-desktop {
    /* Сетка 12 кол.: 3 + 3 + 2 + 4 (Figma 306 / 297 / 101 / 504 при gutter 24). */
    @include fs-grid;
    grid-template-areas:
      'brand brand brand nav-a nav-a nav-a nav-b nav-b newsletter newsletter newsletter newsletter'
      'contact contact contact nav-a nav-a nav-a nav-b nav-b newsletter newsletter newsletter newsletter';
    row-gap: var(--fs-space-5);
    align-items: start;
  }
}

.brand {
  display: flex;
  flex-direction: column;
  grid-area: brand;
  gap: var(--fs-space-2);
  min-width: 0;
}

.logoLink {
  display: inline-flex;
  width: fit-content;

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.address {
  margin: 0;
  @include fs-text-lg;
}

.navPrimary {
  grid-area: nav-a;
}

.navSecondary {
  grid-area: nav-b;
}

.navPrimary,
.navSecondary {
  min-width: 0;

  @include from-tablet {
    grid-row: 1 / 3;
    align-self: start;
  }
}

.navList {
  display: flex;
  flex-direction: column;
  gap: var(--fs-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.navLink {
  @include fs-text-lg;
  color: inherit;
  text-decoration: none;

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
      text-underline-offset: rem(2);
    }
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.contact {
  display: flex;
  flex-direction: column;
  grid-area: contact;
  gap: var(--fs-space-2);
  min-width: 0;

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.contactLink {
  @include fs-h4;
  color: inherit;
  text-decoration: none;
  overflow-wrap: break-word;

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
      text-underline-offset: rem(2);
    }
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.socialList {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fs-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.newsletter {
  display: flex;
  flex-direction: column;
  grid-area: newsletter;
  gap: var(--fs-space-2);
  min-width: 0;
}

.newsletterTitle {
  margin: 0;
  @include fs-h4;
}

.newsletterForm {
  display: grid;
  grid-template-areas:
    'input'
    'consent'
    'status'
    'btn';
  gap: var(--fs-space-2);

  @include from-tablet {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'input btn'
      'consent consent'
      'status status';
  }

  @include from-desktop {
    gap: var(--fs-space-3);
  }
}

.newsletterInput {
  grid-area: input;
  min-width: 0;
}

.newsletterBtn {
  grid-area: btn;
  width: 100%;

  @include from-tablet {
    align-self: stretch;
    width: auto;
  }
}

.newsletterStatus {
  grid-area: status;
  margin: 0;
  @include fs-text-sm;
  color: var(--fs-color-black);
}

.consent {
  display: flex;
  grid-area: consent;
  gap: rem(12); /* Figma: 12px между чекбоксом и текстом */
  align-items: flex-start;
}

.consentCheck {
  flex-shrink: 0;
}

.consentText {
  margin: 0;
  @include fs-text-lg;
  color: var(--fs-color-gray);

  label {
    cursor: pointer;
  }
}

.consentLink {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: rem(2);

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}

.divider {
  margin-block: var(--fs-space-5);
  /* Mobile/tablet: край в край (Figma). Desktop: по контенту 1560. */
  margin-inline: calc(-1 * var(--footer-pad-inline));
  border: 0;
  /* Figma: белая 2px на --fs-color-light, не чёрная. */
  border-top: rem(2) solid var(--fs-color-white);

  @include from-tablet {
    margin-block: var(--fs-space-6);
  }

  @include from-desktop {
    margin-block: rem(80) var(--fs-space-5);
    margin-inline: 0;
  }
}

.bottom {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--fs-space-5);

  @include from-tablet {
    flex-direction: row;
    gap: var(--fs-space-3);
    align-items: center;
    justify-content: space-between;
  }
}

.copyright,
.privacyLink {
  margin: 0;
  @include fs-text-lg;
}

.privacyLink {
  color: inherit;
  text-decoration: none;

  @include from-tablet {
    white-space: nowrap;
  }

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
      text-underline-offset: rem(2);
    }
  }

  &:focus-visible {
    outline: rem(2) solid var(--fs-color-black);
    outline-offset: rem(2);
  }
}
</style>

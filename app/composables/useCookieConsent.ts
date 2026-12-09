/**
 * Согласие на cookie: пока его нет, Метрика не грузится и её сторонних cookie в браузере
 * нет (на них ругается аудит Lighthouse «Uses third-party cookies»).
 */
const CONSENT_COOKIE = 'cookie-consent'

/** Значение cookie при согласии; любое другое — окно показываем снова. */
const CONSENT_ACCEPTED = 'accepted'

/** Год: окно не должно возвращаться на каждом заходе, но и «навсегда» запоминать незачем. */
const CONSENT_MAX_AGE = 60 * 60 * 24 * 365

export function useCookieConsent() {
  const cookie = useCookie<string | null>(CONSENT_COOKIE, {
    maxAge: CONSENT_MAX_AGE,
    sameSite: 'lax',
    path: '/',
  })

  /**
   * Единственный источник — cookie. Держать флаг ещё и в `useState` нельзя: статическая сборка
   * (стенд) отдаёт HTML, собранный без cookie, и её payload «не согласен» перебил бы реальный
   * выбор в браузере — окно возвращалось бы уже согласившимся.
   */
  const accepted = computed(() => cookie.value === CONSENT_ACCEPTED)

  function accept(): void {
    cookie.value = CONSENT_ACCEPTED
  }

  return { accepted, accept }
}

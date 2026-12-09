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
   * Cookie — хранилище, `useState` — общее состояние: окно и плагин Метрики читают флаг
   * из разных мест, и им нужен один ref. Значение cookie остаётся источником при загрузке.
   */
  const accepted = useState('cookie-consent-accepted', () => cookie.value === CONSENT_ACCEPTED)

  function accept(): void {
    cookie.value = CONSENT_ACCEPTED
    accepted.value = true
  }

  return { accepted, accept }
}

import type { CinemaVenueInfo } from '#shared/types/cinemaDetail'
import { getTenantDetailPath } from '#shared/utils/tenantPath'

/** Кинотеатр ТРЦ на детальной странице фильма до отдельного контракта API. */
export const cinemaVenue: CinemaVenueInfo = {
  name: 'Кино Окко Щелковский',
  floor: '5 этаж',
  mapUrl: getTenantDetailPath('entertainment', 'kino-okko'),
  logoSrc: '/images/entertainment/kino-okko.png',
  logoAlt: 'Кино Окко Щелковский',
  phone: '+7 (495) 419-21-07',
  phoneHref: 'tel:+74954192107',
  hours: '10:00–03:00',
  website: 'kino.okko.ru',
  websiteHref: 'https://kino.okko.ru/',
}

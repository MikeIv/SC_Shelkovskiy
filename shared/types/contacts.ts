import type { FeedbackTopic } from './forms'
import type { MapPlace } from './map'

export type ContactsHoursRange = {
  id: string
  days: string
  time: string
}

export type ContactsDepartment = {
  id: string
  title: string
  phone: string
  phoneHref: string
  phoneExt: string
  email: string
  emailHref: string
}

/** Отдел «Реклама» в `layout.contacts.departments`: его контакты стоят у вкладки заявки. */
export const ADS_DEPARTMENT_ID = 'ads' as const

export type ContactsPageContent = {
  title: string
  address: string
  metroLabel: string
  metroIconSrc: string
  phone: string
  phoneHref: string
  email: string
  emailHref: string
  mapSrc: string
  mapAlt: string
  /** Живая карта из блока `map_route`; иначе показывается `mapSrc`. */
  mapPlace: MapPlace | null
  helpTitle: string
  helpText: string
  helpCtaLabel: string
}

export type ContactsFeedbackTopic = {
  value: FeedbackTopic
  label: string
}

export type ContactsFeedbackContent = {
  title: string
  description: string
  topics: readonly ContactsFeedbackTopic[]
  patternSrc: string
}

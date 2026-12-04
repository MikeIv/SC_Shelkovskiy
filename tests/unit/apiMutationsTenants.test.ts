import { describe, expect, it } from 'vitest'
import { adsMutation, leaseMutation, readAdsPayload, readLeasePayload } from '#shared/api/mutations'
import { ApiContractError } from '#shared/api/errors'
import type { AdsFormPayload, FormAttachment, LeaseFormPayload } from '#shared/types/forms'

/**
 * Заявки арендатора: `POST /forms/lease` и `POST /forms/ads`.
 *
 * Обязательные поля и правила сверены живыми запросами к dev-бэкенду: `name`, `position`,
 * `phone`, `email` + `company` (аренда) или `message` (реклама); `trade_profile` — массив
 * enum, площади приходят строками.
 */

const lease: LeaseFormPayload = {
  consent: true,
  name: 'Иван Петров',
  position: 'Директор',
  phone: '+7 (999) 123-45-67',
  email: 'ivan@example.com',
  company: 'ООО «Ромашка»',
}

const ads: AdsFormPayload = {
  consent: true,
  name: 'Анна',
  position: 'Маркетолог',
  phone: '+7 (999) 123-45-67',
  email: 'anna@example.com',
  message: 'Хотим поставить промостойку на 0 этаже',
}

function attachment(): FormAttachment {
  const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' })

  return { name: 'dogovor.pdf', type: 'application/pdf', size: blob.size, blob }
}

describe('readLeasePayload', () => {
  it('читает multipart: строки, числа строкой, список профилей и вложение', () => {
    const file = attachment()

    const body = readLeasePayload({
      consent: '1',
      name: 'Иван Петров',
      position: 'Директор',
      phone: '+7 (999) 123-45-67',
      email: 'ivan@example.com',
      company: 'ООО «Ромашка»',
      website: 'https://romashka.example',
      stores_count: '12',
      trade_profile: ['cafe', 'shop'],
      area_from: '50.5',
      area_to: '120',
      file,
    })

    expect(body).toEqual({
      ...lease,
      website: 'https://romashka.example',
      stores_count: '12',
      trade_profile: ['cafe', 'shop'],
      area_from: 50.5,
      area_to: 120,
      file,
    })
  })

  it('принимает профиль «Другое» — значение `other` из справочника API', () => {
    const body = readLeasePayload({ ...lease, trade_profile: ['other'] })

    expect(body.trade_profile).toEqual(['other'])
  })

  it('отбивает 400 битое тело до обращения к API', () => {
    const broken: unknown[] = [
      null,
      'lease',
      { ...lease, position: 42 },
      { ...lease, company: undefined },
      { ...lease, trade_profile: ['bar'] },
      { ...lease, area_from: -1 },
      { ...lease, area_to: 'много' },
      { ...lease, consent: 'yes' },
    ]

    for (const body of broken) {
      expect(() => readLeasePayload(body)).toThrowError(ApiContractError)
    }
  })
})

describe('readAdsPayload', () => {
  it('читает multipart с сообщением и вложением', () => {
    const file = attachment()
    const body = readAdsPayload({
      consent: 'true',
      name: 'Анна',
      position: 'Маркетолог',
      phone: '+7 (999) 123-45-67',
      email: 'anna@example.com',
      message: 'Хотим поставить промостойку на 0 этаже',
      file,
    })

    expect(body).toEqual({ ...ads, file })
  })

  it('отбивает тело без сообщения', () => {
    expect(() => readAdsPayload({ ...ads, message: undefined })).toThrowError(ApiContractError)
  })
})

describe('leaseMutation', () => {
  it('шлёт multipart в Laravel: обязательные поля, опции по заполнению, файл', () => {
    const file = attachment()
    const data = leaseMutation.body?.({
      ...lease,
      stores_count: '12',
      area_from: 50.5,
      trade_profile: ['cafe'],
      file,
    }) as FormData

    expect(leaseMutation.route).toBe('/api/forms/lease')
    expect(leaseMutation.method).toBe('POST')
    expect(leaseMutation.timeoutMs).toBe(60_000)

    expect(data.get('consent')).toBe('1')
    expect(data.get('name')).toBe('Иван Петров')
    expect(data.get('position')).toBe('Директор')
    expect(data.get('company')).toBe('ООО «Ромашка»')
    expect(data.get('stores_count')).toBe('12')
    expect(data.get('area_from')).toBe('50.5')
    expect(data.getAll('trade_profile[]')).toEqual(['cafe'])
    expect(((data.get('file') as File) ?? null)?.name).toBe('dogovor.pdf')
    expect(data.get('website')).toBeNull()
  })
})

describe('adsMutation', () => {
  it('шлёт multipart в Laravel с сообщением и вложением', () => {
    const file = attachment()
    const data = adsMutation.body?.({ ...ads, file }) as FormData

    expect(adsMutation.route).toBe('/api/forms/ads')
    expect(adsMutation.method).toBe('POST')
    expect(adsMutation.timeoutMs).toBe(60_000)

    expect(data.get('name')).toBe('Анна')
    expect(data.get('message')).toBe('Хотим поставить промостойку на 0 этаже')
    expect(((data.get('file') as File) ?? null)?.name).toBe('dogovor.pdf')
  })
})

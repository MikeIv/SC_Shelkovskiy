import { describe, expect, it, vi } from 'vitest'
import { readMultipartFormData } from 'h3'
import type { H3Event } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { multipartToRecord } from '#shared/api/multipart'
import type { PageContactCardBlock } from '#shared/types/page'
import { tenantsTradeProfiles } from '~/data/tenantsPage'
import TenantsApply from '~/components/tenants/Apply.vue'

/** Карточка контактов ровно в том виде, в каком её отдаёт прокси `/api/pages/tenants`. */
const contactCard: PageContactCardBlock = {
  title: 'Контакты для связи',
  phone: '+7 (499) 677-88-88',
  phoneExt: '5151, 4779, 5181',
  phoneHref: 'tel:+74996778888',
  email: 'arenda@schelkovsky-trc.ru',
  emailHref: 'mailto:arenda@schelkovsky-trc.ru',
  file: '',
  fileLabel: 'Скачать презентацию',
  fileNote: 'Вы можете скачать нашу презентацию и ознакомиться с нашим ТЦ подробнее',
}

/** Карточка отдела «Реклама» из настроек сайта: вкладка берёт контакты оттуда. */
const adsContactCard: PageContactCardBlock = {
  title: 'Контакты для связи',
  phone: '+7 (499) 677-88-88',
  phoneExt: '(4779)',
  phoneHref: 'tel:+74996778888',
  email: 'reklama@schelkovsky-trc.ru',
  emailHref: 'mailto:reklama@schelkovsky-trc.ru',
  file: '',
  fileLabel: '',
  fileNote: '',
}

/** Пропсы секции заявки: блок `form` плюс `contact_card` из админки. */
function applyProps(contact: PageContactCardBlock | null = contactCard) {
  return {
    title: 'Присоединяйтесь к Щёлковскому',
    privacyHref: '/rules',
    kind: 'lease',
    contact,
    adsContact: adsContactCard,
    contactsDecorSrc: '/images/tenants/contacts-decor.svg',
    tradeProfiles: tenantsTradeProfiles,
  } as const
}

function mountApply(contact: PageContactCardBlock | null = contactCard) {
  return mountSuspended(TenantsApply, {
    props: applyProps(contact),
  })
}

function fieldValue(field: { element: Element }): string {
  return (field.element as HTMLInputElement).value
}

/** Ручка Nitro под заявкой: тело читаем так же, как прокси — частями multipart. */
function leaseEndpoint(onBody: (body: Record<string, unknown>) => void): void {
  registerEndpoint('/api/forms/lease', {
    method: 'POST',
    handler: async (event: H3Event) => {
      onBody(multipartToRecord((await readMultipartFormData(event)) ?? []))
      return { data: { id: 154 } }
    },
  })
}

/** Обязательные поля: контакты плюс `position` и `company`, которых требует API. */
async function fillRequired(wrapper: Awaited<ReturnType<typeof mountApply>>): Promise<void> {
  await wrapper.find('input[name="fullName"]').setValue('Иванов Иван')
  await wrapper.find('input[name="position"]').setValue('Директор')
  await wrapper.find('input[name="company"]').setValue('ООО «Ромашка»')
  await wrapper.find('input[name="phone"]').setValue('9996778888')
  await wrapper.find('input[name="email"]').setValue('ivan@example.com')
}

async function acceptConsents(wrapper: Awaited<ReturnType<typeof mountApply>>): Promise<void> {
  // Чекбоксы торговых профилей идут раньше согласий, поэтому ищем по тексту подписи.
  function consentInput(text: string) {
    const label = wrapper.findAll('label').find((item) => item.text().includes(text))

    return label!.find('input[type="checkbox"]')
  }

  await consentInput('Я даю согласие').setValue(true)
  await consentInput('Я ознакомлен').setValue(true)
}

describe('TenantsApply — маска телефона', () => {
  it('принимает только цифры и собирает номер через +7', async () => {
    const wrapper = await mountApply()
    const phone = wrapper.find('input[name="phone"]')

    await phone.setValue('abc')
    expect(fieldValue(phone)).toBe('')

    await phone.setValue('89996778888')
    expect(fieldValue(phone)).toBe('+7 (999) 677-88-88')

    await phone.setValue('+7 (999) 677-88-88')
    expect(fieldValue(phone)).toBe('+7 (999) 677-88-88')
  })

  it('не оставляет в поле лишние цифры после насыщения маски', async () => {
    const wrapper = await mountApply()
    const phone = wrapper.find('input[name="phone"]')

    await phone.setValue('9996778888')
    expect(fieldValue(phone)).toBe('+7 (999) 677-88-88')

    await phone.setValue('+7 (999) 677-88-889')
    expect(fieldValue(phone)).toBe('+7 (999) 677-88-88')
  })
})

describe('TenantsApply — маска ФИО', () => {
  it('отбрасывает цифры и недопустимые символы', async () => {
    const wrapper = await mountApply()
    const name = wrapper.find('input[name="fullName"]')

    await name.setValue('Иван1 Петров')
    expect(fieldValue(name)).toBe('Иван Петров')

    await name.setValue('Иван Петров№')
    expect(fieldValue(name)).toBe('Иван Петров')
  })
})

describe('TenantsApply — обязательные поля', () => {
  it('по отправке пустой формы подсвечивает поля и согласия', async () => {
    const wrapper = await mountApply()

    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Обязательное поле')
      expect(wrapper.find('input[name="phone"]').attributes('aria-invalid')).toBe('true')
    })
  })

  it('требует должность и компанию — их ждёт API', async () => {
    const wrapper = await mountApply()

    await wrapper.find('input[name="fullName"]').setValue('Иванов Иван')
    await wrapper.find('input[name="phone"]').setValue('9996778888')
    await wrapper.find('input[name="email"]').setValue('ivan@example.com')
    await acceptConsents(wrapper)

    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.find('input[name="position"]').attributes('aria-invalid')).toBe('true')
      expect(wrapper.find('input[name="company"]').attributes('aria-invalid')).toBe('true')
    })
  })

  it('на заполненную заявку ошибок не выставляет', async () => {
    leaseEndpoint(() => {})
    const wrapper = await mountApply()

    await fillRequired(wrapper)
    await acceptConsents(wrapper)

    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(0)
      expect(wrapper.text()).not.toContain('Обязательное поле')
    })
  })
})

describe('TenantsApply — карточка контактов', () => {
  it('без блока contact_card не выводит контакты, но форма остаётся', async () => {
    const wrapper = await mountApply(null)

    expect(wrapper.find('form').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Контакты для связи')
  })

  it('выводит телефон, добавочные и почту из блока', async () => {
    const wrapper = await mountApply()

    expect(wrapper.text()).toContain('Контакты для связи')
    expect(wrapper.text()).toContain('+7 (499) 677-88-88')
    expect(wrapper.text()).toContain('добавочные: 5151, 4779, 5181')
    expect(wrapper.find('a[href="tel:+74996778888"]').exists()).toBe(true)
    expect(wrapper.find('a[href="mailto:arenda@schelkovsky-trc.ru"]').exists()).toBe(true)
  })

  it('кнопку презентации выводит только вместе с файлом из CMS', async () => {
    const wrapper = await mountApply()

    expect(wrapper.text()).not.toContain('Скачать презентацию')

    const withFile = await mountApply({
      ...contactCard,
      file: 'https://cdn.example/presentation.pdf',
    })

    expect(withFile.text()).toContain('Скачать презентацию')
    expect(withFile.find('a[href="https://cdn.example/presentation.pdf"]').exists()).toBe(true)
  })
})

describe('TenantsApply — контакты по вкладкам', () => {
  /** Клик по вкладке: кнопки `UiTab` ищем по подписи. */
  async function openTab(
    wrapper: Awaited<ReturnType<typeof mountApply>>,
    label: string,
  ): Promise<void> {
    const tab = wrapper.findAll('button').find((item) => item.text() === label)

    await tab!.trigger('click')
  }

  it('на «Аренде» оставляет contact_card страницы', async () => {
    const wrapper = await mountApply()

    expect(wrapper.text()).toContain('Контакты для связи')
    expect(wrapper.text()).not.toContain('reklama@schelkovsky-trc.ru')
  })

  it('на «Рекламе» берёт контакты отдела из настроек сайта', async () => {
    const wrapper = await mountApply()

    await openTab(wrapper, 'Реклама')

    expect(wrapper.text()).toContain('Контакты для связи')
    expect(wrapper.text()).toContain('добавочные: (4779)')
    expect(wrapper.find('a[href="mailto:reklama@schelkovsky-trc.ru"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('arenda@schelkovsky-trc.ru')
    expect(wrapper.text()).not.toContain('добавочные: 5151, 4779, 5181')
  })

  it('без карточки страницы на «Аренде» контактов нет, на «Рекламе» они есть', async () => {
    const wrapper = await mountApply(null)

    expect(wrapper.text()).not.toContain('Контакты для связи')

    await openTab(wrapper, 'Реклама')

    expect(wrapper.text()).toContain('reklama@schelkovsky-trc.ru')
  })

  it('без отдела рекламы карточка на вкладке не выводится', async () => {
    const wrapper = await mountSuspended(TenantsApply, {
      props: { ...applyProps(), adsContact: null },
    })

    await openTab(wrapper, 'Реклама')

    expect(wrapper.text()).not.toContain('Контакты для связи')
    expect(wrapper.text()).not.toContain('reklama@schelkovsky-trc.ru')
  })
})

describe('TenantsApply — отправка', () => {
  it('шлёт multipart с полями аренды на ручку Nitro', async () => {
    let received: Record<string, unknown> = {}
    leaseEndpoint((body) => {
      received = body
    })

    const wrapper = await mountApply()

    await fillRequired(wrapper)
    await wrapper.find('input[name="website"]').setValue('https://romashka.example')
    await wrapper.find('input[name="areaFrom"]').setValue('50')

    const profile = wrapper.findAll('label').find((item) => item.text().includes('Магазин'))
    await profile!.find('input[type="checkbox"]').setValue(true)

    await acceptConsents(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(received.name).toBe('Иванов Иван')
    })

    expect(received.consent).toBe('1')
    expect(received.position).toBe('Директор')
    expect(received.company).toBe('ООО «Ромашка»')
    expect(received.phone).toBe('+7 (999) 677-88-88')
    expect(received.email).toBe('ivan@example.com')
    expect(received.website).toBe('https://romashka.example')
    expect(received.area_from).toBe('50')
    /** Один профиль приходит строкой, несколько — массивом: контракт принимает оба вида. */
    expect(received['trade_profile']).toBe('shop')
  })
})

import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { VueWrapper } from '@vue/test-utils'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { ContactsFeedbackContent } from '#shared/types/contacts'
import FeedbackModal from '~/components/contacts/FeedbackModal.vue'
import ToastHost from '~/components/ui/ToastHost.vue'

/** Контент модалки: ни темы, ни картинка в проверках полей не участвуют. */
const content: ContactsFeedbackContent = {
  title: 'Остались вопросы?',
  description: 'Напишите нам — ответим',
  topics: [{ value: 'general', label: 'Общий вопрос' }],
  patternSrc: '/images/contacts/feedback-pattern.svg',
}

/**
 * Модалка вместе с хостом уведомлений: результат отправки показывается тостом,
 * а хост живёт в layout — в тесте поднимаем его рядом с формой.
 */
const FeedbackWithToasts = defineComponent({
  setup() {
    const open = ref(true)

    return () =>
      h('div', [
        h(FeedbackModal, {
          open: open.value,
          content,
          onClose: () => {
            open.value = false
          },
        }),
        h(ToastHost),
      ])
  },
})

/**
 * Модалка телепортируется в `body`, поэтому поля ищем в документе, а не в обёртке:
 * так же тесты проекта проверяют попапы.
 */
function mountModal(): Promise<VueWrapper> {
  return mountSuspended(FeedbackModal, { props: { open: true, content } })
}

function fieldOf(name: string): HTMLInputElement {
  const input = document.body.querySelector<HTMLInputElement>(`input[name="${name}"]`)

  if (!input) throw new Error(`Нет поля ${name}`)

  return input
}

/** Ввод как из браузера: значение и `input` — дальше работают v-model и маска. */
async function typeInto(name: string, value: string): Promise<string> {
  const input = fieldOf(name)

  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()

  return input.value
}

async function blur(name: string): Promise<void> {
  fieldOf(name).dispatchEvent(new Event('blur'))
  await nextTick()
}

/** Текст ошибки поля: `UiInput` связывает его с полем через `aria-describedby`. */
function errorOf(name: string): string {
  const id = fieldOf(name).getAttribute('aria-describedby')

  return id ? (document.getElementById(id)?.textContent?.trim() ?? '') : ''
}

async function submitForm(): Promise<void> {
  document.body.querySelector('form')?.dispatchEvent(new Event('submit'))
  await nextTick()
}

/** Ручка Nitro под формой: тело не нужно, важен ответ или ошибка. */
function feedbackEndpoint(handler: () => unknown): void {
  registerEndpoint('/api/forms/feedback', { method: 'POST', handler })
}

async function fillModal(): Promise<void> {
  await typeInto('fullName', 'Иван Петров')
  await typeInto('phone', '9996778888')
  await typeInto('email', 'ivan@example.com')

  const message = document.body.querySelector<HTMLTextAreaElement>('textarea[name="message"]')

  if (!message) throw new Error('Нет поля message')

  message.value = 'Проверка формы'
  message.dispatchEvent(new Event('input', { bubbles: true }))

  const trigger = document.body.querySelector<HTMLButtonElement>('button[role="combobox"]')

  trigger?.click()
  await nextTick()
  document.body.querySelector<HTMLElement>('li[role="option"]')?.click()
  await nextTick()

  for (const text of ['Я даю согласие', 'Я ознакомлен']) {
    const label = [...document.body.querySelectorAll('label')].find((item) =>
      item.textContent?.includes(text),
    )
    const input = label?.querySelector<HTMLInputElement>('input[type="checkbox"]')

    if (!input) throw new Error(`Нет согласия «${text}»`)

    input.checked = true
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }

  await nextTick()
}

/** Текст уведомлений: тосты живут в `body` рядом с модалкой. */
function toastsText(): string {
  return document.body.textContent ?? ''
}

describe('FeedbackModal — ФИО', () => {
  it('оставляет только буквы, цифры и символы отбрасывает', async () => {
    const wrapper = await mountModal()

    expect(await typeInto('fullName', 'Иван1 Петров№')).toBe('Иван Петров')

    wrapper.unmount()
  })

  it('требует фамилию и имя, а не одно слово', async () => {
    const wrapper = await mountModal()

    await typeInto('fullName', 'Иван')
    await blur('fullName')
    expect(errorOf('fullName')).toBe('Укажите фамилию и имя')

    await typeInto('fullName', 'Иван Петров')
    expect(errorOf('fullName')).toBe('')

    wrapper.unmount()
  })

  it('пустое поле после ухода подсвечивает обязательность', async () => {
    const wrapper = await mountModal()

    await blur('fullName')
    expect(errorOf('fullName')).toBe('Обязательное поле')

    wrapper.unmount()
  })
})

describe('FeedbackModal — телефон', () => {
  it('собирает номер по маске, лишние символы и цифры отбрасывает', async () => {
    const wrapper = await mountModal()

    expect(await typeInto('phone', 'abc')).toBe('')
    expect(await typeInto('phone', '89996778888')).toBe('+7 (999) 677-88-88')
    expect(await typeInto('phone', '+7 (999) 677-88-889')).toBe('+7 (999) 677-88-88')

    wrapper.unmount()
  })

  it('неполный номер считает ошибкой после ухода из поля', async () => {
    const wrapper = await mountModal()

    await typeInto('phone', '999677')
    await blur('phone')
    expect(errorOf('phone')).toBe('Некорректный телефон')

    await typeInto('phone', '9996778888')
    expect(errorOf('phone')).toBe('')

    wrapper.unmount()
  })
})

describe('FeedbackModal — почта', () => {
  it('строгая проверка адреса после ухода из поля', async () => {
    const wrapper = await mountModal()

    await typeInto('email', 'ivan@example.c')
    await blur('email')
    expect(errorOf('email')).toBe('Некорректный email')

    await typeInto('email', 'ivan@example.com')
    expect(errorOf('email')).toBe('')

    wrapper.unmount()
  })
})

describe('FeedbackModal — отправка', () => {
  it('пустую форму не отправляет и подсвечивает поля', async () => {
    const wrapper = await mountModal()

    await submitForm()

    expect(errorOf('fullName')).toBe('Обязательное поле')
    expect(errorOf('email')).toBe('Обязательное поле')
    expect(wrapper.emitted('close')).toBeUndefined()

    wrapper.unmount()
  })
})

describe('FeedbackModal — результат отправки', () => {
  it('успех показывает тост и закрывает модалку', async () => {
    feedbackEndpoint(() => ({ data: { id: 7 } }))

    const wrapper = await mountSuspended(FeedbackWithToasts)

    await fillModal()
    await submitForm()

    await vi.waitFor(() => {
      expect(toastsText()).toContain('Заявка отправлена')
    })

    expect(toastsText()).toContain('Мы свяжемся с вами в ближайшее время')
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()

    wrapper.unmount()
  })

  it('422 показывает тост и ошибку у поля, модалку не закрывает', async () => {
    feedbackEndpoint(() => {
      throw createError({
        statusCode: 422,
        statusMessage: 'Feedback validation failed',
        data: {
          message: 'Проверьте поля формы',
          errors: { phone: ['Некорректный телефон'] },
        },
      })
    })

    const wrapper = await mountSuspended(FeedbackWithToasts)

    await fillModal()
    await submitForm()

    await vi.waitFor(() => {
      expect(toastsText()).toContain('Проверьте поля формы')
    })

    expect(errorOf('phone')).toBe('Некорректный телефон')
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()

    wrapper.unmount()
  })

  it('429 просит повторить отправку позже', async () => {
    feedbackEndpoint(() => {
      throw createError({ statusCode: 429, statusMessage: 'Too Many Attempts.' })
    })

    const wrapper = await mountSuspended(FeedbackWithToasts)

    await fillModal()
    await submitForm()

    await vi.waitFor(() => {
      expect(toastsText()).toContain('Слишком много заявок')
    })

    expect(toastsText()).toContain('Попробуйте отправить форму позже')

    wrapper.unmount()
  })

  it('прочий сбой сообщает о неудаче', async () => {
    feedbackEndpoint(() => {
      throw createError({ statusCode: 500, statusMessage: 'Internal Server Error' })
    })

    const wrapper = await mountSuspended(FeedbackWithToasts)

    await fillModal()
    await submitForm()

    await vi.waitFor(() => {
      expect(toastsText()).toContain('Не удалось отправить')
    })

    expect(toastsText()).toContain('Попробуйте ещё раз')

    wrapper.unmount()
  })
})

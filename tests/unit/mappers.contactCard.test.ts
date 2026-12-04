import { describe, expect, it } from 'vitest'
import type { ContactsDepartment } from '#shared/types/contacts'
import { toContactCard } from '#shared/utils/mappers/contactCard'

const department: ContactsDepartment = {
  id: 'ads',
  title: 'Реклама',
  phone: '+7 (499) 677-88-88',
  phoneHref: 'tel:+74996778888',
  phoneExt: '(4779)',
  email: 'reklama@schelkovsky-trc.ru',
  emailHref: 'mailto:reklama@schelkovsky-trc.ru',
}

describe('toContactCard', () => {
  it('переносит контакты отдела в карточку блока contact_card', () => {
    expect(toContactCard(department, 'Контакты для связи')).toEqual({
      title: 'Контакты для связи',
      phone: '+7 (499) 677-88-88',
      phoneHref: 'tel:+74996778888',
      phoneExt: '(4779)',
      email: 'reklama@schelkovsky-trc.ru',
      emailHref: 'mailto:reklama@schelkovsky-trc.ru',
      file: '',
      fileLabel: '',
      fileNote: '',
    })
  })

  it('оставляет пустые поля отсутствующих контактов', () => {
    const empty = toContactCard(
      {
        ...department,
        phone: '',
        phoneHref: '',
        phoneExt: '',
        email: '',
        emailHref: '',
      },
      '',
    )

    expect(empty.title).toBe('')
    expect(empty.phone).toBe('')
    expect(empty.email).toBe('')
  })
})

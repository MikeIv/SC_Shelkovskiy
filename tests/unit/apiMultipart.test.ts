import { describe, expect, it } from 'vitest'
import { multipartToRecord } from '#shared/api/multipart'
import type { FormAttachment } from '#shared/types/forms'

/**
 * Разбор multipart: `readBody` его не понимает, поэтому части переводим в запись сами —
 * строки полей остаются строками, файл становится вложением с байтами.
 */

const encoder = new TextEncoder()

describe('multipartToRecord', () => {
  it('переводит текстовые части в строки', () => {
    const record = multipartToRecord([
      { name: 'topic', data: encoder.encode('general') },
      { name: 'name', data: encoder.encode('Иван Иванов') },
      { name: 'website_url', data: encoder.encode('') },
    ])

    expect(record).toEqual({ topic: 'general', name: 'Иван Иванов', website_url: '' })
  })

  it('файловую часть отдаёт вложением с именем, типом и байтами', async () => {
    const record = multipartToRecord([
      {
        name: 'file',
        filename: 'dogovor.pdf',
        type: 'application/pdf',
        data: encoder.encode('%PDF-1.4'),
      },
    ])

    const file = record.file as FormAttachment

    expect(file.name).toBe('dogovor.pdf')
    expect(file.type).toBe('application/pdf')
    expect(file.size).toBe(8)
    expect(file.blob).toBeInstanceOf(Blob)
    expect(await file.blob.text()).toBe('%PDF-1.4')
  })

  it('отбрасывает пустую файловую часть и части без имени', () => {
    const record = multipartToRecord([
      { name: 'file', filename: 'empty.pdf', type: 'application/pdf', data: new Uint8Array() },
      { data: encoder.encode('без имени') },
    ])

    expect(record).toEqual({})
  })

  it('PHP-список `trade_profile[]` собирает в массив без суффикса', () => {
    const record = multipartToRecord([
      { name: 'trade_profile[]', data: encoder.encode('cafe') },
      { name: 'trade_profile[]', data: encoder.encode('shop') },
      { name: 'name', data: encoder.encode('Иван Иванов') },
    ])

    expect(record).toEqual({ trade_profile: ['cafe', 'shop'], name: 'Иван Иванов' })
  })
})

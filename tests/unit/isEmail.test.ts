import { describe, expect, it } from 'vitest'
import { isEmail } from '#shared/utils/isEmail'

describe('isEmail', () => {
  it('принимает обычные адреса', () => {
    expect(isEmail('ivan@example.com')).toBe(true)
    expect(isEmail('ivan.petrov@mail.ru')).toBe(true)
    expect(isEmail("o'brien+tag@sub.example.co.uk")).toBe(true)
    expect(isEmail(' ivan@example.com ')).toBe(true)
    expect(isEmail('IVAN@EXAMPLE.COM')).toBe(true)
  })

  it('отклоняет адрес без домена или зоны', () => {
    expect(isEmail('')).toBe(false)
    expect(isEmail('ivan')).toBe(false)
    expect(isEmail('ivan@')).toBe(false)
    expect(isEmail('@example.com')).toBe(false)
    expect(isEmail('ivan@example')).toBe(false)
    expect(isEmail('ivan@example.c')).toBe(false)
  })

  it('отклоняет точки не между атомами и лишние «собаки»', () => {
    expect(isEmail('.ivan@example.com')).toBe(false)
    expect(isEmail('ivan.@example.com')).toBe(false)
    expect(isEmail('i..van@example.com')).toBe(false)
    expect(isEmail('ivan@@example.com')).toBe(false)
    expect(isEmail('ivan@ex@ample.com')).toBe(false)
  })

  it('отклоняет неверные метки домена', () => {
    expect(isEmail('ivan@-example.com')).toBe(false)
    expect(isEmail('ivan@example-.com')).toBe(false)
    expect(isEmail('ivan@exa mple.com')).toBe(false)
    expect(isEmail('ivan@example..com')).toBe(false)
    expect(isEmail('ivan@example.com.')).toBe(false)
    expect(isEmail('ivan@example.123')).toBe(false)
  })

  it('отклоняет кириллицу и непечатные символы', () => {
    expect(isEmail('иван@example.com')).toBe(false)
    expect(isEmail('ivan@пример.рф')).toBe(false)
    expect(isEmail('ivan@@@example.com')).toBe(false)
    expect(isEmail('ivan\t@example.com')).toBe(false)
    expect(isEmail(`${'a'.repeat(65)}@example.com`)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import {
  buildSearchEntry,
  buildSearchQuery,
  normalizeSearchText,
  searchEntryScore,
  transliterateSearchText,
} from '#shared/utils/searchText'

describe('normalizeSearchText', () => {
  it('снимает регистр, диакритику и типографику', () => {
    expect(normalizeSearchText('  585*Золотой  ')).toBe('585 золотои')
    expect(normalizeSearchText('COLIN’S')).toBe('colin s')
    expect(normalizeSearchText('Алёнка')).toBe('аленка')
  })
})

describe('transliterateSearchText', () => {
  it('переводит кириллицу в латиницу, латиницу не трогает', () => {
    expect(transliterateSearchText('аскона')).toBe('askona')
    expect(transliterateSearchText('585 золотой')).toBe('585 zolotoy')
    expect(transliterateSearchText('ASKONA')).toBe('askona')
  })
})

describe('searchEntryScore', () => {
  const askona = buildSearchEntry(['ASKONA'])
  const askonaCyr = buildSearchEntry(['Аскона'])
  const gold = buildSearchEntry(['585*Золотой'])
  const adamas = buildSearchEntry(['ADAMAS'])
  const withAliases = buildSearchEntry(['ASKONA', 'аскона', 'матрасы'])

  it('находит латинский бренд кириллическим запросом и наоборот', () => {
    expect(searchEntryScore(askona, 'аскона')).toBe(4)
    expect(searchEntryScore(askonaCyr, 'askona')).toBe(4)
  })

  it('находит бренд по части названия и без типографики', () => {
    expect(searchEntryScore(gold, 'золотой')).toBe(4)
    expect(searchEntryScore(gold, '585 золотой')).toBe(4)
    expect(searchEntryScore(askona, 'аскон')).toBe(3)
  })

  it('индексирует латинское написание с «й» через y', () => {
    expect(searchEntryScore(gold, 'zolotoy')).toBe(4)
    expect(searchEntryScore(buildSearchEntry(['Аскона']), 'askona')).toBe(4)
  })

  it('прощает одну опечатку в слове от 4 символов', () => {
    expect(searchEntryScore(askona, 'асконна')).toBe(1)
    expect(searchEntryScore(askona, 'аксона')).toBe(1)
    expect(searchEntryScore(askona, 'аскн')).toBe(0)
  })

  it('возвращает 0 для пустого запроса и пустой записи', () => {
    expect(searchEntryScore(askona, '   ')).toBe(0)
    expect(searchEntryScore(buildSearchEntry([]), 'аскона')).toBe(0)
    expect(buildSearchQuery('   ')).toBeNull()
  })

  it('не находит чужие бренды', () => {
    expect(searchEntryScore(adamas, 'аскона')).toBe(0)
    expect(searchEntryScore(askona, '')).toBe(0)
    expect(searchEntryScore(buildSearchEntry(['Купи слона']), 'аскона')).toBe(0)
    expect(searchEntryScore(buildSearchEntry(['Все оптика']), 'аптека')).toBe(0)
  })

  it('требует совпадения всех слов запроса', () => {
    expect(searchEntryScore(withAliases, 'аскона матрасы')).toBe(4)
    expect(searchEntryScore(askona, 'аскона матрасы')).toBe(0)
  })
})

/**
 * Сборка схем `/map`: копирует SVG-планы этажей в `public/images/scheme` под
 * лаконичными именами и генерирует `app/data/schemeUnits.ts`.
 *
 *   node scripts/scheme/build-units.mjs --src="C:/Users/Mike/Downloads/выгрузка карт/выгрузка карт/svg"
 *   node scripts/scheme/build-units.mjs --src="…/svg" --only=0,3,4
 *
 * Исходники — Illustrator-экспорт «Этажи Щелковский_<N> этаж.svg» (Figma переименовывала
 * кадры, поэтому файл этажа ищется ещё и по номеру в конце имени). Шаг повторяемый:
 * после нового экспорта повторить команду и проверить отчёт (несопоставленные подписи,
 * помещения без подписи). `--only` обновляет перечисленные этажи, остальные собирает
 * из уже готовых файлов `public/images/scheme` — остальные этажи не трогаются.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import {
  buildCuratedSchemeUnits,
  buildSchemeUnits,
  SCHEME_EXCLUDED_LABELS,
} from '../../shared/utils/schemeUnits.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT_DIR = join(root, 'public', 'images', 'scheme')
const DATA_FILE = join(root, 'app', 'data', 'schemeUnits.ts')

/** @type {Record<string, string>} исходный файл по id этажа */
const SOURCE_FILES = {
  0: 'Этажи Щелковский_2_6 этаж_6 этаж_0 этаж.svg',
  1: 'Этажи Щелковский_2_6 этаж_6 этаж_1 этаж.svg',
  2: 'Этажи Щелковский_2_6 этаж_6 этаж_2 этаж.svg',
  3: 'Этажи Щелковский_2_6 этаж_6 этаж_3 этаж.svg',
  4: 'Этажи Щелковский_2_6 этаж_6 этаж_4 этаж.svg',
  5: 'Этажи Щелковский_2_6 этаж_6 этаж_5 этаж.svg',
  6: 'Этажи Щелковский_2_6 этаж_6 этаж_6 этаж.svg',
  '-2': 'Этажи Щелковский_2_6 этаж_6 этаж_-2 этаж.svg',
  '-3': 'Этажи Щелковский_2_6 этаж_6 этаж_-3 этаж.svg',
  '-4': 'Этажи Щелковский_2_6 этаж_6 этаж_-4 этаж.svg',
}

/** @type {Record<string, string>} лаконичное имя файла в `public/images/scheme` */
const OUTPUT_FILES = {
  0: 'floor-0.svg',
  1: 'floor-1.svg',
  2: 'floor-2.svg',
  3: 'floor-3.svg',
  4: 'floor-4.svg',
  5: 'floor-5.svg',
  6: 'floor-6.svg',
  '-2': 'parking-b2.svg',
  '-3': 'parking-b3.svg',
  '-4': 'parking-b4.svg',
}

/** Этажи без кликабельных помещений: план показывается как статичная схема. */
const STATIC_FLOORS = new Set(['-4'])

/** Этажи, где помещений кроме кураторских нет: автосопоставления не будет. */
const CURATED_ONLY_FLOORS = new Set(['-2', '-3'])

/**
 * Кураторские помещения: подпись и точка внутри нужной фигуры.
 *
 * Парковки собираются только так — фигуры на плане это сотни машиномест, и
 * автосопоставление подписи дало бы арендатора на случайной стоянке. Карусель
 * на 5 этаже тоже кураторская: аттракцион нарисован окружностью, которой нет в
 * группе помещений.
 *
 * 6 этаж целиком занят фитнес-клубом: на плане одна подпись, а его помещения
 * нарисованы детально, без группы залитых фигур. Контур клуба берётся по точке
 * в его белой области — она же подпись «WORLD CLASS».
 *
 * @type {Record<string, Array<{ label: string; at: [number, number] }>>}
 */
const CURATED_UNITS = {
  5: [{ label: 'КАРУСЕЛЬ', at: [2121, 804] }],
  6: [{ label: 'WORLD CLASS', at: [450, 700] }],
  '-2': [{ label: '13 DETAILING & CAR WASH', at: [384, 867] }],
  '-3': [
    { label: 'ЦЕНТР ДООСНАЩЕНИЯ', at: [1941, 416] },
    { label: 'ИЗГОТОВЛЕНИЕ РЕГИСТРАЦИОННЫХ ЗНАКОВ ДЛЯ А/М', at: [2583, 375] },
  ],
}

/**
 * Ручные помещения для подписей, которые не связались автоматически.
 * `at` — точка внутри нужной фигуры (её печатает отчёт генератора).
 *
 * @type {Record<string, Array<{ label: string; at: [number, number] }>>}
 */
const MANUAL_UNITS = {
  // На 3 этаже подпись набрана с опечаткой («КРАСЛА») и не привязалась сама.
  3: [{ label: 'МАССАЖНЫЕ КРЕСЛА YAMAGUCHI', at: [1842, 788] }],
}

/**
 * Подписи, которые на этаже не бывают помещением: легенды и указатели.
 * Дополняют общий список `SCHEME_EXCLUDED_LABELS`.
 *
 * @type {Record<string, string[]>}
 */
const EXCLUDED_LABELS = {
  // 4 этаж: список банкоматов у зоны банков — текст на плане, а не помещения.
  4: ['АЛЬФА БАНК', 'Т-БАНК', 'СБЕР БАНК', 'ОЗОН БАНК', 'УРАЛСИБ БАНК', 'ВТБ БАНК'],
}

/**
 * Номера подиумов из карточки каталога → точка внутри фигуры на схеме.
 *
 * Нужны там, где на одном этаже два помещения с одинаковым названием: по имени
 * они неразличимы, и ссылка `/map?tenant=…` должна попадать в своё.
 *
 * @type {Record<string, Array<{ podium: string; at: [number, number] }>>}
 */
const MANUAL_PODIUMS = {
  // 1 этаж: магазин 585*ЗОЛОТОЙ (подиум 113) и его киоск K1_8 у атриума.
  1: [
    { podium: '113', at: [1700, 1000] },
    { podium: 'K1_8', at: [1132, 735] },
  ],
  // 2 этаж: магазин Снежная Королева (213) и её киоск K2_10.
  2: [
    { podium: '213', at: [2500, 500] },
    { podium: 'K2_10', at: [2270, 790] },
  ],
  // 3 этаж: Osteria Mario (306); вторая точка на плане без карточки в админке.
  3: [{ podium: '306', at: [960, 790] }],
}

const FONT_FALLBACK = ', Roboto, Arial, sans-serif'

/**
 * @param {string[]} argv
 * @returns {{ src: string; only: Set<string> | null }}
 */
function parseArgs(argv) {
  const read = (name) =>
    argv
      .find((arg) => arg.startsWith(`--${name}=`))
      ?.slice(`--${name}=`.length)
      .replace(/^["']|["']$/g, '') ?? ''

  const only = read('only')

  return {
    src: read('src'),
    only: only
      ? new Set(
          only
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
        )
      : null,
  }
}

/**
 * Файл выгрузки для этажа: Figma переименовывала кадры (`…_6 этаж_0 этаж.svg`
 * вместо `…_2_6 этаж_6 этаж_0 этаж.svg`), поэтому известное имя — лишь первая попытка.
 *
 * @param {string} dir
 * @param {string} floorId
 * @returns {string}
 */
function sourceFileName(dir, floorId) {
  const known = SOURCE_FILES[floorId]
  if (known && existsSync(join(dir, known))) {
    return known
  }

  const found = readdirSync(dir).find((name) => {
    const match = /[-_ ](-?\d+) этаж\.svg$/.exec(name)
    return match?.[1] === floorId
  })

  if (!found) {
    throw new Error(`В выгрузке нет файла для этажа ${floorId}: ${dir}`)
  }

  return found
}

/**
 * Illustrator не знает, что в `<img>` веб-шрифты сайта не загружаются:
 * без fallback браузер подставляет шрифт по умолчанию (обычно Times).
 *
 * @param {string} markup
 * @returns {string}
 */
function addFontFallback(markup) {
  return markup.replace(/font-family:\s*([^;}]+)/g, (full, family) => {
    const value = family.trim()
    if (value.includes('sans-serif') || !/mont/i.test(value)) {
      return full
    }
    return `font-family: ${value}${FONT_FALLBACK}`
  })
}

/**
 * Illustrator режет подпись на `<tspan>`-ы и каждому ставит абсолютный `x`,
 * посчитанный по метрикам Mont-Bold. В `<img>` этого шрифта нет — браузер
 * рисует запасным, и абсолютные смещения дают разрывы между буквами.
 * Оставляем `x` только у первой части строки: остальное браузер расставит сам.
 *
 * @param {string} markup
 * @returns {string}
 */
function normalizeLabelRuns(markup) {
  return markup.replace(/<text\b[\s\S]*?<\/text>/g, (block) => {
    /** `y` текущей строки: новый `y` — новая строка, у неё свой левый край. */
    let lineY = null

    return block.replace(/<tspan\b[^>]*>/g, (tag) => {
      const y = /\by="([^"]*)"/.exec(tag)

      if (y) {
        const startsLine = lineY === null || y[1] !== lineY
        lineY = y[1]

        if (startsLine) {
          return tag
        }
      }

      return tag.replace(/\s+x="[^"]*"/, '')
    })
  })
}

/**
 * @param {string} floorId
 * @param {number} count
 * @param {Awaited<ReturnType<typeof buildSchemeUnits>>} result
 */
function report(floorId, count, result) {
  const { report: details } = result
  const lines = [
    `этаж ${floorId}: фигур ${details.shapeCount}, юнитов ${count}, ` +
      `без подписи ${details.unlabeledShapes.length}`,
  ]

  if (details.unmatchedLabels.length) {
    lines.push(`  без помещения: ${details.unmatchedLabels.join(' | ')}`)
  }
  for (const shape of details.unlabeledShapes) {
    lines.push(
      `  фигура ${shape.index}: ${Math.round(shape.bbox.x + shape.bbox.width / 2)},` +
        `${Math.round(shape.bbox.y + shape.bbox.height / 2)} ` +
        `(${Math.round(shape.bbox.width)}×${Math.round(shape.bbox.height)})`,
    )
  }
  if (details.appliedOverrides.length) {
    lines.push(`  ручные: ${details.appliedOverrides.join(', ')}`)
  }
  if (details.missedOverrides.length) {
    lines.push(`  ручные НЕ найдены: ${details.missedOverrides.join(', ')}`)
  }
  if (details.appliedPodiums.length) {
    lines.push(`  подиумы: ${details.appliedPodiums.join(', ')}`)
  }
  if (details.missedPodiums.length) {
    lines.push(`  подиумы НЕ найдены: ${details.missedPodiums.join(', ')}`)
  }

  const suspicious = details.matches.filter((match) => match.mode === 'snap' || match.offset > 220)
  for (const match of suspicious) {
    lines.push(
      `  проверь: «${match.label}» → фигура ${match.shapeIndex} (${match.mode}, ` +
        `центр в ${match.offset})`,
    )
  }

  console.log(lines.join('\n'))
}

/**
 * @param {string} floorId
 * @param {Awaited<ReturnType<typeof buildCuratedSchemeUnits>>} result
 */
function reportCurated(floorId, result) {
  const { report: details } = result
  const lines = [
    `этаж ${floorId} (куратор): фигур ${details.shapeCount}, помещений ${result.units.length}`,
  ]

  if (details.appliedMarks.length) {
    lines.push(`  применены: ${details.appliedMarks.join(', ')}`)
  }
  if (details.missedMarks.length) {
    lines.push(`  фигура НЕ НАЙДЕНА для: ${details.missedMarks.join(', ')}`)
  }
  if (details.takenMarks.length) {
    lines.push(`  фигура уже занята автосопоставлением: ${details.takenMarks.join(', ')}`)
  }

  console.log(lines.join('\n'))
}

/**
 * @param {Record<string, unknown[]>} floors
 * @returns {string}
 */
function renderDataFile(floors) {
  return [
    '/**',
    ' * Данные помещений для страницы `/map`.',
    ' *',
    ' * Файл сгенерирован `scripts/scheme/build-units.mjs` — вручную не редактировать.',
    ' * Источник — SVG-схемы этажей из макета Figma; после нового экспорта повторить генерацию.',
    ' */',
    "import type { SchemeUnit } from '#shared/types/scheme'",
    '',
    '/** Помещения по id этажей (`0`…`6`, парковки `-2`/`-3`; `-4` — статичная схема). */',
    `export const schemeFloorUnits: Record<string, SchemeUnit[]> = ${JSON.stringify(floors, null, 2)}`,
    '',
  ].join('\n')
}

const { src, only } = parseArgs(process.argv.slice(2))
if (!src) {
  console.error(
    'Укажи каталог с исходными SVG: --src="C:/Users/Mike/Downloads/выгрузка карт/выгрузка карт/svg"',
  )
  process.exit(1)
}

mkdirSync(OUT_DIR, { recursive: true })

/** @type {Record<string, unknown[]>} */
const floors = {}
const summary = []

for (const [floorId, outputFile] of Object.entries(OUTPUT_FILES)) {
  const update = !only || only.has(floorId)
  const outputPath = join(OUT_DIR, outputFile)

  // Этаж вне `--only` собирается из уже готового файла: данные не меняются.
  const markup = update
    ? normalizeLabelRuns(
        addFontFallback(readFileSync(join(src, sourceFileName(src, floorId)), 'utf8')),
      )
    : readFileSync(outputPath, 'utf8')

  if (update) {
    writeFileSync(outputPath, markup)
  }

  const sourceNote = update ? '' : ' (текущий файл)'

  if (STATIC_FLOORS.has(floorId)) {
    continue
  }

  const marks = CURATED_UNITS[floorId] ?? []

  // Парковочные этажи: мест на плане сотни, поэтому только кураторские зоны.
  if (CURATED_ONLY_FLOORS.has(floorId)) {
    const curated = buildCuratedSchemeUnits(markup, { floorId, marks })
    floors[floorId] = curated.units
    reportCurated(floorId, curated)
    summary.push(`floor ${floorId}: ${curated.units.length} куратор${sourceNote}`)
    continue
  }

  const result = buildSchemeUnits(markup, {
    floorId,
    excludedLabels: [...SCHEME_EXCLUDED_LABELS, ...(EXCLUDED_LABELS[floorId] ?? [])],
    overrides: MANUAL_UNITS[floorId] ?? [],
    podiums: MANUAL_PODIUMS[floorId] ?? [],
  })
  const curated = marks.length
    ? buildCuratedSchemeUnits(markup, {
        floorId,
        marks,
        idOffset: result.units.length,
        // Метка на фигуре, которую уже забрало автосопоставление, дала бы двойника.
        takenPaths: result.units.map((unit) => unit.path),
      })
    : null

  floors[floorId] = curated ? [...result.units, ...curated.units] : result.units
  report(floorId, result.units.length, result)

  if (curated) {
    reportCurated(floorId, curated)
  }

  summary.push(
    `floor ${floorId}: ${result.units.length + (curated?.units.length ?? 0)}${sourceNote}`,
  )
}

// JSON.stringify пишет не тот формат, что требует `lint:all`, — вычитаем prettier'ом.
const prettierConfig = (await resolveConfig(DATA_FILE)) ?? {}
writeFileSync(
  DATA_FILE,
  await format(renderDataFile(floors), {
    ...prettierConfig,
    parser: 'typescript',
    filepath: DATA_FILE,
  }),
)
console.log(`\n${summary.join(' · ')}`)
console.log(`\nSVG: ${OUT_DIR}`)
console.log(`данные: ${DATA_FILE}`)

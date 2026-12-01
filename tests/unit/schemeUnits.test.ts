import { describe, expect, it } from 'vitest'
import {
  buildSchemeUnits,
  isComingSoonLabel,
  normalizeSchemeLabel,
  parseSchemeStyles,
  parseSchemeSvg,
  pathBBox,
  pointsToPath,
  rectToPath,
} from '../../shared/utils/schemeUnits'

const SHAPE_SIZE = 100
const SHAPE_STEP = 150

/** Схема-фикстура: группа помещений и подписи с известными координатами. */
function schemeWithUnits(
  shapeCount: number,
  labels: Array<{ text: string; x: number; y: number }>,
) {
  const shapes = Array.from({ length: shapeCount }, (_, index) => {
    const x = (index % 5) * SHAPE_STEP
    const y = Math.floor(index / 5) * SHAPE_STEP
    return `<rect class="st0" x="${x}" y="${y}" width="${SHAPE_SIZE}" height="${SHAPE_SIZE}"/>`
  })

  const texts = labels
    .map(
      (label) =>
        `<text transform="translate(${label.x} ${label.y})" class="st4">` +
        `<tspan x="0" y="0">${label.text}</tspan></text>`,
    )
    .join('')

  return (
    '<svg viewBox="0 0 2000 2000">' +
    '<style type="text/css">.st0{fill:#FFFFFF;}.st4{font-family:Mont-Bold;font-size:20px;}</style>' +
    `<g class="st17">${shapes.join('')}</g>` +
    `<g class="st9">${texts}</g>` +
    '</svg>'
  )
}

const center = (index: number): [number, number] => [
  (index % 5) * SHAPE_STEP + SHAPE_SIZE / 2,
  Math.floor(index / 5) * SHAPE_STEP + SHAPE_SIZE / 2,
]

/**
 * Схема-конфликт: подпись `SILVER &SILVER` стоит внутри левой фигуры, а подпись
 * `585*ЗОЛОТОЙ` — выше и ближе к ней, чем к своей фигуре справа.
 */
function schemeWithLabelConflict(): string {
  const shapes = [
    '<rect class="st0" x="0" y="0" width="100" height="100"/>',
    '<rect class="st0" x="140" y="0" width="100" height="100"/>',
    ...Array.from(
      { length: 20 },
      (_, index) =>
        `<rect class="st0" x="${2000 + (index % 5) * 120}" y="${
          2000 + Math.floor(index / 5) * 120
        }" width="100" height="100"/>`,
    ),
  ]

  const texts =
    '<text transform="translate(110 10)" class="st4"><tspan x="0" y="0">585*ЗОЛОТОЙ</tspan></text>' +
    '<text transform="translate(50 50)" class="st4"><tspan x="0" y="0">SILVER &amp;SILVER</tspan></text>'

  return (
    '<svg viewBox="0 0 3000 3000">' +
    '<style type="text/css">.st0{fill:#FFFFFF;}.st4{font-family:Mont-Bold;font-size:20px;}</style>' +
    `<g class="st17">${shapes.join('')}</g>` +
    `<g class="st9">${texts}</g>` +
    '</svg>'
  )
}

const labels = [
  { text: 'BEFREE', ...pointToObject(0) },
  { text: 'СКОРО ОТКРЫТИЕ', ...pointToObject(1) },
  { text: 'ТУАЛЕТ', ...pointToObject(2) },
]

function pointToObject(index: number) {
  const [x, y] = center(index)
  return { x, y }
}

describe('parseSchemeSvg', () => {
  it('разбирает вложенные узлы и текст подписей', () => {
    const root = parseSchemeSvg(
      '<svg><g class="a"><rect x="1" y="2" width="3" height="4"/></g>' +
        '<text transform="translate(5 6)"><tspan>МАГАЗИН</tspan></text></svg>',
    )
    const svg = root.children[0]
    const g = svg?.children.find((node) => node.name === 'g')

    expect(g?.children[0]?.name).toBe('rect')
    expect(g?.children[0]?.attributes.width).toBe('3')
    expect(svg?.children.some((node) => node.name === 'text')).toBe(true)
  })
})

describe('parseSchemeStyles', () => {
  it('собирает заливку и размер шрифта классов', () => {
    const styles = parseSchemeStyles(
      '<style>.st0{fill:#FFFFFF;}.st4{font-family:Mont;font-size:20px;}</style>',
    )

    expect(styles.get('st0')?.fill).toBe('#FFFFFF')
    expect(styles.get('st4')?.fontSize).toBe(20)
  })
})

describe('pathBBox', () => {
  it('считает габарит по командам пути', () => {
    expect(pathBBox('M0,0h100v50H0Z')).toEqual({ x: 0, y: 0, width: 100, height: 50 })
  })

  it('учитывает относительные кривые', () => {
    const bbox = pathBBox('M10,10c10,0 20,10 20,20')

    expect(bbox?.x).toBe(10)
    expect(bbox?.y).toBe(10)
    expect(bbox?.width).toBe(20)
    expect(bbox?.height).toBe(20)
  })

  it('не падает на пустом пути', () => {
    expect(pathBBox('')).toBeNull()
  })
})

describe('геометрия помещения', () => {
  it('прямоугольник превращается в замкнутый path', () => {
    expect(rectToPath(1, 2, 3, 4)).toBe('M1,2h3v4h-3Z')
  })

  it('точки polygon превращаются в path', () => {
    expect(pointsToPath('0,0 10,0 10,10')).toBe('M0,0L10,0L10,10Z')
    expect(pointsToPath('0,0 10,0')).toBeNull()
  })
})

describe('normalizeSchemeLabel', () => {
  it('склеивает tspan-ы и раскрывает сущности', () => {
    expect(normalizeSchemeLabel('S PARFUM &amp;\n  COSMETICS')).toBe('S PARFUM & COSMETICS')
    expect(normalizeSchemeLabel('  <tspan>ДЕТСКИЙ</tspan>&#160;<tspan>МИР</tspan> ')).toBe(
      'ДЕТСКИЙ МИР',
    )
  })
})

describe('isComingSoonLabel', () => {
  it('распознаёт «скоро открытие» в любом регистре', () => {
    expect(isComingSoonLabel('СКОРО ОТКРЫТИЕ')).toBe(true)
    expect(isComingSoonLabel('скоро открытие')).toBe(true)
    expect(isComingSoonLabel('LOFT')).toBe(false)
  })
})

describe('buildSchemeUnits', () => {
  it('связывает подписи с помещениями и выставляет статус', () => {
    const { units, report } = buildSchemeUnits(schemeWithUnits(20, labels), { floorId: '2' })

    expect(units).toHaveLength(2)
    expect(units[0]).toMatchObject({
      id: 'f2-1',
      name: 'BEFREE',
      status: 'open',
      bbox: { x: 0, y: 0, width: 100, height: 100 },
    })
    expect(units[1]).toMatchObject({ id: 'f2-2', name: 'Скоро открытие', status: 'coming-soon' })
    expect(units[0]?.path).toMatch(/^M0,0h100v100h-100Z$/)
    expect(report.shapeCount).toBe(20)
    expect(report.unlabeledShapes).toHaveLength(18)
  })

  it('не делает помещение из подписи удобства', () => {
    const { units } = buildSchemeUnits(schemeWithUnits(20, labels), { floorId: '2' })

    expect(units.map((unit) => unit.name)).not.toContain('ТУАЛЕТ')
  })

  it('сортирует помещения сверху вниз и слева направо', () => {
    const { units } = buildSchemeUnits(
      schemeWithUnits(20, [
        { text: 'ZARINA', x: 50, y: 180 },
        { text: 'MANGO', x: 50, y: 30 },
        { text: 'MAAG', x: 200, y: 30 },
      ]),
      { floorId: '2' },
    )

    expect(units.map((unit) => unit.name)).toEqual(['MANGO', 'MAAG', 'ZARINA'])
  })

  it('добавляет помещения из ручных правок и сообщает о промахах', () => {
    const [x, y] = center(3)
    const { units, report } = buildSchemeUnits(schemeWithUnits(20, labels), {
      floorId: '2',
      overrides: [
        { label: 'МОСКОВСКИЙ ПОСТАМАТ', at: [x, y] },
        { label: 'НЕТ ТАКОГО', at: [9000, 9000] },
      ],
    })

    expect(units.map((unit) => unit.name)).toContain('МОСКОВСКИЙ ПОСТАМАТ')
    expect(report.appliedOverrides).toEqual(['МОСКОВСКИЙ ПОСТАМАТ'])
    expect(report.missedOverrides).toEqual(['НЕТ ТАКОГО'])
  })

  it('не отдаёт соседу фигуру, внутри которой стоит чужая подпись', () => {
    const { units, report } = buildSchemeUnits(schemeWithLabelConflict(), { floorId: '1' })

    // Подпись «585*ЗОЛОТОЙ» ближе к левой фигуре, но там уже подпись SILVER:
    // помещение остаётся за ней, сосед получает свою фигуру справа.
    expect(units.map((unit) => unit.name)).toEqual(['SILVER &SILVER', '585*ЗОЛОТОЙ'])
    expect(units.map((unit) => unit.bbox.x)).toEqual([0, 140])
    expect(report.unmatchedLabels).not.toContain('SILVER &SILVER')
  })

  it('привязывает номер подиума к помещению по точке', () => {
    const [x, y] = center(1)
    const { units, report } = buildSchemeUnits(schemeWithUnits(20, labels), {
      floorId: '2',
      podiums: [
        { podium: 'K2_1', at: [x, y] },
        { podium: 'НЕТ', at: [9000, 9000] },
      ],
    })

    expect(units.find((unit) => unit.podium === 'K2_1')?.name).toBe('Скоро открытие')
    expect(report.appliedPodiums).toEqual(['K2_1'])
    expect(report.missedPodiums).toEqual(['НЕТ'])
  })

  it('на статичной схеме без группы помещений юнитов нет', () => {
    const { units, report } = buildSchemeUnits(
      '<svg viewBox="0 0 100 100"><rect class="st0" x="0" y="0" width="50" height="50"/></svg>',
      { floorId: '6' },
    )

    expect(units).toEqual([])
    expect(report.shapeCount).toBe(0)
  })

  it('пропускает мелкие фигуры и незалитые контуры', () => {
    const { units } = buildSchemeUnits(
      schemeWithUnits(20, []).replace(
        '</g><g class="st9">',
        '<rect class="st0" x="1000" y="1000" width="5" height="5"/>' +
          '<path class="st5" d="M1200,1200h100v100h-100Z"/></g><g class="st9">',
      ),
      { floorId: '2' },
    )

    expect(units).toEqual([])
  })
})

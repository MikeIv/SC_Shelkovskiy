import { describe, expect, it } from 'vitest'
import {
  buildCuratedSchemeUnits,
  buildSchemeUnits,
  circleToPath,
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

  it('окружность превращается в path из двух дуг', () => {
    expect(circleToPath(100, 50, 10)).toBe('M90,50a10,10 0 1,0 20,0a10,10 0 1,0 -20,0Z')
    expect(circleToPath(100, 50, 0)).toBeNull()
  })
})

/** План парковки: подложка, машиноместа, зона услуг polygon и круглый аттракцион. */
function schemeWithZones(): string {
  const spots = Array.from(
    { length: 30 },
    (_, index) =>
      `<rect class="st0" x="${100 + (index % 6) * 60}" y="${100 + Math.floor(index / 6) * 40}" width="50" height="30"/>`,
  )

  return (
    '<svg viewBox="0 0 2000 2000">' +
    '<style type="text/css">.st0{fill:#FFFFFF;}.st1{fill:#289448;}.st2{fill:#3E6EAF;}</style>' +
    '<rect class="st0" x="0" y="0" width="2000" height="2000"/>' +
    `<g class="st17">${spots.join('')}</g>` +
    '<polygon class="st1" points="200,400 400,400 400,900 200,900"/>' +
    '<rect class="st2" x="1200" y="300" width="200" height="100"/>' +
    '<circle class="st2" cx="1500" cy="800" r="40"/>' +
    '</svg>'
  )
}

describe('buildCuratedSchemeUnits', () => {
  it('берёт наименьшую фигуру, содержащую точку, и не трогает машиноместа', () => {
    const { units, report } = buildCuratedSchemeUnits(schemeWithZones(), {
      floorId: '-2',
      marks: [
        { label: '13 DETAILING & CAR WASH', at: [300, 600] },
        { label: 'ЦЕНТР ДООСНАЩЕНИЯ', at: [1300, 350] },
      ],
    })

    expect(units.map((unit) => unit.name)).toEqual(['13 DETAILING & CAR WASH', 'ЦЕНТР ДООСНАЩЕНИЯ'])
    expect(units[0]?.id).toBe('f-2-1')
    expect(units[0]?.bbox).toEqual({ x: 200, y: 400, width: 200, height: 500 })
    expect(report.appliedMarks).toHaveLength(2)
    expect(report.missedMarks).toEqual([])
  })

  it('находит круг, продолжает нумерацию id и сообщает о промахе', () => {
    const { units, report } = buildCuratedSchemeUnits(schemeWithZones(), {
      floorId: '5',
      idOffset: 42,
      marks: [
        { label: 'КАРУСЕЛЬ', at: [1500, 800] },
        { label: 'НЕТ ТАКОГО', at: [900, 900] },
      ],
    })

    expect(units).toHaveLength(1)
    expect(units[0]?.path).toMatch(/^M1460,800a40,40/)
    expect(units[0]?.id).toBe('f5-43')
    // Точка в пустом коридоре не должна превращать подложку этажа в помещение.
    expect(report.missedMarks).toEqual(['НЕТ ТАКОГО'])
  })

  it('угол габарита круга попаданием не считается', () => {
    const { units, report } = buildCuratedSchemeUnits(schemeWithZones(), {
      floorId: '-2',
      // Круг `cx=1500, cy=800, r=40`: точка внутри bbox, но вне окружности.
      marks: [{ label: 'КАРУСЕЛЬ', at: [1462, 762] }],
    })

    expect(units).toEqual([])
    expect(report.missedMarks).toEqual(['КАРУСЕЛЬ'])
  })

  it('пропускает метку на фигуре, которую уже заняло автосопоставление', () => {
    const markup = schemeWithSpans('<tspan x="0" y="0">ZARA</tspan>')
    const auto = buildSchemeUnits(markup, { floorId: '1' })

    expect(auto.units.map((unit) => unit.name)).toEqual(['ZARA'])

    const { units, report } = buildCuratedSchemeUnits(markup, {
      floorId: '1',
      idOffset: auto.units.length,
      // Точка — в том же квадрате 100×100, что забрала подпись ZARA.
      marks: [{ label: 'ZARA', at: [50, 50] }],
      takenPaths: auto.units.map((unit) => unit.path),
    })

    expect(units).toEqual([])
    expect(report.takenMarks).toEqual(['ZARA'])
    expect(report.appliedMarks).toEqual([])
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

/** Схема, где подпись набрана фрагментами: старый экспорт — строками, новый — глифами. */
function schemeWithSpans(spans: string): string {
  const shapes = Array.from(
    { length: 20 },
    (_, index) =>
      `<rect class="st0" x="${(index % 5) * SHAPE_STEP}" y="${Math.floor(index / 5) * SHAPE_STEP}" width="${SHAPE_SIZE}" height="${SHAPE_SIZE}"/>`,
  )

  return (
    '<svg viewBox="0 0 2000 2000">' +
    '<style type="text/css">.st0{fill:#FFFFFF;}.st4{font-family:Mont-Bold;font-size:20px;}</style>' +
    `<g class="st17">${shapes.join('')}</g>` +
    `<g class="st9"><text transform="translate(50 50)" class="st4">${spans}</text></g>` +
    '</svg>'
  )
}

describe('подпись из tspan-ов', () => {
  it('склеивает фрагменты глифов и сохраняет пробел отдельным tspan-ом', () => {
    const { units } = buildSchemeUnits(
      schemeWithSpans(
        '<tspan x="0" y="0">TEZ</tspan><tspan class="st5" x="18.08" y="0"> </tspan>' +
          '<tspan class="st6" x="20.27" y="0">T</tspan><tspan x="26.16" y="0">OUR</tspan>' +
          '<tspan x="6.28" y="20">РЕ</tspan><tspan class="st7" x="18.65" y="20">Г</tspan>' +
          '<tspan x="23.12" y="20">ЛЕ</tspan><tspan class="st8" x="36.9" y="20">Т</tspan>',
      ),
      { floorId: '0' },
    )

    expect(units.map((unit) => unit.name)).toEqual(['TEZ TOUR РЕГЛЕТ'])
  })

  it('склеивает фрагменты одной строки, если пробел стоит внутри фрагмента', () => {
    const { units } = buildSchemeUnits(
      schemeWithSpans(
        '<tspan class="st5" x="0" y="0">Я</tspan><tspan x="26.56" y="0">РМАРК</tspan>' +
          '<tspan class="st6" x="169.76" y="0">А</tspan><tspan x="-10.76" y="45.95">F</tspan>' +
          '<tspan x="10.36" y="45.95">OOD CIT</tspan><tspan class="st7" x="182.08" y="45.95">Y</tspan>',
      ),
      { floorId: '1' },
    )

    expect(units.map((unit) => unit.name)).toEqual(['ЯРМАРКА FOOD CITY'])
  })

  it('разделяет пробелом строки подписи', () => {
    const { units } = buildSchemeUnits(
      schemeWithSpans(
        '<tspan x="0" y="0">РУССКИЙ</tspan><tspan x="0" y="17">СТАНДАРТ</tspan>' +
          '<tspan x="0" y="34">БАНК</tspan>',
      ),
      { floorId: '0' },
    )

    expect(units.map((unit) => unit.name)).toEqual(['РУССКИЙ СТАНДАРТ БАНК'])
  })

  it('не склеивает строки, если экспорт отформатирован отступами', () => {
    const { units } = buildSchemeUnits(
      schemeWithSpans(
        '\n        <tspan x="0" y="0">РУССКИЙ</tspan>\n' +
          '        <tspan x="0" y="17">СТАНДАРТ</tspan>\n' +
          '        <tspan x="0" y="34">БАНК</tspan>\n      ',
      ),
      { floorId: '0' },
    )

    expect(units.map((unit) => unit.name)).toEqual(['РУССКИЙ СТАНДАРТ БАНК'])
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

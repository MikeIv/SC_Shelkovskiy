/**
 * Разбор SVG-схем этажей из Figma: поиск группы помещений, связывание помещений
 * с подписями и подготовка геометрии для `SchemeUnit`.
 *
 * Используется генератором `scripts/scheme/build-units.mjs` (Node) и unit-тестами.
 * Здесь нет DOM и зависимостей: SVG разбирается регулярным парсером тегов.
 */
import type { SchemeUnit } from '#shared/types/scheme'

/** Узел разобранного SVG. `text` — текст между тегами (для `<text>`/`<tspan>`). */
export type SchemeSvgNode = {
  name: string
  attributes: Record<string, string>
  text: string
  children: SchemeSvgNode[]
}

/** Геометрические примитивы, из которых состоят помещения. */
export type SchemeSvgShapeKind = 'rect' | 'polygon' | 'polyline' | 'path' | 'circle'

/** Габарит в координатах этажа. */
export type SchemeBBox = {
  x: number
  y: number
  width: number
  height: number
}

/** Помещение-кандидат из группы помещений. */
export type SchemeSvgShape = {
  /** Порядок фигуры внутри группы — для ручных правок. */
  index: number
  kind: SchemeSvgShapeKind
  /** Геометрия в виде SVG path. */
  path: string
  bbox: SchemeBBox
  /** Углы фигуры для точной проверки попадания (у path — только bbox). */
  points?: Array<[number, number]>
  /** Окружность: попадание считается по радиусу, bbox здесь груб. */
  circle?: { cx: number; cy: number; radius: number }
}

/** Подпись на схеме: текст и точка привязки (левый край строки). */
export type SchemeSvgLabel = {
  text: string
  x: number
  y: number
  fontSize: number
}

/** Стили классов из `<style>` (`.st11 { fill: #fff }`). */
export type SchemeSvgStyles = Map<string, { fill?: string; fontSize?: number }>

/** Ручное дополнение: подпись и точка внутри нужной фигуры. */
export type SchemeUnitOverride = {
  label: string
  at: [number, number]
}

/** Номер подиума из админки и точка внутри его фигуры на схеме. */
export type SchemeUnitPodium = {
  podium: string
  at: [number, number]
}

export type BuildSchemeUnitsOptions = {
  floorId: string
  /** Подписи, которые не являются арендаторами (входы, гардероб, туалеты). */
  excludedLabels?: readonly string[]
  overrides?: readonly SchemeUnitOverride[]
  /** Номера подиумов: различают помещения с одинаковым названием на этаже. */
  podiums?: readonly SchemeUnitPodium[]
}

export type BuildSchemeUnitsReport = {
  /** Сколько фигур в группе помещений. */
  shapeCount: number
  /** Подписи, для которых не нашлось помещения. */
  unmatchedLabels: string[]
  /** Помещения без подписи — кандидаты в ручные правки. */
  unlabeledShapes: Array<{ index: number; bbox: SchemeBBox }>
  /** Сработавшие ручные правки. */
  appliedOverrides: string[]
  /** Ручные правки, которые не нашли фигуру. */
  missedOverrides: string[]
  /** Подиумы, привязанные к помещению. */
  appliedPodiums: string[]
  /** Подиумы, для которых не нашлось помещения в указанной точке. */
  missedPodiums: string[]
  /** Сопоставления для QA: как связана подпись и насколько далеко от центра фигуры. */
  matches: Array<{ label: string; shapeIndex: number; mode: 'contains' | 'snap'; offset: number }>
}

export type BuildSchemeUnitsResult = {
  units: SchemeUnit[]
  report: BuildSchemeUnitsReport
}

/** Кураторское помещение: подпись и точка внутри нужной фигуры. */
export type SchemeUnitMark = {
  label: string
  at: readonly [number, number]
}

export type BuildCuratedSchemeUnitsOptions = {
  floorId: string
  marks: readonly SchemeUnitMark[]
  /** Смещение нумерации id — когда на этаже уже есть автосопоставленные помещения. */
  idOffset?: number
  /**
   * Контуры помещений автосопоставления: такая фигура уже занята, и метка не
   * должна создать её двойника. Сравнение по `path` — индексы фигур в двух
   * проходах разные (группа помещений против всего документа).
   */
  takenPaths?: readonly string[]
}

export type BuildCuratedSchemeUnitsResult = {
  units: SchemeUnit[]
  report: {
    /** Сколько заполненных фигур нашлось во всём документе. */
    shapeCount: number
    appliedMarks: string[]
    missedMarks: string[]
    /** Метки, чья фигура уже занята автосопоставлением: пропущены, чтобы не дублировать помещение. */
    takenMarks: string[]
  }
}

/** Минимальные размеры помещений: мельче — декор, иконки, колонны. */
const MIN_SHAPE_WIDTH = 15
const MIN_SHAPE_HEIGHT = 15
/** Минимальное число фигур в группе, чтобы считать её схемой помещений. */
const MIN_GROUP_SHAPES = 20
/** Насколько подпись может стоять вне помещения (подпись-логотип рядом с зоной). */
const LABEL_SNAP_DISTANCE = 40
/** Строки подписи в экспорте стоят через ≥14px; меньше этого зазора — одна строка. */
const LABEL_LINE_TOLERANCE = 4
/** Доля плана, крупнее которой фигура считается подложкой, а не помещением. */
const MAX_PLAN_AREA_SHARE = 0.5

/** Подписи, которые никогда не становятся помещениями-арендаторами. */
export const SCHEME_EXCLUDED_LABELS: readonly string[] = [
  'АВТОВОКЗАЛ',
  'ВХОД В ТРЦ',
  'ВХОД',
  'ВЫХОД',
  'ГАРДЕРОБ',
  'ТУАЛЕТ',
  'ЛИФТ',
  'ЭСКАЛАТОР',
]

const SHAPE_KINDS: readonly SchemeSvgShapeKind[] = ['rect', 'polygon', 'polyline', 'path']
/**
 * Кураторские помещения ищутся и по кругам: мойка, карусель и подобные объекты
 * нарисованы окружностью. В автосопоставлении кругов нет — иначе колонны и
 * пиктограммы перехватили бы подписи магазинов.
 */
const CURATED_SHAPE_KINDS: readonly SchemeSvgShapeKind[] = [...SHAPE_KINDS, 'circle']
const TAG_RE = /<(\/?)([A-Za-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
}

function readAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {}
  const re = /([\w:-]+)="([^"]*)"/g
  let match = re.exec(source)
  while (match) {
    attributes[match[1]!] = decodeEntities(match[2]!)
    match = re.exec(source)
  }
  return attributes
}

/** Разбирает SVG в дерево узлов (без пространств имён и комментариев). */
export function parseSchemeSvg(markup: string): SchemeSvgNode {
  const root: SchemeSvgNode = { name: '#root', attributes: {}, text: '', children: [] }
  const stack: SchemeSvgNode[] = [root]
  const re = new RegExp(TAG_RE.source, 'g')
  let lastIndex = 0
  let match = re.exec(markup)

  while (match) {
    const chunk = markup.slice(lastIndex, match.index)
    if (chunk) {
      stack[stack.length - 1]!.text += chunk
    }

    if (match[1] === '/') {
      if (stack.length > 1) {
        stack.pop()
      }
      lastIndex = re.lastIndex
      match = re.exec(markup)
      continue
    }

    const node: SchemeSvgNode = {
      name: match[2]!,
      attributes: readAttributes(match[3] ?? ''),
      text: '',
      children: [],
    }
    stack[stack.length - 1]!.children.push(node)

    if (match[4] !== '/') {
      stack.push(node)
    }

    lastIndex = re.lastIndex
    match = re.exec(markup)
  }

  return root
}

/** Собирает карту классов из блока `<style>`: заливку и размер шрифта. */
export function parseSchemeStyles(markup: string): SchemeSvgStyles {
  const styles: SchemeSvgStyles = new Map()
  const styleBlocks = [...markup.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(
    (m) => m[1] ?? '',
  )

  for (const block of styleBlocks) {
    const ruleRe = /([^{}]+)\{([^{}]*)\}/g
    let rule = ruleRe.exec(block)
    while (rule) {
      const selectors = (rule[1] ?? '').split(',')
      const body = rule[2] ?? ''
      const fill = body.match(/fill:\s*([^;]+)/)?.[1]?.trim()
      const fontSizeRaw = body.match(/font-size:\s*([\d.]+)px/)?.[1]
      const fontSize = fontSizeRaw ? Number(fontSizeRaw) : undefined

      for (const selector of selectors) {
        const className = selector.trim().replace(/^\./, '')
        if (!className) {
          continue
        }
        const current = styles.get(className) ?? {}
        if (fill) {
          current.fill = fill
        }
        if (fontSize) {
          current.fontSize = Math.max(current.fontSize ?? 0, fontSize)
        }
        styles.set(className, current)
      }
      rule = ruleRe.exec(block)
    }
  }

  return styles
}

function classNames(node: SchemeSvgNode): string[] {
  return (node.attributes.class ?? '').trim().split(/\s+/).filter(Boolean)
}

function shapeFill(styles: SchemeSvgStyles, node: SchemeSvgNode): string | undefined {
  for (const className of classNames(node)) {
    const fill = styles.get(className)?.fill
    if (fill) {
      return fill
    }
  }
  return node.attributes.fill
}

function shapeFontSize(styles: SchemeSvgStyles, node: SchemeSvgNode): number {
  for (const className of classNames(node)) {
    const size = styles.get(className)?.fontSize
    if (size) {
      return size
    }
  }
  return 16
}

function numberAttr(node: SchemeSvgNode, name: string, fallback = 0): number {
  const value = Number(node.attributes[name])
  return Number.isFinite(value) ? value : fallback
}

function numbersOf(source: string): number[] {
  return [...source.matchAll(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)].map((m) => Number(m[0]))
}

/** Габарит пути: консервативная оценка по опорным точкам всех команд. */
export function pathBBox(d: string): SchemeBBox | null {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g)
  if (!tokens?.length) {
    return null
  }

  let cursor = 0
  let command = ''
  let currentX = 0
  let currentY = 0
  let startX = 0
  let startY = 0
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const addPoint = (x: number, y: number): void => {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  const next = (): number => Number(tokens[cursor++])

  while (cursor < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[cursor]!)) {
      command = tokens[cursor++]!
    }

    const relative = command === command.toLowerCase()
    const upper = command.toUpperCase()

    if (upper === 'Z') {
      currentX = startX
      currentY = startY
      continue
    }
    if (upper === 'M') {
      const x = next()
      const y = next()
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      startX = currentX
      startY = currentY
      addPoint(currentX, currentY)
      command = relative ? 'l' : 'L'
      continue
    }
    if (upper === 'L') {
      const x = next()
      const y = next()
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'H') {
      const x = next()
      currentX = relative ? currentX + x : x
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'V') {
      const y = next()
      currentY = relative ? currentY + y : y
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'C') {
      const x1 = next()
      const y1 = next()
      const x2 = next()
      const y2 = next()
      const x = next()
      const y = next()
      addPoint(relative ? currentX + x1 : x1, relative ? currentY + y1 : y1)
      addPoint(relative ? currentX + x2 : x2, relative ? currentY + y2 : y2)
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'S' || upper === 'Q') {
      const x1 = next()
      const y1 = next()
      const x = next()
      const y = next()
      addPoint(relative ? currentX + x1 : x1, relative ? currentY + y1 : y1)
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'T') {
      const x = next()
      const y = next()
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      addPoint(currentX, currentY)
      continue
    }
    if (upper === 'A') {
      const radiusX = next()
      const radiusY = next()
      next()
      next()
      next()
      const x = next()
      const y = next()
      currentX = relative ? currentX + x : x
      currentY = relative ? currentY + y : y
      addPoint(currentX - radiusX, currentY - radiusY)
      addPoint(currentX + radiusX, currentY + radiusY)
      addPoint(currentX, currentY)
      continue
    }

    cursor++
  }

  if (!Number.isFinite(minX)) {
    return null
  }

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

/** Прямоугольник в виде path (прямые углы). */
export function rectToPath(x: number, y: number, width: number, height: number): string {
  const round = (value: number): number => Math.round(value * 100) / 100
  return `M${round(x)},${round(y)}h${round(width)}v${round(height)}h-${round(width)}Z`
}

/** Набор точек `polygon`/`polyline` в виде path. */
export function pointsToPath(points: string): string | null {
  const numbers = numbersOf(points)
  if (numbers.length < 6) {
    return null
  }

  const round = (value: number): number => Math.round(value * 100) / 100
  const segments: string[] = []
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    const x = round(numbers[i]!)
    const y = round(numbers[i + 1]!)
    segments.push(`${i === 0 ? 'M' : 'L'}${x},${y}`)
  }
  return `${segments.join('')}Z`
}

/** Окружность в виде path из двух дуг (аттракционы и мойки рисуются кругом). */
export function circleToPath(cx: number, cy: number, radius: number): string | null {
  if (!(radius > 0)) {
    return null
  }

  const round = (value: number): number => Math.round(value * 100) / 100

  return (
    `M${round(cx - radius)},${round(cy)}` +
    `a${round(radius)},${round(radius)} 0 1,0 ${round(radius * 2)},0` +
    `a${round(radius)},${round(radius)} 0 1,0 ${round(-radius * 2)},0Z`
  )
}

function shapeBBox(node: SchemeSvgNode): SchemeBBox | null {
  switch (node.name) {
    case 'rect': {
      const width = numberAttr(node, 'width')
      const height = numberAttr(node, 'height')
      if (width <= 0 || height <= 0) {
        return null
      }
      return { x: numberAttr(node, 'x'), y: numberAttr(node, 'y'), width, height }
    }
    case 'polygon':
    case 'polyline': {
      const numbers = numbersOf(node.attributes.points ?? '')
      if (numbers.length < 6) {
        return null
      }
      const xs: number[] = []
      const ys: number[] = []
      for (let i = 0; i + 1 < numbers.length; i += 2) {
        xs.push(numbers[i]!)
        ys.push(numbers[i + 1]!)
      }
      const x = Math.min(...xs)
      const y = Math.min(...ys)
      return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
    }
    case 'path':
      return pathBBox(node.attributes.d ?? '')
    case 'circle': {
      const radius = numberAttr(node, 'r')
      if (radius <= 0) {
        return null
      }
      return {
        x: numberAttr(node, 'cx') - radius,
        y: numberAttr(node, 'cy') - radius,
        width: radius * 2,
        height: radius * 2,
      }
    }
    default:
      return null
  }
}

function toShapePath(node: SchemeSvgNode, bbox: SchemeBBox): string | null {
  switch (node.name) {
    case 'rect':
      return rectToPath(bbox.x, bbox.y, bbox.width, bbox.height)
    case 'polygon':
    case 'polyline':
      return pointsToPath(node.attributes.points ?? '')
    case 'path': {
      const d = (node.attributes.d ?? '').trim()
      if (!d) {
        return null
      }
      // Illustrator не всегда закрывает контур: заливка замыкает его неявно,
      // а для обводки при фокусе контур должен быть замкнут.
      return /z$/i.test(d) ? d : `${d}Z`
    }
    case 'circle':
      return circleToPath(numberAttr(node, 'cx'), numberAttr(node, 'cy'), numberAttr(node, 'r'))
    default:
      return null
  }
}

function shapePoints(node: SchemeSvgNode): Array<[number, number]> | undefined {
  if (node.name === 'rect') {
    const x = numberAttr(node, 'x')
    const y = numberAttr(node, 'y')
    const width = numberAttr(node, 'width')
    const height = numberAttr(node, 'height')
    return [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ]
  }
  if (node.name === 'polygon' || node.name === 'polyline') {
    const numbers = numbersOf(node.attributes.points ?? '')
    const points: Array<[number, number]> = []
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      points.push([numbers[i]!, numbers[i + 1]!])
    }
    return points.length >= 3 ? points : undefined
  }
  return undefined
}

function shapeCircle(node: SchemeSvgNode): SchemeSvgShape['circle'] {
  if (node.name !== 'circle') {
    return undefined
  }

  const radius = numberAttr(node, 'r')
  return radius > 0 ? { cx: numberAttr(node, 'cx'), cy: numberAttr(node, 'cy'), radius } : undefined
}

function isCandidateShape(
  node: SchemeSvgNode,
  styles: SchemeSvgStyles,
  kinds: readonly SchemeSvgShapeKind[] = SHAPE_KINDS,
): boolean {
  if (!kinds.includes(node.name as SchemeSvgShapeKind)) {
    return false
  }
  const fill = shapeFill(styles, node)
  if (!fill || fill === 'none') {
    return false
  }
  const bbox = shapeBBox(node)
  return Boolean(bbox && bbox.width >= MIN_SHAPE_WIDTH && bbox.height >= MIN_SHAPE_HEIGHT)
}

function collectShapes(
  group: SchemeSvgNode,
  styles: SchemeSvgStyles,
  kinds: readonly SchemeSvgShapeKind[] = SHAPE_KINDS,
): SchemeSvgShape[] {
  const shapes: SchemeSvgShape[] = []

  group.children.forEach((child) => {
    if (!isCandidateShape(child, styles, kinds)) {
      return
    }
    const bbox = shapeBBox(child)
    if (!bbox) {
      return
    }
    const path = toShapePath(child, bbox)
    if (!path) {
      return
    }
    shapes.push({
      index: shapes.length,
      kind: child.name as SchemeSvgShapeKind,
      path,
      bbox,
      points: shapePoints(child),
      circle: shapeCircle(child),
    })
  })

  return shapes
}

/**
 * Фигуры всего документа — для помещений, заданных вручную.
 * На парковке группа помещений это сотни мест, а зона мойки или центра
 * дооснащения лежит в другом слое, поэтому искать нужно по всей схеме.
 * Лист подложки (крупнее половины плана) отбрасывается: иначе промахнувшаяся
 * точка молча сделала бы кликабельным весь этаж.
 */
function collectDocumentShapes(root: SchemeSvgNode, styles: SchemeSvgStyles): SchemeSvgShape[] {
  const plan = planSize(root)
  const areaLimit = plan ? plan.width * plan.height * MAX_PLAN_AREA_SHARE : Infinity
  const shapes: SchemeSvgShape[] = []

  const visit = (node: SchemeSvgNode): void => {
    if (isCandidateShape(node, styles, CURATED_SHAPE_KINDS)) {
      const bbox = shapeBBox(node)
      const path = bbox ? toShapePath(node, bbox) : null

      if (bbox && path && bboxArea(bbox) <= areaLimit) {
        shapes.push({
          index: shapes.length,
          kind: node.name as SchemeSvgShapeKind,
          path,
          bbox,
          points: shapePoints(node),
          circle: shapeCircle(node),
        })
      }
    }

    node.children.forEach(visit)
  }

  visit(root)
  return shapes
}

/** Размер плана по `viewBox` — нужен, чтобы отсечь подложку этажа. */
function planSize(root: SchemeSvgNode): { width: number; height: number } | null {
  const svg = root.children.find((node) => node.name === 'svg') ?? root
  const parts = (svg.attributes.viewBox ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number)

  if (
    parts.length === 4 &&
    Number.isFinite(parts[2]!) &&
    Number.isFinite(parts[3]!) &&
    parts[2]! > 0 &&
    parts[3]! > 0
  ) {
    return { width: parts[2]!, height: parts[3]! }
  }

  return null
}

/** Ищет группу помещений: `<g>` с наибольшим числом заполненных фигур. */
export function detectUnitsGroup(
  root: SchemeSvgNode,
  styles: SchemeSvgStyles,
): SchemeSvgNode | null {
  let bestNode: SchemeSvgNode | null = null
  let bestCount = 0

  const visit = (node: SchemeSvgNode): void => {
    if (node.name === 'g') {
      const count = node.children.filter((child) => isCandidateShape(child, styles)).length
      if (count > bestCount) {
        bestCount = count
        bestNode = node
      }
    }
    node.children.forEach(visit)
  }

  visit(root)
  return bestNode && bestCount >= MIN_GROUP_SHAPES ? bestNode : null
}

/**
 * Подпись набрана `tspan`-ами: перенос строки в экспорте — это другой `y`, а
 * свежая выгрузка дополнительно режет строку на фрагменты по стилям глифов.
 * Пробелы стоят внутри фрагментов (`…OOD CIT…`), поэтому фрагменты одной строки
 * склеиваются без разделителя, а строки — через пробел. Иначе «ЯРМАРКА FOOD CITY»
 * читается как «Я Р МАРК А F OOD CIT Y».
 */
function collectTextContent(node: SchemeSvgNode): string {
  const spans = node.children.filter((child) => child.name === 'tspan')

  if (!spans.length || !spans.every((span) => coordinateAttr(span, 'y') !== null)) {
    return decodeEntities([node.text, ...node.children.map(collectTextContent)].join(' '))
  }

  const runs: Array<{ y: number | null; text: string }> = []
  collectTextRuns(node, null, runs)

  const lines: Array<{ y: number | null; text: string }> = []
  for (const run of runs) {
    const last = lines[lines.length - 1]
    const breaksLine =
      last && run.y !== null && last.y !== null && Math.abs(run.y - last.y) > LABEL_LINE_TOLERANCE

    if (!last || breaksLine) {
      lines.push({ y: run.y, text: run.text })
      continue
    }

    last.text += run.text
  }

  return decodeEntities(lines.map((line) => line.text).join(' '))
}

function coordinateAttr(node: SchemeSvgNode, name: 'x' | 'y'): number | null {
  const raw = node.attributes[name]
  if (raw === undefined || raw === '') {
    return null
  }

  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

/** Фрагменты подписи в порядке документа, с унаследованным `y` строки. */
function collectTextRuns(
  node: SchemeSvgNode,
  lineY: number | null,
  runs: Array<{ y: number | null; text: string }>,
): void {
  const y = node.name === 'tspan' ? (coordinateAttr(node, 'y') ?? lineY) : lineY

  // Пробел между словами экспортируется отдельным `tspan`-ом — его терять нельзя.
  // А отступы форматирования между тегами (`<text>` → перевод строки → `<tspan>`)
  // текстом подписи не являются: их фрагмент с `y: null` склеил бы все строки.
  if (node.text && (node.name === 'tspan' || node.text.trim())) {
    runs.push({ y, text: node.text })
  }

  for (const child of node.children) {
    collectTextRuns(child, y, runs)
  }
}

/** Схлопывает подпись в одну строку: tspan-ы через пробел, сущности раскрыты. */
export function normalizeSchemeLabel(raw: string): string {
  return decodeEntities(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Подпись «скоро открытие» — помещение без арендатора. */
export function isComingSoonLabel(label: string): boolean {
  return /^СКОРО\s*ОТКРЫТИЕ$/i.test(normalizeSchemeLabel(label))
}

function collectTexts(root: SchemeSvgNode, styles: SchemeSvgStyles): SchemeSvgLabel[] {
  const labels: SchemeSvgLabel[] = []

  const visit = (node: SchemeSvgNode): void => {
    if (node.name === 'text') {
      const translate = node.attributes.transform?.match(
        /translate\(\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*\)/,
      )
      const text = normalizeSchemeLabel(collectTextContent(node))
      if (text && translate) {
        const firstTspan = node.children.find((child) => child.name === 'tspan')
        labels.push({
          text,
          x: Number(translate[1]!) + numberAttr(firstTspan ?? node, 'x'),
          y: Number(translate[2]!) + numberAttr(firstTspan ?? node, 'y'),
          fontSize: shapeFontSize(styles, node),
        })
      }
    }
    node.children.forEach(visit)
  }

  visit(root)
  return labels
}

function containsPoint(bbox: SchemeBBox, x: number, y: number): boolean {
  return x >= bbox.x && x <= bbox.x + bbox.width && y >= bbox.y && y <= bbox.y + bbox.height
}

function distanceToBBox(bbox: SchemeBBox, x: number, y: number): number {
  const dx = Math.max(bbox.x - x, 0, x - (bbox.x + bbox.width))
  const dy = Math.max(bbox.y - y, 0, y - (bbox.y + bbox.height))
  return Math.hypot(dx, dy)
}

function bboxArea(bbox: SchemeBBox): number {
  return bbox.width * bbox.height
}

function labelProbes(label: SchemeSvgLabel): Array<[number, number]> {
  const fontSize = label.fontSize > 0 ? label.fontSize : 16
  return [
    [label.x, label.y],
    [label.x, label.y - fontSize * 0.35],
    [label.x, label.y - fontSize * 0.7],
    [label.x + fontSize, label.y - fontSize * 0.35],
  ]
}

function pointInPolygon(points: ReadonlyArray<[number, number]>, x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!
    const [xj, yj] = points[j]!
    const crosses =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || Number.EPSILON) + xi
    if (crosses) {
      inside = !inside
    }
  }
  return inside
}

function shapeContainsPoint(shape: SchemeSvgShape, x: number, y: number): boolean {
  if (shape.circle) {
    return Math.hypot(x - shape.circle.cx, y - shape.circle.cy) <= shape.circle.radius
  }
  if (!shape.points) {
    return containsPoint(shape.bbox, x, y)
  }
  return pointInPolygon(shape.points, x, y)
}

function shapeCenterDistance(shape: SchemeSvgShape, x: number, y: number): number {
  const centerX = shape.bbox.x + shape.bbox.width / 2
  const centerY = shape.bbox.y + shape.bbox.height / 2
  return Math.hypot(x - centerX, y - centerY)
}

/**
 * Подписи, лежащие внутри фигур: такая фигура подписана изнутри и принадлежит
 * именно этой подписи. Нужно, когда подпись соседа стоит ближе к чужой фигуре,
 * чем к своей (мелкие киоски подписывают рядом, за пределами контура).
 */
function collectLabelsInsideShapes(
  labels: readonly SchemeSvgLabel[],
  shapes: readonly SchemeSvgShape[],
  excluded: ReadonlySet<string>,
): Map<number, string[]> {
  const inside = new Map<number, string[]>()

  for (const label of labels) {
    if (excluded.has(label.text.toUpperCase())) {
      continue
    }
    const probes = labelProbes(label)

    for (const shape of shapes) {
      if (!probes.some(([x, y]) => shapeContainsPoint(shape, x, y))) {
        continue
      }
      const names = inside.get(shape.index)
      if (names) {
        names.push(label.text)
      } else {
        inside.set(shape.index, [label.text])
      }
    }
  }

  return inside
}

function matchLabelToShape(
  label: SchemeSvgLabel,
  shapes: readonly SchemeSvgShape[],
  used: ReadonlySet<number>,
  labelsInside: ReadonlyMap<number, readonly string[]>,
): { shape: SchemeSvgShape; mode: 'contains' | 'snap' } | undefined {
  const probes = labelProbes(label)
  const containing = shapes
    .filter((shape) => !used.has(shape.index))
    .filter((shape) => probes.some(([x, y]) => shapeContainsPoint(shape, x, y)))
    .sort((a, b) => bboxArea(a.bbox) - bboxArea(b.bbox))

  if (containing.length) {
    return { shape: containing[0]!, mode: 'contains' }
  }

  let nearest: { shape: SchemeSvgShape; distance: number } | undefined
  for (const shape of shapes) {
    if (used.has(shape.index)) {
      continue
    }
    // Чужую подпись внутри фигуры не перебиваем: соседняя фигура ближе,
    // но помещение с подписью изнутри принадлежит ей.
    if (labelsInside.get(shape.index)?.some((name) => name !== label.text)) {
      continue
    }
    const distance = distanceToBBox(shape.bbox, label.x, label.y - label.fontSize * 0.35)
    if (distance > LABEL_SNAP_DISTANCE) {
      continue
    }
    if (!nearest || distance < nearest.distance) {
      nearest = { shape, distance }
    }
  }

  return nearest ? { shape: nearest.shape, mode: 'snap' } : undefined
}

function displayName(label: string): string {
  return isComingSoonLabel(label) ? 'Скоро открытие' : normalizeSchemeLabel(label)
}

function roundBBox(bbox: SchemeBBox): SchemeBBox {
  const round = (value: number): number => Math.round(value * 100) / 100
  return {
    x: round(bbox.x),
    y: round(bbox.y),
    width: round(bbox.width),
    height: round(bbox.height),
  }
}

/**
 * Собирает помещения этажа из SVG-схемы.
 * Фигуры без подписи не становятся юнитами — в отчёт попадают как кандидаты
 * для ручных правок (`SchemeUnitOverride`).
 */
export function buildSchemeUnits(
  markup: string,
  options: BuildSchemeUnitsOptions,
): BuildSchemeUnitsResult {
  const styles = parseSchemeStyles(markup)
  const root = parseSchemeSvg(markup)
  const group = detectUnitsGroup(root, styles)
  const report: BuildSchemeUnitsReport = {
    shapeCount: 0,
    unmatchedLabels: [],
    unlabeledShapes: [],
    appliedOverrides: [],
    missedOverrides: [],
    appliedPodiums: [],
    missedPodiums: [],
    matches: [],
  }

  if (!group) {
    return { units: [], report }
  }

  const shapes = collectShapes(group, styles)
  report.shapeCount = shapes.length
  // Сначала крупные подписи (названия залов/магазинов), затем мелкие (киоски, постаматы):
  // иначе мелкая подпись внутри большого зала забирает его себе.
  const labels = [...collectTexts(root, styles)].sort(
    (a, b) => b.fontSize - a.fontSize || a.y - b.y || a.x - b.x,
  )
  const excluded = new Set(
    (options.excludedLabels ?? SCHEME_EXCLUDED_LABELS).map((label) =>
      normalizeSchemeLabel(label).toUpperCase(),
    ),
  )

  const pairs: Array<{ label: string; shape: SchemeSvgShape }> = []
  const usedShapeIndexes = new Set<number>()
  const labelsInside = collectLabelsInsideShapes(labels, shapes, excluded)

  for (const label of labels) {
    if (excluded.has(label.text.toUpperCase())) {
      continue
    }

    const match = matchLabelToShape(label, shapes, usedShapeIndexes, labelsInside)
    if (!match) {
      report.unmatchedLabels.push(label.text)
      continue
    }

    usedShapeIndexes.add(match.shape.index)
    pairs.push({ label: label.text, shape: match.shape })
    report.matches.push({
      label: label.text,
      shapeIndex: match.shape.index,
      mode: match.mode,
      offset: Math.round(shapeCenterDistance(match.shape, label.x, label.y)),
    })
  }

  for (const override of options.overrides ?? []) {
    const label = normalizeSchemeLabel(override.label)
    const [x, y] = override.at
    const shape = shapes
      .filter((candidate) => !usedShapeIndexes.has(candidate.index))
      .filter((candidate) => shapeContainsPoint(candidate, x, y))
      .sort((a, b) => bboxArea(a.bbox) - bboxArea(b.bbox))[0]

    if (!shape) {
      report.missedOverrides.push(label)
      continue
    }

    usedShapeIndexes.add(shape.index)
    report.appliedOverrides.push(label)
    pairs.push({ label, shape })
    report.matches.push({ label, shapeIndex: shape.index, mode: 'contains', offset: 0 })
  }

  pairs.sort((a, b) => {
    const aCenter = a.shape.bbox.y + a.shape.bbox.height / 2
    const bCenter = b.shape.bbox.y + b.shape.bbox.height / 2
    if (Math.abs(aCenter - bCenter) > 1) {
      return aCenter - bCenter
    }
    return a.shape.bbox.x - b.shape.bbox.x
  })

  const podiumByShape = new Map<number, string>()
  for (const mark of options.podiums ?? []) {
    const [x, y] = mark.at
    const pair = pairs.find((candidate) => shapeContainsPoint(candidate.shape, x, y))

    if (!pair) {
      report.missedPodiums.push(mark.podium)
      continue
    }

    podiumByShape.set(pair.shape.index, mark.podium)
    report.appliedPodiums.push(mark.podium)
  }

  const units: SchemeUnit[] = pairs.map((pair, index) => {
    const podium = podiumByShape.get(pair.shape.index)

    return {
      id: `f${options.floorId}-${index + 1}`,
      name: displayName(pair.label),
      path: pair.shape.path,
      bbox: roundBBox(pair.shape.bbox),
      status: isComingSoonLabel(pair.label) ? 'coming-soon' : 'open',
      ...(podium ? { podium } : {}),
    }
  })

  report.unlabeledShapes = shapes
    .filter((shape) => !usedShapeIndexes.has(shape.index))
    .map((shape) => ({ index: shape.index, bbox: roundBBox(shape.bbox) }))

  return { units, report }
}

/**
 * Помещения, заданные вручную: подпись и точка внутри нужной фигуры.
 *
 * Так собирают парковки — там фигуры это сотни машиномест, и автосопоставление
 * подписи с фигурой дало бы попап «13 DETAILING» на случайной стоянке. Фигура
 * берётся наименьшая из содержащих точку: зона лежит внутри общего контура этажа.
 * Если эта фигура уже отдана автосопоставлению, метка пропускается: второй
 * арендатор с тем же названием и контуром на схеме не нужен.
 */
export function buildCuratedSchemeUnits(
  markup: string,
  options: BuildCuratedSchemeUnitsOptions,
): BuildCuratedSchemeUnitsResult {
  const styles = parseSchemeStyles(markup)
  const shapes = collectDocumentShapes(parseSchemeSvg(markup), styles)
  const takenPaths = new Set(options.takenPaths ?? [])
  const report: BuildCuratedSchemeUnitsResult['report'] = {
    shapeCount: shapes.length,
    appliedMarks: [],
    missedMarks: [],
    takenMarks: [],
  }
  const used = new Set<number>()
  const units: SchemeUnit[] = []

  for (const mark of options.marks) {
    const label = normalizeSchemeLabel(mark.label)
    const [x, y] = mark.at
    const shape = shapes
      .filter((candidate) => !used.has(candidate.index))
      .filter((candidate) => shapeContainsPoint(candidate, x, y))
      .sort((a, b) => bboxArea(a.bbox) - bboxArea(b.bbox))[0]

    if (!shape) {
      report.missedMarks.push(label)
      continue
    }

    // Фигуру-дубль проверяем до пометки `used`: иначе она выпадет из выбора
    // следующей метки, хотя ничего не заняла.
    if (takenPaths.has(shape.path)) {
      report.takenMarks.push(label)
      continue
    }

    used.add(shape.index)
    report.appliedMarks.push(label)
    units.push({
      id: `f${options.floorId}-${units.length + (options.idOffset ?? 0) + 1}`,
      name: displayName(label),
      path: shape.path,
      bbox: roundBBox(shape.bbox),
      status: isComingSoonLabel(label) ? 'coming-soon' : 'open',
    })
  }

  return { units, report }
}

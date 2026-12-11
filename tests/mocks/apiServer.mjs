/**
 * Мок Laravel-API для e2e-тестов: отдаёт фикстуры из `tests/fixtures/api`.
 *
 * Запуск: `node tests/mocks/apiServer.mjs`
 * Переменные: `MOCK_API_PORT` (по умолчанию 4788), `MOCK_API_SCENARIO` = `default` | `empty` | `error` | `invalid`.
 *
 * Стенд в тестах не используется: e2e не должен зависеть от наполнения админки.
 */
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

const PORT = Number(process.env.MOCK_API_PORT ?? 4788)
const SCENARIO = process.env.MOCK_API_SCENARIO ?? 'default'

/** Фикстуры читаются один раз за процесс: пул ленты запрашивается на каждую страницу. */
const FIXTURES = new Map()

function fixture(name) {
  const cached = FIXTURES.get(name)
  if (cached) return cached

  const payload = JSON.parse(
    readFileSync(new URL(`../fixtures/api/${name}`, import.meta.url), 'utf8'),
  )
  FIXTURES.set(name, payload)

  return payload
}

/**
 * CORS как у боевого Laravel после настройки `config/cors.php`: в прямом режиме
 * (статический стенд) браузер ходит в API напрямую, без прокси Nitro.
 */
const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type,accept,x-mock-fresh',
}

function json(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    ...CORS_HEADERS,
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

/** Битый payload: прокси обязан ответить 502, а не отдать мусор на клиент. */
const INVALID_HOME = { data: { slides: 'oops' } }

/** Детальные ленты: неизвестный slug отдаёт 404, как стенд. */
const FEED_DETAILS = {
  'test-news-one': 'feed.detail.news.json',
  'test-action-one': 'feed.detail.action.json',
}

/** Детальные афиши: каждый slug списка открывается, как на стенде. */
const EVENT_DETAILS = {
  'test-event-one': 'event.json',
  'test-event-two': 'event.two.json',
}

/** Пул записей вкладки: фикстуры — это записи, а не страницы, страницы считает мок. */
function feedPool(type) {
  if (type === 'action') return fixture('feed.action.json').data
  if (type === 'smi') return fixture('feed.smi.json').data

  /** Без `type` живой `/feed` отдаёт новости и акции, СМИ — только с `type=smi`. */
  if (!type) return [...fixture('feed.news.json').data, ...fixture('feed.action.json').data]

  return fixture('feed.news.json').data
}

/** Страница ленты по `page`/`per_page` с `meta` Laravel и вычетом `exclude`. */
function feedListFixture(url) {
  const type = url.searchParams.get('type')
  const page = Number(url.searchParams.get('page') ?? '1')
  const perPage = Number(url.searchParams.get('per_page') ?? '12')
  const exclude = url.searchParams.get('exclude')

  const pool = feedPool(type).filter((item) => item.slug !== exclude)
  const start = (page - 1) * perPage

  return {
    data: pool.slice(start, start + perPage),
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(pool.length / perPage)),
      per_page: perPage,
      total: pool.length,
    },
  }
}

// ——— формы и подписка: разбор тела и правила полей ———

/** Ручки форм и вид формы: у заявок и подписки разные обязательные поля. */
const FORMS = {
  '/api/v1/forms/lease': 'lease',
  '/api/v1/forms/ads': 'ads',
}

/** Поля, которые Laravel требует: контакты плюс компания, текст или адрес подписки. */
const FORM_REQUIRED = {
  lease: ['name', 'position', 'phone', 'email', 'company'],
  ads: ['name', 'position', 'phone', 'email', 'message'],
  subscription: ['email'],
}

/** Ответ `POST /forms/*` на принятую заявку. */
const FORM_CREATED = { data: { id: 154 } }

const EMAIL_ERROR = 'Значение поля email адрес должно быть действительным.'
const CONSENT_ERROR = 'Согласие обязательно.'

/**
 * Зарезервированный адрес: мок отвечает 422, чтобы e2e проверил, как ошибки API
 * раскладываются по полям формы. Настоящую валидацию e2e не дублирует — она есть в unit.
 */
const REJECTED_EMAIL = 'blocked@example.com'
const REJECTED_EMAIL_MESSAGE = 'Адрес электронной почты отклонён мок-API'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FILE_RE = /\.(pdf|docx?|pptx?|jpe?g|png)$/i
const FILE_MAX_BYTES = 10 * 1024 * 1024
const BODY_MAX_BYTES = 20 * 1024 * 1024

/** Подписчики за процесс: повтор адреса отдаёт 200, новый — 201, как у Laravel. */
const SUBSCRIBERS = new Set()

/** Тело целиком: заявки приходят мультипартом с файлом, читаем до конца. */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0

    req.on('data', (chunk) => {
      size += chunk.length
      if (size > BODY_MAX_BYTES) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }

      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function boundaryOf(contentType) {
  return /boundary=(?:"([^"]+)"|([^;]+))/
    .exec(contentType ?? '')
    ?.slice(1)
    .find(Boolean)
}

/**
 * Поля мультипарта: у файла моку нужны только имя и размер.
 * Хонейпот `website_url` не проверяется — поведение стенда с заполненной ловушкой не проверялось.
 */
function parseMultipart(buffer, boundary) {
  /** `latin1` сохраняет байты один в один — так размер файла не искажается. */
  const text = buffer.toString('latin1')
  const fields = {}

  for (const part of text.split(`--${boundary}`)) {
    const name = /name="([^"]*)"/.exec(part)?.[1]
    if (!name) continue

    const filename = /filename="([^"]*)"/.exec(part)?.[1]
    const value = part.slice(part.indexOf('\r\n\r\n') + 4).replace(/\r\n$/, '')
    const key = name.replace(/\[\]$/, '')

    if (filename !== undefined) {
      fields[key] = { filename, size: value.length }
      continue
    }

    if (key in fields) fields[key] = [].concat(fields[key], value)
    else fields[key] = value
  }

  return fields
}

/** Тело запроса как набор полей: JSON у подписки, мультипарт у заявок с файлом. */
async function readFormFields(req) {
  const contentType = req.headers['content-type'] ?? ''

  if (contentType.includes('application/json')) {
    try {
      return JSON.parse((await readBody(req)).toString('utf8'))
    } catch {
      return {}
    }
  }

  const boundary = boundaryOf(contentType)
  if (!boundary) return {}

  return parseMultipart(await readBody(req), boundary)
}

function consentAccepted(value) {
  return value === true || value === '1' || value === 'true'
}

/** Ошибки по полям в формате Laravel: 422 с `message` и `errors`. */
function formErrors(kind, fields) {
  const errors = {}
  const text = (value) => (typeof value === 'string' ? value.trim() : '')

  for (const field of FORM_REQUIRED[kind]) {
    if (!text(fields[field])) errors[field] = ['Поле обязательно для заполнения.']
  }

  const email = text(fields.email)
  if (!errors.email) {
    if (!EMAIL_RE.test(email)) errors.email = [EMAIL_ERROR]
    else if (email.toLowerCase() === REJECTED_EMAIL) errors.email = [REJECTED_EMAIL_MESSAGE]
  }

  if (!consentAccepted(fields.consent)) errors.consent = [CONSENT_ERROR]

  const file = fields.file
  if (file && typeof file === 'object') {
    if (!FILE_RE.test(file.filename)) errors.file = ['Формат файла недопустим.']
    else if (file.size > FILE_MAX_BYTES) errors.file = ['Файл больше 10 МБ.']
  }

  return errors
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`)
  const { pathname } = url

  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS)

    return res.end()
  }

  if (pathname === '/__health') {
    return json(res, 200, { ok: true, scenario: SCENARIO })
  }

  if (pathname === '/api/v1/layout') {
    return json(res, 200, fixture('layout.json'))
  }

  if (pathname === '/api/v1/pages/contacts') {
    return json(res, 200, fixture('pages.contacts.json'))
  }

  if (pathname === '/api/v1/home') {
    if (SCENARIO === 'error') return json(res, 500, { message: 'Mock upstream failure' })
    if (SCENARIO === 'invalid') return json(res, 200, INVALID_HOME)
    if (SCENARIO === 'empty') return json(res, 200, fixture('home.empty.json'))
    /** Проверка ревалидации: с этим заголовком отдаём «свежую» главную — данные из админки. */
    if (req.headers['x-mock-fresh']) return json(res, 200, fixture('home.fresh.json'))
    return json(res, 200, fixture('home.json'))
  }

  if (pathname === '/api/v1/forms/feedback' && req.method === 'POST') {
    return json(res, 201, FORM_CREATED)
  }

  /** Заявки на аренду и рекламу: мультипарт с необязательным файлом, как на стенде. */
  const formKind = FORMS[pathname]
  if (formKind && req.method === 'POST') {
    const errors = formErrors(formKind, await readFormFields(req))
    if (Object.keys(errors).length > 0) return json(res, 422, { message: 'Ошибка в полях', errors })

    return json(res, 201, FORM_CREATED)
  }

  /** Подписка на рассылку: JSON-тело, 200 — адрес уже был в базе. */
  if (pathname === '/api/v1/subscriptions' && req.method === 'POST') {
    const fields = await readFormFields(req)
    const errors = formErrors('subscription', fields)
    if (Object.keys(errors).length > 0) return json(res, 422, { message: 'Ошибка в полях', errors })

    const email = String(fields.email).trim().toLowerCase()
    const repeat = SUBSCRIBERS.has(email)
    SUBSCRIBERS.add(email)

    return json(res, repeat ? 200 : 201, { data: { status: 'subscribed' } })
  }

  if (pathname === '/api/v1/tenants') {
    const type = url.searchParams.get('type')
    if (type === 'shops') {
      const shops = fixture('tenants.shops.json')
      const category = url.searchParams.get('category')

      /** Как живой API: категория фильтрует выдачу, `meta.filters` считается по всему разделу. */
      if (category) {
        return json(res, 200, {
          ...shops,
          data: shops.data.filter((item) => item.category?.slug === category),
        })
      }

      return json(res, 200, shops)
    }
    return json(res, 200, { data: [], meta: { filters: { categories: [], floors: [] } } })
  }

  if (pathname === '/api/v1/tenants/test-shop') {
    return json(res, 200, fixture('tenant.json'))
  }

  if (pathname === '/api/v1/vacancies') {
    return json(res, 200, fixture('vacancies.json'))
  }

  if (pathname === '/api/v1/feed') {
    if (url.searchParams.get('tenant')) return json(res, 200, fixture('tenant.feed.json'))
    return json(res, 200, feedListFixture(url))
  }

  if (pathname.startsWith('/api/v1/feed/')) {
    const slug = decodeURIComponent(pathname.slice('/api/v1/feed/'.length))
    const detail = FEED_DETAILS[slug]
    if (!detail) return json(res, 404, { message: 'Not found' })
    return json(res, 200, fixture(detail))
  }

  if (pathname === '/api/v1/events') {
    return json(res, 200, fixture('events.json'))
  }

  if (pathname.startsWith('/api/v1/events/')) {
    const slug = decodeURIComponent(pathname.slice('/api/v1/events/'.length))
    const detail = EVENT_DETAILS[slug]
    if (!detail) return json(res, 404, { message: 'Not found' })
    return json(res, 200, fixture(detail))
  }

  return json(res, 404, { message: 'Not found' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-api] http://127.0.0.1:${PORT} (scenario: ${SCENARIO})`)
})

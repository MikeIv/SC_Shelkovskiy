/**
 * Как играть ссылку из CMS: файл — своим плеером, Rutube / YouTube / VK — их embed.
 * Неизвестный адрес возвращает `null`: его нельзя подставлять в `src` iframe.
 */
export type VideoPlayback = { kind: 'file'; src: string } | { kind: 'embed'; src: string }

const VIDEO_FILE = /\.(?:mp4|webm|ogg|ogv|mov|m4v)$/i
const RUTUBE_ID = /^\/(?:video(?:\/private)?|play\/embed|video\/embed|shorts)\/([a-zA-Z0-9]+)\/?$/
const YOUTUBE_ID = /^[a-zA-Z0-9_-]{6,}$/
const TOKEN = /^[a-zA-Z0-9_-]+$/

export function resolveVideoPlayback(value: string): VideoPlayback | null {
  const url = parseVideoUrl(value.trim())
  if (!url) return null

  if (url.hostname === 'local.invalid') {
    if (!VIDEO_FILE.test(url.pathname)) return null
    return { kind: 'file', src: `${url.pathname}${url.search}` }
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const embed = rutubeEmbed(host, url) ?? youtubeEmbed(host, url) ?? vkEmbed(host, url)
  if (embed) return { kind: 'embed', src: embed }
  if (!VIDEO_FILE.test(url.pathname)) return null

  return { kind: 'file', src: url.href }
}

function parseVideoUrl(value: string): URL | null {
  if (!value || value === '#') return null

  try {
    if (value.startsWith('/') && !value.startsWith('//'))
      return new URL(value, 'https://local.invalid')
    return new URL(value)
  } catch {
    return null
  }
}

function rutubeEmbed(host: string, url: URL): string | null {
  if (host !== 'rutube.ru') return null

  const id = RUTUBE_ID.exec(url.pathname)?.[1]
  if (!id) return null

  const embed = new URL(`https://rutube.ru/play/embed/${id}/`)
  embed.searchParams.set('autoplay', '1')
  const token = url.searchParams.get('p')
  if (token && TOKEN.test(token)) embed.searchParams.set('p', token)

  return embed.href
}

function youtubeEmbed(host: string, url: URL): string | null {
  const id = youtubeId(host, url)
  if (!id || !YOUTUBE_ID.test(id)) return null

  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`)
  embed.searchParams.set('autoplay', '1')
  embed.searchParams.set('rel', '0')

  return embed.href
}

function youtubeId(host: string, url: URL): string {
  if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] ?? ''

  const youtube =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'

  if (!youtube) return ''
  if (url.pathname === '/watch') return url.searchParams.get('v') ?? ''

  return /^\/(?:embed|shorts|live|v)\/([^/]+)/.exec(url.pathname)?.[1] ?? ''
}

function vkEmbed(host: string, url: URL): string | null {
  if (host !== 'vk.com' && host !== 'vkvideo.ru' && host !== 'm.vk.com') return null

  const clip = /^\/(?:video|clip)(-?\d+)_(\d+)/.exec(url.pathname)
  const oid = clip?.[1] ?? url.searchParams.get('oid') ?? ''
  const id =
    clip?.[2] ?? (url.pathname === '/video_ext.php' ? (url.searchParams.get('id') ?? '') : '')

  if (!/^-?\d+$/.test(oid) || !/^\d+$/.test(id)) return null

  const embed = new URL('https://vk.com/video_ext.php')
  embed.searchParams.set('oid', oid)
  embed.searchParams.set('id', id)
  embed.searchParams.set('autoplay', '1')

  const hash = url.searchParams.get('hash')
  if (hash && TOKEN.test(hash)) embed.searchParams.set('hash', hash)

  return embed.href
}

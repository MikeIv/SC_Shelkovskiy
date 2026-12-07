import { describe, expect, it } from 'vitest'
import { resolveVideoPlayback } from '#shared/utils/videoPlayback'

const rutube = 'https://rutube.ru/play/embed/183fc273777664853596acc6ba2cc884/?autoplay=1'

describe('resolveVideoPlayback', () => {
  it('собирает embed Rutube, YouTube и VK и сохраняет ключ закрытого ролика', () => {
    expect(
      resolveVideoPlayback('https://rutube.ru/video/183fc273777664853596acc6ba2cc884/'),
    ).toEqual({ kind: 'embed', src: rutube })

    expect(
      resolveVideoPlayback(
        'https://rutube.ru/video/private/183fc273777664853596acc6ba2cc884/?p=token_1',
      ),
    ).toEqual({ kind: 'embed', src: `${rutube}&p=token_1` })

    expect(resolveVideoPlayback('https://youtu.be/dQw4w9wg')).toEqual({
      kind: 'embed',
      src: 'https://www.youtube-nocookie.com/embed/dQw4w9wg?autoplay=1&rel=0',
    })

    expect(resolveVideoPlayback('https://vk.com/video-123_456')).toEqual({
      kind: 'embed',
      src: 'https://vk.com/video_ext.php?oid=-123&id=456&autoplay=1',
    })
  })

  it('файл отдаёт плееру страницы, чужой сайт и опасную схему не встраивает', () => {
    expect(resolveVideoPlayback('https://cdn.example/about.mp4?v=1')).toEqual({
      kind: 'file',
      src: 'https://cdn.example/about.mp4?v=1',
    })
    expect(resolveVideoPlayback('/storage/pages/about.webm')).toEqual({
      kind: 'file',
      src: '/storage/pages/about.webm',
    })

    expect(resolveVideoPlayback('https://example.invalid/page')).toBeNull()
    expect(resolveVideoPlayback('javascript:alert(1)')).toBeNull()
    expect(resolveVideoPlayback('')).toBeNull()
  })
})

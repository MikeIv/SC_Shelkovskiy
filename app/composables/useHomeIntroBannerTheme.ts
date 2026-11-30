import type { HomeIntroBannerTheme, HomeIntroSlide } from '#shared/types/home'

const SLIDES_KEY = 'home-intro-slides'
const INDEX_KEY = 'home-intro-slide-index'

/**
 * Тема активного слайда главной для шапки в overlay: слайды задаёт страница,
 * индекс — карусель Intro.
 */
export function useHomeIntroBannerTheme() {
  const slides = useState<HomeIntroSlide[]>(SLIDES_KEY, () => [])
  const slideIndex = useState(INDEX_KEY, () => 0)

  const bannerTheme = computed<HomeIntroBannerTheme | null>(() => {
    const list = slides.value
    if (list.length === 0) {
      return null
    }

    const slide = list[slideIndex.value] ?? list[0]
    return slide?.theme ?? null
  })

  function setHomeIntroSlides(items: HomeIntroSlide[]): void {
    slides.value = items
    if (slideIndex.value >= items.length) {
      slideIndex.value = 0
    }
  }

  function setHomeIntroSlideIndex(index: number): void {
    slideIndex.value = index
  }

  function resetHomeIntroBanner(): void {
    slides.value = []
    slideIndex.value = 0
  }

  return {
    bannerTheme,
    setHomeIntroSlides,
    setHomeIntroSlideIndex,
    resetHomeIntroBanner,
  }
}

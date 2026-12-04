/**
 * Кадры первого блока: десктопная картинка из CMS, а без неё — фото макета.
 * `image_mobile` относится только к телефону: если отдельного кадра в админке нет,
 * мобильный остаётся на десктопной картинке (в разметке — `<source media>`).
 */
export function resolveHeroImage(
  image: string | null | undefined,
  imageMobile: string | null | undefined,
  fallback: string,
): { imageSrc: string; imageSrcMobile: string } {
  const imageSrc = image || fallback

  return { imageSrc, imageSrcMobile: imageMobile || imageSrc }
}

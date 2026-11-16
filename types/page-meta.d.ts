declare module '#app' {
  interface PageMeta {
    /** Шапка поверх первого экрана (вне потока, без фона). */
    headerOverlay?: boolean
    /** Цвет шапки поверх первого экрана: по умолчанию при overlay — белый. */
    headerVariant?: 'white' | 'black'
    /** Фоновый орнамент layout: явный side перекрывает эвристику каталога. */
    patternSide?: 'left' | 'right'
  }
}

export {}

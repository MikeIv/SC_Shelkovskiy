/** Документ на странице «Правила». */
export interface RulesDocument {
  readonly id: string
  readonly title: string
  /** Абсолютный URL файла из CMS или путь сайта (`/files/…`). */
  readonly href: string
}

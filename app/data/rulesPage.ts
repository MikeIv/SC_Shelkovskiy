import type { RulesDocument } from '#shared/types/rules'

const policyTitle = 'Политика конфиденциальности и обработки персональных данных'

/**
 * Политика конфиденциальности с прежнего сайта: в блоке `documents` страницы «Правила»
 * её нет, а ссылки футера и согласий в формах ведут на раздел `/rules#policy`.
 * Файл — в `public/files/privacy-policy.pdf`, тот же путь, что на старом сайте.
 */
export const rulesPagePolicy: {
  readonly title: string
  readonly documents: readonly RulesDocument[]
} = {
  title: policyTitle,
  documents: [
    {
      id: 'privacy-policy',
      title: policyTitle,
      href: '/files/privacy-policy.pdf',
    },
  ],
}

import type { ContactsDepartment } from '#shared/types/contacts'
import type { PageContactCardBlock } from '#shared/types/page'

/**
 * Карточка контактов из отдела настроек сайта (`layout.contacts.departments`).
 * `title` — подпись блока `contact_card` страницы: на вкладках это одна и та же надпись.
 * Презентации у отдела нет: блоки файла остаются пустыми, и кнопка не выводится.
 */
export function toContactCard(department: ContactsDepartment, title: string): PageContactCardBlock {
  return {
    title,
    phone: department.phone,
    phoneHref: department.phoneHref,
    phoneExt: department.phoneExt,
    email: department.email,
    emailHref: department.emailHref,
    file: '',
    fileLabel: '',
    fileNote: '',
  }
}

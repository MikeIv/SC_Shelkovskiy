import { contactsDepartments, contactsPage } from '~/data/contactsPage'
import { loyaltyStoreLinks } from '~/data/loyaltyPage'
import { mallHoursTenants, mallOpenHours } from '~/data/mallHours'
import { subscribePopup } from '~/data/subscribePopup'
import type { LayoutData, LayoutMenuImages, LayoutSocial } from '#shared/types/layout'
import { footerContacts, footerSocialLinks } from '~/utils/siteFooter'

/** Кадры меню из файлов фронта: их показываем, пока вкладка «Меню» в админке пуста. */
const staticMenuImages: LayoutMenuImages = {
  shops: '/images/layout/menu/shops.jpg',
  cafes: '/images/layout/menu/cafes.jpg',
  services: '/images/layout/menu/services.jpg',
  entertainment: '/images/layout/menu/entertainment.jpg',
  news: '/images/layout/menu/news.jpg',
  events: '/images/layout/menu/events.jpg',
  default: '/images/layout/menu-mall.jpg',
}

/** Мок layout: то, что уже нарисовано, пока стенд не заполнил поле. */
export function staticLayoutData(): LayoutData {
  return {
    contacts: {
      address: footerContacts.address,
      metro: contactsPage.metroLabel,
      phone: footerContacts.phone,
      phoneHref: footerContacts.phoneHref,
      email: footerContacts.email,
      emailHref: footerContacts.emailHref,
      departments: contactsDepartments.map((item) => ({ ...item })),
    },
    hours: {
      timezone: 'Europe/Moscow',
      week: mallOpenHours.map((day, index) => ({
        index,
        label: day.label,
        open: day.open,
        close: day.close,
      })),
      exceptions: [],
      tenants: mallHoursTenants.map((tenant) => ({
        name: tenant.name,
        ranges: tenant.ranges.map((range) => ({ ...range })),
      })),
    },
    socials: footerSocialLinks.map((item) => {
      const social: LayoutSocial = {
        label: item.label,
        href: item.href,
        icon: item.icon,
        iconSrc: null,
        ...(item.hoverColor ? { hoverColor: item.hoverColor } : {}),
      }
      return social
    }),
    apps: loyaltyStoreLinks.flatMap((item) => {
      if (item.id !== 'app-store' && item.id !== 'google-play' && item.id !== 'rustore') return []

      return [{ id: item.id, label: item.label, href: item.href }]
    }),
    ctaMax: {
      /**
       * Ссылку не подставляем: попап берёт канал MAX из соцсетей подвала
       * (`useSubscribePopupContent`), а пустой `cta_max.url` из админки не должен её перекрывать.
       */
      url: '',
      title: subscribePopup.title,
      description: subscribePopup.description,
      imageSrc: subscribePopup.imageSrc,
      imageAlt: subscribePopup.imageAlt,
    },
    menuImages: { ...staticMenuImages },
  }
}

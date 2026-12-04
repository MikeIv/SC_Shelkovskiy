/** URL детальной страницы фильма в разделе «Кино». */
export function cinemaFilmPath(id: string): string {
  return `/cinema/${encodeURIComponent(id)}`
}

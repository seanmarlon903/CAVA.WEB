import { fragrances } from './fragrances'
export type CatalogCategory = 'All Scents' | 'For His' | 'For Her'
export const catalogCategories: CatalogCategory[] = ['All Scents', 'For His', 'For Her']
export function categoryCount(category: CatalogCategory) {
  return fragrances.filter(item => category === 'All Scents' || item.category === category).length
}

export function categoryLabel(category: CatalogCategory) {
  return category.replace(/^For /, '')
}

import { assets, scentImages } from './assets'
export type Category = 'For His' | 'For Her'
export interface Fragrance {
  id: string; name: string; slug: string; category: Category; concentration: 'Eau de Parfum';
  image: string; images: string[]; description: string; family: string; topNotes: string[]; heartNotes: string[];
  baseNotes: string[]; bottleSize: string; price: number; availability: string; bestSeller: boolean;
}
const his = ['Santal 33', 'Creed Aventus', 'Invictus', 'Clinique Happy', 'Lacoste White', 'Lacoste Red', 'Eros', 'CK One', '212 Carolina Herrera', 'Sauvage', 'Ferrari Black', 'Polo Sport', 'Hugo Boss', 'Bulgari Extreme', 'Another 13', 'Stronger With You']
const her = ['Incanto Shine', 'Eclat', 'Summer', 'Baccarat Rouge', 'English Pear & Freesia', 'Peony & Blush Suede', 'Katy Perry Meow', 'Valaya', 'Green Tea', 'Scandal', 'Bright Crystal', 'Pure Seduction', 'Clinique Happy Women', 'Taylor Swift']
const bestSellers = new Set(['Lacoste White', 'Lacoste Red', 'Hugo Boss', 'Creed Aventus', 'Sauvage', 'Invictus', 'Valaya', 'Green Tea', 'Katy Perry Meow', 'Incanto Shine', 'English Pear & Freesia', 'Summer'])
const bottleSizes: Record<string, string> = { 'Incanto Shine': '50 ml', 'Lacoste White': '50 ml' }
export const fragrances: Fragrance[] = [
  ...his.map(name => ({ name, category: 'For His' as const })),
  ...her.map(name => ({ name, category: 'For Her' as const })),
].map((item, i) => ({ ...item, id: 'cava-' + String(i + 1).padStart(2, '0'), slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''), concentration: 'Eau de Parfum', image: scentImages[item.name]?.[0] ?? assets.product, images: scentImages[item.name] ?? [], description: '', family: '', topNotes: [], heartNotes: [], baseNotes: [], bottleSize: bottleSizes[item.name] ?? '', price: 299, availability: '', bestSeller: bestSellers.has(item.name) }))
export const formatPrice = (price: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(price)
export const featuredFragrances = [fragrances[0], fragrances[16], fragrances[19]]


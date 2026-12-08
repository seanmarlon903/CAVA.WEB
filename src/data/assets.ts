// Add your photographs here, for example '/images/hero/cava.jpg'.
// Empty paths show simple placeholders without making network requests.
export const assets = { hero: '/images/hero/cava-top-banner.webp', fragrance: '/images/lifestyle/cava-santal-33-cutout.png', about: '', product: '' }

// Collection photographs supplied in img/scent name, matched by filename.
export const collectionImages = {
  'All Scents': '/images/collections/all-scents-updated.webp',
  'For His': '/images/collections/for-his-updated.webp',
  'For Her': '/images/collections/for-her-updated.webp',
}

// Matched by the bottle labels in img/scent name, including generated filenames.
// These optimized copies keep the original photographs intact.
export const scentImages: Record<string, string[]> = {
  'Creed Aventus': ['/images/products/creed-aventus.webp'],
  'Invictus': ['/images/products/invictus.webp'],
  'Clinique Happy': ['/images/products/clinique-happy.webp'],
  'Lacoste White': ['/images/products/lacoste-white.webp'],
  'Lacoste Red': ['/images/products/lacoste-red.webp'],
  'Eros': ['/images/products/eros.webp', '/images/products/eros-alternate.webp'],
  'CK One': ['/images/products/ck-one.webp'],
  '212 Carolina Herrera': ['/images/products/212-carolina-herrera.webp'],
  'Sauvage': ['/images/products/sauvage.webp'],
  'Bulgari Extreme': ['/images/products/bulgari-extreme.webp'],
  'Another 13': ['/images/products/another-13.webp'],
  'Stronger With You': ['/images/products/stronger-with-you.webp'],
  'Incanto Shine': ['/images/products/incanto-shine.webp'],
  'Eclat': ['/images/products/eclat.webp'],
  'Summer': ['/images/products/summer.webp'],
  'Baccarat Rouge': ['/images/products/baccarat-rouge.webp'],
  'English Pear & Freesia': ['/images/products/english-pear.webp'],
  'Peony & Blush Suede': ['/images/products/peony-blush-suede.webp'],
  'Katy Perry Meow': ['/images/products/katy-perry-meow.webp'],
  'Valaya': ['/images/products/valaya.webp'],
  'Green Tea': ['/images/products/elizabeth-arden-green-tea.webp'],
  'Scandal': ['/images/products/scandal.webp'],
  'Bright Crystal': ['/images/products/bright-crystal.webp'],
  'Pure Seduction': ['/images/products/pure-seduction.webp'],
  'Clinique Happy Women': ['/images/products/clinique-happy-women.webp'],
  'Taylor Swift': ['/images/products/taylor-swift.webp'],
  'Polo Sport': ['/images/products/polo-sport.webp'],
  'Hugo Boss': ['/images/products/hugo-boss.webp'],
  'Ferrari Black': ['/images/products/ferrari-black.webp'],
  'Santal 33': ['/images/products/santal-33-bottle.webp'],
}

// Writes public/sitemap.xml. Run `npm run sitemap` after changing public pages.
// lastmod is the date of the last commit that touched the page's own files.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const SITE = 'https://metanetsoft.com'
const source = readFileSync('src/i18n/locales.ts', 'utf8')
const list = source.slice(source.indexOf('SUPPORTED_LOCALES'), source.indexOf('];'))
const locales = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1])

const today = new Date().toISOString().slice(0, 10)
const lastmod = (...files) => {
  if (execFileSync('git', ['status', '--porcelain', '--', ...files], { encoding: 'utf8' }).trim()) return today
  return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { encoding: 'utf8' }).trim() || today
}
const home = (l) => SITE + (l === 'en' ? '/' : `/${l}`)
const alternates = [`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`]
  .concat(locales.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${home(l)}"/>`))
  .join('\n')
const url = (loc, date, extra = '') => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${date}</lastmod>\n${extra}  </url>`

const pages = locales.map((l) =>
  url(home(l), lastmod('src/components/home.tsx', 'src/i18n/seo.ts', `src/i18n/dictionaries/${l}.ts`), alternates + '\n'))
for (const [path, file] of [
  ['/social', 'src/routes/social/index.tsx'],
  ['/insights', 'src/routes/insights/index.tsx'],
  ['/privacy', 'src/routes/privacy.tsx'],
  ['/terms', 'src/routes/terms.tsx'],
  ['/data-deletion', 'src/routes/data-deletion.tsx'],
]) pages.push(url(SITE + path, lastmod(file, 'src/components/product-page.tsx')))

writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join('\n')}
</urlset>
`)
console.log(`sitemap: ${pages.length} pages`)

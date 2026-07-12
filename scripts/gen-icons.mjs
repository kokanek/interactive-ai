// Renders public/favicon.svg to the PNG sizes the PWA manifest needs.
// Usage: node scripts/gen-icons.mjs
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
// PLAYWRIGHT_CHROMIUM_PATH lets CI/sandboxes point at a preinstalled binary.
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
})
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    '<style>*{margin:0}svg{display:block}</style>' +
      svg.replace('<svg ', `<svg width="${size}" height="${size}" `),
  )
  await page.screenshot({
    path: new URL(`../public/pwa-${size}.png`, import.meta.url).pathname,
    omitBackground: true,
  })
  await page.close()
}
await browser.close()
console.log('icons written: public/pwa-192.png, public/pwa-512.png')

// Clips del Sprint Review 23, grabados sobre los prototipos de Release 3.
//
//   node recording/sprint-23.mjs [clip ...]
//
// Reusa el grabador de los micrositios (websites/solvo-genai-microsites/recording):
// su Playwright, el cursor visible, el director de movimientos y la captura por
// CDP. Cada clip abre un navegador limpio a 1440×900, recorre el prototipo y deja
// en reviews/sprint-23/clips/ el <clip>.webm (VP9) y su póster <clip>.jpg.
//
// Ningún clip cambia de página: la captura ordena los cuadros por la marca de
// tiempo del screencast y, al navegar, se cuela un cuadro de la página anterior.
import path from 'path'
import { promises as fs } from 'fs'
import { fileURLToPath } from 'url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SITES = path.resolve(HERE, '../..')
const REC = path.join(SITES, 'solvo-genai-microsites/recording')
const { chromium } = await import(path.join(REC, 'node_modules/playwright/index.mjs'))
const { serve } = await import(path.join(REC, 'lib/server.mjs'))
const { director } = await import(path.join(REC, 'lib/director.mjs'))
const { startCapture, encode, frameAt } = await import(path.join(REC, 'lib/capture.mjs'))

const PROTOS = path.join(SITES, 'solvo-genai-prototypes/public/prototypes')
const OUT = path.resolve(HERE, '../reviews/sprint-23/clips')
const FRAMES = path.join(HERE, '.frames')
const TAIL = 1.6 // segundos quietos al final, antes de que el clip vuelva a empezar

const APPS = {
  recruiter: {
    root: path.join(PROTOS, 'solvo-recruiter-platform-app-ai-match'),
    init: `localStorage.setItem('tps_user', JSON.stringify({id:'u-rec',name:'Carlos Ortega',email:'carlos.ortega@solvo.global',role:'recruiter'}));
           localStorage.setItem('theme','light'); localStorage.setItem('lang','en'); localStorage.setItem('sidebarCollapsed','0');`,
  },
  platform: {
    root: path.join(PROTOS, 'solvo-platform-ui-release-3'),
    init: `localStorage.setItem('user', JSON.stringify({id:'uuid-staff-005',name:'Pedro Sánchez',shortName:'Pedro S.',email:'pedro.sanchez@solvo.global',role:'administrador'}));
           localStorage.setItem('theme','light'); localStorage.setItem('sidebarCollapsed','0');`,
  },
}

// ---------- ayudas de Recruiter ----------
const AI_DESC = 'Bilingual customer service representative for e-commerce support. Zendesk, English B2+.'
const fila = (page, n = 0) => page.locator('#candRows tr:visible').nth(n)
const celda = (page, n, col) => fila(page, n).locator(`td:nth-child(${col})`)
// Columnas: 1 selección · 2 Candidate · 3 AI match · 4 Headline · 5 Experience · 6 Seniority · 7 Skills · 8 Languages
async function aiTerminada(page) {
  await page.locator('#aiProgress, .ai-progress').first().filter({ hasText: 'Search complete' }).waitFor({ timeout: 30000 })
}
// Deja hecha una AI Search antes de grabar, para los clips que parten de sus resultados.
async function conAiSearch({ page }) {
  await page.evaluate(desc => {
    openAiSearch()
    document.getElementById('aiDesc').value = desc
    closeModal('aiModal')
    runAiSearch(desc, 'English')
  }, AI_DESC)
  await aiTerminada(page)
  await page.waitForTimeout(400)
}

// Las pestañas de la ficha: se espera a que termine el desplazamiento antes del clic.
async function tab(page, d, label) {
  const b = page.locator('.detail-tab-btn', { hasText: label })
  await b.scrollIntoViewIfNeeded()
  await d.wait(500)
  await d.click(b)
  await page.locator('.detail-tab-btn.active', { hasText: label }).waitFor()
}

export const clips = {
  // 1 · Búsqueda de un rol con una palabra clave adicional
  'rec-busqueda': {
    app: 'recruiter', start: 'candidatos.html', posterAt: 0.75,
    async run({ page, d }) {
      await d.hover('#resultCount', 900)
      await d.click('#pickProfile-toggle')
      await d.wait(500)
      await d.click(page.locator('#pickProfile-wrap').getByText('Customer Service Representative', { exact: true }))
      await d.wait(400)
      await d.click(page.locator('#pickProfile-wrap').getByText('Done', { exact: true }))
      await d.wait(600)
      await d.hover('#resultCount', 1000)
      await d.type('#searchInput', 'Zendesk', { delay: 90 })
      await d.click('#searchBtn')
      await d.wait(900)
      await d.hover('#filterBar', 900)
      await d.hover(celda(page, 0, 2), 1000, { at: 'left' })
      await d.hover(celda(page, 0, 7), 1400)
    },
  },

  // 2 · Búsqueda con AI Search
  'rec-ai-search': {
    app: 'recruiter', start: 'candidatos.html', posterAt: 0.8,
    async run({ page, d }) {
      await d.click('button.btn-ai')
      await d.wait(700)
      await d.select('#aiVertical', 'CSR')
      await d.wait(500)
      await d.type('#aiDesc', AI_DESC, { clear: true, delay: 28 })
      await d.hover('#aiCities', 1100)
      await d.click('#aiSubmit')
      await d.wait(900)
      await d.click(page.getByRole('button', { name: 'Search now' }))
      await d.wait(1200)
      await d.hover('#aiProgress', 2200)
      await d.hover(celda(page, 0, 3), 1800)
      await aiTerminada(page)
      await d.hover('#aiProgress', 1600)
      await d.hover('#thMatch', 900)
      await d.hover(celda(page, 0, 3), 900)
      await d.hover(celda(page, 1, 3), 900)
      await d.hover(celda(page, 2, 3), 1200)
    },
  },

  // 3 · Filtros y datos normalizados: seniority y ciudad
  'rec-filtros': {
    app: 'recruiter', start: 'candidatos.html', setup: conAiSearch, posterAt: 0.85,
    async run({ page, d }) {
      await d.hover('#resultCount', 800)
      await d.click(page.locator('#filterBar').getByText('Filters'))
      await d.wait(600)
      await d.click(page.locator('#modalRail').getByText('Seniority', { exact: true }))
      await d.wait(500)
      await d.click(page.locator('#modalPanel').getByText('Mid', { exact: true }))
      await d.wait(500)
      await d.click(page.locator('#modalRail').getByText('City', { exact: true }))
      await d.wait(500)
      await d.click(page.locator('#modalPanel').getByText('Bogotá', { exact: true }))
      await d.wait(600)
      await d.hover('#modalChips', 900)
      await d.click('#modalApply')
      await d.wait(900)
      await d.hover('#filterBar', 900)
      await d.hover(celda(page, 0, 2), 900, { at: 'left' })
      await d.hover(celda(page, 0, 5), 800)
      await d.hover(celda(page, 0, 6), 800)
      await d.hover(celda(page, 0, 8), 1400)
    },
  },

  // 4 · Detalle del candidato: afinidad por criterio y experiencia
  'rec-detalle': {
    app: 'recruiter', start: 'candidatos.html', setup: conAiSearch, posterAt: 0.35,
    async run({ page, d }) {
      await d.click(celda(page, 1, 2), { at: 'left' })
      await d.wait(900)
      const tip = key => page.locator(`#drawerMatch [data-mtip$=":${key}"]`).first()
      await d.hover(tip('overall'), 2200, { at: 'center' })
      await d.hover(tip('experience'), 2200, { at: 'center' })
      await d.hover(tip('skills'), 2200, { at: 'center' })
      await d.hover(tip('languages'), 2200, { at: 'center' })
      await d.click('.drawer-tab[data-tab=history]')
      await d.wait(900)
      await d.scroll(320, { over: '#drawer .drawer-body' })
      await d.wait(1400)
    },
  },

  // 5 · Companies: listado, filtros y alta de empresa
  'co-listado': {
    app: 'platform', start: 'prospects.html', posterAt: 0.2,
    async run({ page, d }) {
      await d.hover('#resultCount', 900)
      await d.hover(page.locator('#resultList .pr-name').first(), 900)
      await d.click('#openFilters')
      await d.wait(600)
      await d.click(page.locator('#modalRail').getByText('Pipeline stage', { exact: true }))
      await d.wait(600)
      await d.hover('#modalPanel', 900)
      await d.click(page.locator('#modalRail').getByText('ICP score', { exact: true }))
      await d.wait(900)
      await d.click('#modalClose')
      await d.wait(500)
      await d.click(page.getByRole('button', { name: 'New company' }))
      await d.wait(700)
      await d.type('#createName', 'Harborview Dental Group', { delay: 60 })
      await d.select('#createCountry', 'US')
      await d.type('#createCity', 'Tampa', { delay: 70 })
      await d.select('#createState', 'FL')
      await d.type('#createWebsite', 'harborviewdental.com', { delay: 45 })
      await d.type('#createEmployees', '120', { delay: 90 })
      await d.hover(page.getByRole('button', { name: 'Create Company' }), 1600)
    },
  },

  // 6 · Ficha de la empresa con sus pestañas
  'co-ficha': {
    app: 'platform', start: 'company-detail.html?id=comp-001', posterAt: 0.1,
    async run({ page, d }) {
      await d.hover('#companyName', 900)
      await d.hover('#cdDecisionMakers', 1200)
      await d.scroll(420, { over: '.vd-actions' })
      await d.hover('#cdResearch', 1400)
      await d.scroll(-420)
      await tab(page, d, 'Positions')
      await d.wait(900)
      await d.hover('#tab-positions', 1600)
      await tab(page, d, 'Follow-up')
      await d.wait(900)
      await d.hover('#tab-followup', 1800)
    },
  },

  // 7 · Herramientas: edición, scraping bajo demanda e investigación
  'co-herramientas': {
    app: 'platform', start: 'company-detail.html?id=comp-001', posterAt: 0.15,
    async run({ page, d }) {
      await d.click(page.getByRole('button', { name: 'Edit company' }))
      await d.wait(800)
      await d.hover('#editName', 700)
      await d.type('#editEmployees', '780', { clear: true, delay: 90 })
      await d.hover('#editInvestigateBtn', 1200)
      await d.click(page.locator('#editModal').getByRole('button', { name: 'Save Changes' }))
      await d.wait(1200)
      await d.click(page.locator('.vd-actions').getByRole('button', { name: 'Scrape positions' }))
      await d.wait(1600)
      await d.hover('.assign-popup', 1600)
      await d.click(page.locator('.assign-popup-overlay').getByRole('button', { name: 'Cancel' }))
      await d.wait(600)
      await d.click(page.locator('.vd-actions').getByRole('button', { name: 'Run research' }))
      await d.wait(900)
      await d.hover(page.locator('.assign-popup-overlay .assign-popup').last(), 1600)
      await d.click(page.locator('.assign-popup-overlay').getByRole('button', { name: 'Run research' }))
      await d.wait(1600)
    },
  },

  // 8 · Alta y edición de contactos
  'co-contactos': {
    app: 'platform', start: 'company-detail.html?id=comp-001', posterAt: 0.3,
    async run({ page, d }) {
      await d.hover('#cdDecisionMakers', 900)
      await d.click(page.locator('#cdDecisionMakers .cd-addcontact'))
      await d.wait(700)
      await d.type('#newContactName', 'Megan Brooks', { delay: 60 })
      await d.type('#newContactTitle', 'COO', { delay: 90 })
      await d.type('#newContactEmail', 'm.brooks@techcorp.com', { delay: 45 })
      await d.hover('#newContactVerification', 900)
      await d.click(page.locator('#addContactModal').getByRole('button', { name: 'Add Contact' }))
      await d.wait(1300)
      await d.hover('#cdDecisionMakers', 1200)
      await d.click(page.locator('#cdDecisionMakers .cd-iconbtn[title=Edit]').first())
      await d.wait(800)
      await d.type('#newContactDirectPhone', '+1 305-555-0110', { clear: true, delay: 55 })
      await d.click(page.locator('#addContactModal .btn-primary'))
      await d.wait(1300)
      await d.hover('#cdDecisionMakers', 1600)
    },
  },

  // 9 · Dashboard: detección y agendamiento en un mismo período
  'spl-dashboard': {
    app: 'platform', start: 'dashboard.html', posterAt: 0.1,
    async run({ page, d }) {
      await d.hover('#kpFunnel', 1400)
      await d.click(page.getByRole('button', { name: 'Last 7 days' }))
      await d.wait(900)
      await d.hover('#positionsChart', 900, { at: 'left', dx: 120 })
      await d.hover('#positionsChart', 900, { at: 'left', dx: 330 })
      await d.hover('#positionsChart', 1100, { at: 'left', dx: 520 })
      await d.click(page.getByRole('button', { name: 'Last 30 days' }))
      await d.wait(900)
      await d.hover('#prospectsChart', 900, { at: 'left', dx: 260 })
      await d.hover('#prospectsChart', 1100, { at: 'left', dx: 480 })
      await d.click('[data-table="positions"]')
      await d.wait(700)
      await d.hover('#positionsTable', 1500)
      await d.click('[data-table="positions"]')
      await d.wait(600)
      await d.hover('#bookingFunnel', 1800)
      await d.scroll(180, { over: '#bookingRecord' })
      await d.hover('#bookingRecord', 1600)
    },
  },

  // 10 · Settings: áreas de cada posición y España en las ciudades de búsqueda
  'spl-settings': {
    app: 'platform', start: 'settings.html', posterAt: 0.82,
    async run({ page, d }) {
      const primera = page.locator('#posList .st-row').first()
      await d.hover(primera.locator('.st-areas'), 1400)
      await d.click(primera.getByRole('button', { name: 'Edit' }))
      await d.wait(800)
      await d.hover('#posAreasInput', 900)
      await d.click(page.locator('#posAreasInput label', { hasText: 'Sales' }))
      await d.wait(500)
      await d.click(page.locator('#posAreasInput label', { hasText: 'Sales' }))
      await d.hover('#positionModal .field-hint >> nth=-1', 1300)
      await d.click(page.locator('#positionModal').getByRole('button', { name: 'Cancel' }))
      await d.wait(600)
      await d.click('.st-navitem[data-section="cities"]')
      await d.wait(800)
      await d.select('#cityCountry', 'ES')
      await d.wait(700)
      await d.hover('#citySub', 1200)
      await d.hover('#citySummary', 1200)
      await d.hover(page.locator('#cityList .st-day').first(), 1000)
      await d.click(page.locator('#cityList .op-actionbtn').first())
      await d.wait(800)
      await d.hover('#cityCountryHint', 1600)
      await d.click(page.locator('#cityModal').getByRole('button', { name: 'Cancel' }))
      await d.wait(500)
    },
  },
}

// ---------- grabación ----------
const only = process.argv.slice(2)
const pedidos = only.length ? only : Object.keys(clips)
const desconocidos = pedidos.filter(id => !clips[id])
if (desconocidos.length) throw new Error(`Clips que no existen: ${desconocidos.join(', ')}`)
await fs.mkdir(OUT, { recursive: true })

const browser = await chromium.launch()
const fallas = []
try {
  for (const id of pedidos) {
    process.stdout.write(`● ${id} … `)
    try { console.log(await grabar(id, clips[id])) } catch (e) {
      fallas.push(id)
      console.log(`FALLÓ\n  ${String(e.message).split('\n').slice(0, 4).join('\n  ')}`)
    }
  }
} finally {
  await browser.close()
  await fs.rm(FRAMES, { recursive: true, force: true })
}
if (fallas.length) { console.error(`\nSin grabar: ${fallas.join(', ')}`); process.exit(1) }

async function grabar(id, clip) {
  const app = APPS[clip.app]
  const srv = await serve(app.root)
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'en-US' })
  try {
    await context.addInitScript(`(() => { try { ${app.init} } catch (e) {} })()`)
    await context.addInitScript({ path: path.join(REC, 'lib/cursor.js') })
    const page = await context.newPage()
    await page.goto(srv.url + clip.start)
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    if (clip.setup) await clip.setup({ page })
    const d = director(page)
    await d.init()
    await page.waitForTimeout(300)
    const capture = await startCapture(page, path.join(FRAMES, id))
    await page.waitForTimeout(700)
    try { await clip.run({ page, d }) } catch (e) { await capture.stop(); throw e }
    await page.waitForTimeout(TAIL * 1000)
    const fin = capture.now()
    const frames = await capture.stop()
    const dur = await encode(frames, { out: path.join(OUT, `${id}.webm`), duration: fin })
    await fs.copyFile(frameAt(frames, fin * clip.posterAt).file, path.join(OUT, `${id}.jpg`))
    const kb = Math.round((await fs.stat(path.join(OUT, `${id}.webm`))).size / 1024)
    return `${Math.round(dur * 10) / 10} s · ${kb} KB`
  } finally {
    await context.close()
    srv.close()
  }
}

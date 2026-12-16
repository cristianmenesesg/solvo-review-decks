// Clips del Sprint Review 24, grabados sobre el prototipo de Solvo Platform — Fase 1
// (FSPL-1 · Habilitación Solvo Platform Prospect Engine Modular Fase-1).
//
//   node recording/sprint-24.mjs [clip ...]
//
// Reusa el grabador de los micrositios (websites/solvo-genai-microsites/recording):
// su Playwright, el cursor visible, el director de movimientos y la captura por
// CDP. Cada clip abre un navegador limpio a 1440×900, recorre el prototipo y deja
// en reviews/sprint-24/clips/ el <clip>.webm (VP9) y su póster <clip>.jpg.
//
// Al navegar se cuela un cuadro de la página anterior en el screencast: los clips
// que cambian de página usan nav(), que corta la captura antes del cambio y la
// retoma con la página nueva cargada.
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
const OUT = path.resolve(HERE, '../reviews/sprint-24/clips')
const FRAMES = path.join(HERE, '.frames')
const TAIL = 1.6 // segundos quietos al final, antes de que el clip vuelva a empezar

const ROOT = path.join(PROTOS, 'solvo-platform-ui-fase-1')
const BASE = `localStorage.setItem('theme','light'); localStorage.setItem('sidebarCollapsed','0');`
const ADMIN = `localStorage.setItem('user', JSON.stringify({id:'uuid-staff-005',name:'Pedro Sánchez',shortName:'Pedro S.',email:'pedro.sanchez@solvo.global',role:'administrador'}));`
const APPS = {
  login: { root: ROOT, init: `localStorage.removeItem('user'); ${BASE}` },
  platform: { root: ROOT, init: `${ADMIN} ${BASE}` },
}

// Selector de país o de estado de la barra (renderShellPicker): abre, marca o desmarca y cierra.
async function picker(page, d, id, labels) {
  await d.click(`#${id}-toggle`)
  await d.wait(500)
  for (const l of labels) {
    await d.click(page.locator(`#${id}-list label`, { hasText: l }).first())
    await d.wait(350)
  }
  await d.click(`#${id}-done`)
  await d.wait(900)
}
// Filtro «Direct or mobile phone» del popup de filtros.
async function telefono(page, d) {
  await d.click(page.getByRole('button', { name: /^Filters/ }))
  await d.wait(700)
  await d.click('#modalRail [data-cat="phone"]')
  await d.wait(600)
  await d.hover('#modalPanel', 900)
  await d.click(page.locator('#modalPanel label, #modalPanel button', { hasText: 'Has direct/mobile phone' }).first())
  await d.wait(600)
  await d.click('#modalApply')
  await d.wait(1000)
}
const cancelar = (page, modal = '#cfgModal') => page.locator(modal).getByRole('button', { name: 'Cancel' })

export const clips = {
  // 1 · Interfaz rediseñada: Dashboard → Open Positions → detalle de una vacante
  'f1-rediseno': {
    app: 'platform', start: 'dashboard.html', posterAt: 0.05,
    async run({ page, d, nav }) {
      await d.hover('#kpFunnel', 1100)
      await d.hover('#positionsChart', 900, { at: 'left', dx: 300 })
      await nav('#sidebar-container a[href="open-positions.html"]')
      await d.hover(page.locator('.op-card:visible').nth(1), 900)
      await d.hover(page.locator('.op-card-title:visible').first(), 500)
      await nav(page.locator('.op-card-title:visible').first())
      await d.hover('#vdHead', 1000)
      await d.hover('#vdSpec', 1000)
      await d.hover('#vdDecisionMakers', 1300)
      await d.click('#theme-toggle')
      await d.wait(1500)
      await d.click('#theme-toggle')
      await d.wait(700)
    },
  },

  // 2 · Filtro por país: United States / Spain, país en cada registro y estados solo de EE. UU.
  'f1-pais': {
    app: 'platform', start: 'open-positions.html', posterAt: 0.35,
    async run({ page, d }) {
      await d.hover(page.locator('.op-card:visible').first(), 1000)
      await picker(page, d, 'pickCountry', ['United States'])
      await d.hover('#pickState', 1100)
      await d.hover(page.locator('.op-card:visible').first(), 1400)
      await d.hover(page.locator('.op-card:visible').nth(1), 1100)
      await picker(page, d, 'pickCountry', ['United States'])
      await d.hover(page.locator('.op-card:visible').first(), 900)
      await d.hover(page.getByRole('button', { name: 'Export' }), 1300)
    },
  },

  // 3 · Filtro «Direct or mobile phone»
  'f1-telefono': {
    app: 'platform', start: 'prospects.html', posterAt: 0.6,
    async run({ page, d }) {
      await d.hover(page.locator('.pr-row:visible').first(), 1000)
      await telefono(page, d)
      await d.hover(page.locator('.pr-row:visible').first(), 1300)
      await d.hover(page.locator('.pr-row:visible').nth(1), 1100)
      await d.hover(page.getByRole('button', { name: 'Export' }), 1300)
    },
  },

  // 4 · Settings: posiciones y términos por país, y países con sus divisiones y ciudades
  'f1-settings': {
    app: 'platform', start: 'settings.html#terms', posterAt: 0.08,
    // El ancla #terms baja la página y corta el título: se arranca arriba.
    async setup({ page }) { await page.evaluate(() => window.scrollTo(0, 0)) },
    async run({ page, d }) {
      await d.hover(page.locator('#termList tbody tr').nth(2), 900)
      await d.select('#termCountry', 'ES')
      await d.wait(900)
      await d.select('#termCountry', 'all')
      await d.wait(500)
      await d.click(page.locator('#termList button', { hasText: 'Edit' }).first())
      await d.wait(700)
      await d.click(page.locator('#psTerms .f1-citylist-head').nth(1))
      await d.wait(700)
      await d.hover('#psTerms', 1300)
      await d.click(cancelar(page))
      await d.wait(500)
      await d.click('.st-navitem[data-section="geography"]')
      await d.wait(900)
      await d.click(page.locator('#geoMount tr.is-click', { hasText: 'Spain' }))
      await d.wait(900)
      await d.click(page.locator('#geoGroups .f1-citylist-head').nth(5))
      await d.wait(800)
      await d.hover(page.locator('#geoGroups .f1-citylist-group').nth(5), 1400)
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

// Captura en tramos: cada tramo es un screencast propio y al final se unen en
// orden, uno detrás del otro.
async function tramos(page, dir) {
  const hechos = []
  let cur = null
  const abrir = async () => { cur = await startCapture(page, path.join(dir, String(hechos.length))) }
  const cerrar = async () => { const dur = cur.now(); hechos.push({ dur, frames: await cur.stop() }); cur = null }
  await abrir()
  return {
    cut: cerrar,
    resume: abrir,
    now: () => hechos.reduce((a, h) => a + h.dur, 0) + (cur ? cur.now() : 0),
    async stop() {
      if (cur) await cerrar()
      const out = []
      let off = 0
      for (const h of hechos) {
        for (const f of h.frames) if (f.t <= h.dur) out.push({ t: f.t + off, file: f.file })
        off += h.dur
      }
      return out
    },
  }
}

async function grabar(id, clip) {
  const app = APPS[clip.app]
  const srv = await serve(app.root)
  const context = await browser.newContext({ viewport: clip.viewport || { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light', locale: 'en-US' })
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
    const capture = await tramos(page, path.join(FRAMES, id))
    await page.waitForTimeout(700)
    // Cambio de página: se señala el enlace, se corta la captura, se navega y
    // se retoma con la página nueva ya cargada (sin cuadros de la anterior).
    const nav = async target => {
      await d.hover(target, 350)
      await capture.cut()
      const l = typeof target === 'string' ? page.locator(target).first() : target
      await Promise.all([page.waitForNavigation(), l.click()])
      await page.waitForLoadState('networkidle')
      await page.evaluate(() => document.fonts.ready)
      await d.init()
      await page.waitForTimeout(400)
      await capture.resume()
      await page.waitForTimeout(500)
    }
    try { await clip.run({ page, d, nav }) } catch (e) { await capture.stop(); throw e }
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

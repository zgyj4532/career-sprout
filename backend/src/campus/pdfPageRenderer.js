import puppeteer from 'puppeteer'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { releaseHeavyWork, resolveBrowserExecutable, tryAcquireHeavyWork } from '../services/pdfGenerator.js'
export { resolveBrowserExecutable }
import { LIMITS, imageHeaderFromBytes, limitError, noteScannedPdfPages } from './importLimits.js'
import { readBoundedFile } from './importDocument.js'
import { logEvent } from '../utils/diagnostics.js'

const require = createRequire(import.meta.url)
const PDFJS_SCRIPT_PATH = require.resolve('pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js')
const PDFJS_WORKER_PATH = require.resolve('pdf-parse/lib/pdf.js/v1.10.100/build/pdf.worker.js')
const PDFJS_CMAP_DIR = path.dirname(require.resolve('pdf-parse/lib/pdf.js/v1.10.88/web/cmaps/Adobe-GB1-0.bcmap'))

const LOCAL_ORIGIN = 'https://pdf-local.invalid'
const INDEX_HTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><script src="${LOCAL_ORIGIN}/pdf.js"></script></head><body></body></html>`

export async function renderPdfPagesToImages(filePath, pageNumbers = [], {
  signal,
  timeoutMs = 45000,
  maxPixels = LIMITS.maxRenderedPagePixels,
  env = process.env,
  onBlockedRequest,
} = {}) {
  const uniquePages = [...new Set(pageNumbers)].filter((num) => Number.isInteger(num) && num >= 1)
  if (!uniquePages.length) return { busy: false, pages: new Map() }
  noteScannedPdfPages(uniquePages.length)
  if (!Number.isInteger(maxPixels) || maxPixels < 10_000 || maxPixels > LIMITS.maxImagePixels) {
    throw limitError('PIXEL_LIMIT')
  }
  const pdfBytes = await readBoundedFile(filePath)
  if (!tryAcquireHeavyWork()) return { busy: true, pages: new Map() }

  let browser
  let timer
  let timedOut = false
  let abortHandler
  const startedAt = Date.now()
  logEvent('pdf_ocr_render.started', { pages: uniquePages.length })

  try {
    if (signal?.aborted) throw limitError('IMPORT_CANCELLED')
    const executablePath = resolveBrowserExecutable(env)
    browser = await puppeteer.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      timeout: Math.min(30000, timeoutMs),
    })

    const closeBrowser = () => { void browser?.close().catch(() => {}) }
    abortHandler = () => closeBrowser()
    signal?.addEventListener('abort', abortHandler, { once: true })
    timer = setTimeout(() => { timedOut = true; closeBrowser() }, timeoutMs)
    if (signal?.aborted) throw limitError('IMPORT_CANCELLED')

    const tab = await browser.newPage()
    tab.setDefaultTimeout(timeoutMs)
    await tab.setRequestInterception(true)
    const pdfJsBody = readFileSync(PDFJS_SCRIPT_PATH)
    const pdfWorkerBody = readFileSync(PDFJS_WORKER_PATH)

    tab.on('request', (request) => {
      const url = request.url()
      if (url === `${LOCAL_ORIGIN}/index.html`) {
        void request.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: INDEX_HTML }).catch(() => {})
        return
      }
      if (url === `${LOCAL_ORIGIN}/pdf.js`) {
        void request.respond({ status: 200, contentType: 'application/javascript; charset=utf-8', body: pdfJsBody }).catch(() => {})
        return
      }
      if (url === `${LOCAL_ORIGIN}/pdf.worker.js`) {
        void request.respond({ status: 200, contentType: 'application/javascript; charset=utf-8', body: pdfWorkerBody }).catch(() => {})
        return
      }
      if (url.startsWith(`${LOCAL_ORIGIN}/cmaps/`)) {
        const name = url.slice(`${LOCAL_ORIGIN}/cmaps/`.length)
        if (/^[A-Za-z0-9._-]+\.bcmap$/.test(name)) {
          const cmapFile = path.join(PDFJS_CMAP_DIR, name)
          if (existsSync(cmapFile) && statSync(cmapFile).isFile()) {
            void request.respond({ status: 200, contentType: 'application/octet-stream', body: readFileSync(cmapFile) }).catch(() => {})
            return
          }
        }
      }
      onBlockedRequest?.(url)
      void request.abort('blockedbyclient').catch(() => {})
    })

    await tab.goto(`${LOCAL_ORIGIN}/index.html`, { waitUntil: 'load', timeout: Math.min(20000, timeoutMs) })

    const renderedRows = await tab.evaluate(async ({ base64Pdf, pages, pixelCap, maxEmbeddedPixels, origin }) => {
      const lib = globalThis.pdfjsDistBuildPdf || globalThis['pdfjs-dist/build/pdf'] || globalThis.PDFJS
      const PDFJS = lib?.PDFJS || lib
      if (!PDFJS || typeof PDFJS.getDocument !== 'function') {
        throw new Error('PDFJS_INIT_FAILED')
      }
      PDFJS.disableWorker = true
      PDFJS.workerSrc = `${origin}/pdf.worker.js`
      PDFJS.isEvalSupported = false
      PDFJS.cMapUrl = `${origin}/cmaps/`
      PDFJS.cMapPacked = true
      PDFJS.maxImageSize = maxEmbeddedPixels

      const binary = globalThis.atob(base64Pdf)
      const data = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) data[i] = binary.charCodeAt(i)

      const doc = await PDFJS.getDocument({
        data,
        cMapUrl: `${origin}/cmaps/`,
        cMapPacked: true,
        isEvalSupported: false,
      })
      const outputs = []
      try {
        for (const pageNum of pages) {
          if (pageNum < 1 || pageNum > doc.numPages) {
            throw new Error('PAGE_OUT_OF_RANGE')
          }
          const pdfPage = await doc.getPage(pageNum)
          try {
            const vp1 = pdfPage.getViewport(1)
            const basePixels = Math.max(1, vp1.width * vp1.height)
            const scaleCap = Math.sqrt(pixelCap / basePixels)
            const scale = Math.max(0.4, Math.min(2.0, scaleCap * 0.995))
            const viewport = pdfPage.getViewport(scale)
            const width = Math.max(1, Math.floor(viewport.width))
            const height = Math.max(1, Math.floor(viewport.height))
            if (width * height > pixelCap) throw new Error('RENDER_PIXEL_LIMIT')

            const canvas = globalThis.document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const context = canvas.getContext('2d', { alpha: false })
            context.fillStyle = '#ffffff'
            context.fillRect(0, 0, width, height)
            await pdfPage.render({ canvasContext: context, viewport }).promise
            const dataUrl = canvas.toDataURL('image/png')
            canvas.width = 0
            canvas.height = 0
            outputs.push({ page: pageNum, dataUrl, width, height })
          } finally {
            pdfPage.cleanup()
          }
        }
      } finally {
        await doc.destroy()
      }
      return outputs
    }, {
      base64Pdf: pdfBytes.toString('base64'),
      pages: uniquePages,
      pixelCap: maxPixels,
      maxEmbeddedPixels: LIMITS.maxImagePixels,
      origin: LOCAL_ORIGIN,
    })

    const pages = new Map()
    for (const row of renderedRows) {
      if (typeof row?.dataUrl !== 'string' || !row.dataUrl.startsWith('data:image/png;base64,')) {
        throw limitError('PDF_RENDER_FAILED')
      }
      const pngBytes = Buffer.from(row.dataUrl.slice('data:image/png;base64,'.length), 'base64')
      const header = imageHeaderFromBytes(pngBytes)
      if (header.width * header.height > maxPixels) throw limitError('PIXEL_LIMIT')
      pages.set(row.page, row.dataUrl)
    }

    logEvent('pdf_ocr_render.completed', { pages: pages.size, durationMs: Date.now() - startedAt })
    return { busy: false, pages }
  } catch (error) {
    const code = signal?.aborted
      ? 'IMPORT_CANCELLED'
      : timedOut || error?.name === 'TimeoutError'
        ? 'PDF_RENDER_TIMEOUT'
        : ['SCANNED_PAGE_LIMIT', 'PIXEL_LIMIT', 'FILE_LIMIT', 'FILE_CHANGED'].includes(error?.code)
          ? error.code
          : 'PDF_RENDER_FAILED'
    logEvent('pdf_ocr_render.failed', { code, durationMs: Date.now() - startedAt })
    throw limitError(code)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abortHandler)
    if (browser) await browser.close().catch(() => {})
    releaseHeavyWork()
  }
}

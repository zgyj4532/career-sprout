import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import express from 'express'
import mongoose from 'mongoose'
import PDFDocument from 'pdfkit'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { LIMITS, imageHeaderFromBytes, limitError } from '../importLimits.js'
import { parseInChild } from '../importParse.js'
import { renderPdfPagesToImages } from '../pdfPageRenderer.js'
import { heavyWorkBusy, releaseHeavyWork, tryAcquireHeavyWork } from '../../services/pdfGenerator.js'
import { CampusConfirmLedger, CampusImportDraft, CampusImportQuota } from '../models.js'

function crc32(buf) {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i]
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const tag = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])), 0)
  return Buffer.concat([len, tag, data, crc])
}

function createSolidPng(width = 48, height = 48, [r, g, b] = [20, 90, 70]) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const rowBytes = 1 + width * 3
  const raw = Buffer.alloc(rowBytes * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowBytes
    raw[rowStart] = 0
    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 3
      raw[px] = r
      raw[px + 1] = g
      raw[px + 2] = b
    }
  }
  const idat = zlib.deflateSync(raw)
  return Buffer.concat([signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))])
}

async function writePdf(filePath, buildPages) {
  const doc = new PDFDocument({ size: 'A4', autoFirstPage: false, compress: false })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.once('end', resolve)
    doc.once('error', reject)
  })
  buildPages(doc)
  doc.end()
  await done
  const bytes = Buffer.concat(chunks)
  await fs.writeFile(filePath, bytes)
  return bytes
}

let memory
let server
let directory
let uid = 'scanned-pdf-student'
let processDraft
let mergePageOcrText
const savedEnv = Object.fromEntries(['NODE_ENV', 'REDIS_URL', 'CAMPUS_IMPORT_DIR'].map((k) => [k, process.env[k]]))

before(async () => {
  process.env.NODE_ENV = 'test'
  process.env.REDIS_URL = ''
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'campus-scanned-pdf-'))
  process.env.CAMPUS_IMPORT_DIR = directory
  const cache = await import('../../middleware/cacheLayer.js')
  await cache.closeCacheConnection()
  const importsMod = await import('../imports.js')
  processDraft = importsMod.processDraft
  mergePageOcrText = importsMod.mergePageOcrText
  const { globalErrorHandler } = await import('../../middleware/globalErrorHandler.js')
  memory = await MongoMemoryServer.create()
  await mongoose.connect(memory.getUri())
  await Promise.all([CampusImportQuota.init(), CampusImportDraft.init(), CampusConfirmLedger.init()])
  const app = express()
  app.use(express.json())
  app.use((req, _res, next) => { req.user = { uid }; next() })
  app.use(importsMod.default, globalErrorHandler)
  server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
})

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  await (await import('../../middleware/cacheLayer.js')).closeCacheConnection()
  await mongoose.disconnect()
  if (memory) await memory.stop()
  if (directory) await fs.rm(directory, { recursive: true, force: true })
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
})

async function getDraftView(id) {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/imports/${id}`)
  return { status: res.status, body: await res.json() }
}

test('parseInChild marks 1-5 page scanned PDFs as needsVision and rejects >5 scanned pages with SCANNED_PAGE_LIMIT', async () => {
  const samplePng = createSolidPng(64, 64)
  const twoPageFile = path.join(directory, 'two-page-scan.pdf')
  await writePdf(twoPageFile, (doc) => {
    for (let i = 0; i < 2; i += 1) {
      doc.addPage()
      doc.image(samplePng, 60, 80, { width: 460, height: 640 })
    }
  })
  const parsedTwo = await parseInChild(twoPageFile, { mode: 'pdf' })
  assert.equal(parsedTwo.ok, true)
  assert.equal(parsedTwo.needsVision, true)
  assert.equal(parsedTwo.complete, false)
  assert.equal(parsedTwo.blocks.length, 2)
  assert.ok(parsedTwo.blocks.every((b) => b.status === 'partial'))

  const sixPageFile = path.join(directory, 'six-page-scan.pdf')
  await writePdf(sixPageFile, (doc) => {
    for (let i = 0; i < LIMITS.maxScannedPdfPages + 1; i += 1) {
      doc.addPage()
      doc.image(samplePng, 60, 80, { width: 460, height: 640 })
    }
  })
  const parsedSix = await parseInChild(sixPageFile, { mode: 'pdf' })
  assert.equal(parsedSix.ok, false)
  assert.equal(parsedSix.code, 'SCANNED_PAGE_LIMIT')
})

test('renderPdfPagesToImages renders offline bounded PNGs, respects heavyWork lock, and releases lock after render', async () => {
  const samplePng = createSolidPng(80, 80, [15, 110, 86])
  const pdfFile = path.join(directory, 'render-test.pdf')
  await writePdf(pdfFile, (doc) => {
    doc.addPage()
    doc.image(samplePng, 50, 60, { width: 480, height: 680 })
    doc.addPage()
    doc.image(samplePng, 50, 60, { width: 480, height: 680 })
  })

  assert.equal(tryAcquireHeavyWork(), true)
  const whileBusy = await renderPdfPagesToImages(pdfFile, [1])
  assert.equal(whileBusy.busy, true)
  releaseHeavyWork()

  const blocked = []
  const rendered = await renderPdfPagesToImages(pdfFile, [2], {
    maxPixels: 1_200_000,
    onBlockedRequest: (url) => blocked.push(url),
  })
  assert.equal(heavyWorkBusy(), false)
  assert.equal(rendered.busy, false)
  assert.equal(rendered.pages.size, 1)
  const dataUrl = rendered.pages.get(2)
  assert.match(dataUrl, /^data:image\/png;base64,/)
  const pngBytes = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64')
  const header = imageHeaderFromBytes(pngBytes)
  assert.ok(header.width * header.height <= 1_200_000)
  assert.ok(blocked.every((url) => !url.startsWith('http://') && !url.includes('googleapis')))
})

test('mixed text + header-image + scanned PDF checkpoints per page, recovers via continue without re-billing OCR, and flags VISION_UNVERIFIED', async () => {
  assert.equal(
    mergePageOcrText('林知行  13800001111', '浙江工业大学 软件工程'),
    '林知行  13800001111\n浙江工业大学 软件工程',
  )
  assert.equal(
    mergePageOcrText('林知行 13800001111', '林知行  13800001111\n浙江工业大学 软件工程'),
    '林知行  13800001111\n浙江工业大学 软件工程',
  )

  const samplePng = createSolidPng(64, 64)
  const draftId = new mongoose.Types.ObjectId()
  const pdfPath = path.join(directory, `${draftId}.pdf`)
  const bytes = await writePdf(pdfPath, (doc) => {
    // Page 1: sufficient direct body text -> status 'read'
    doc.addPage()
    doc.fontSize(12).text(
      'Education: Test University 2021.09-2025.06 Bachelor of Software Engineering. '
      + 'Coursework and campus engineering practice with full readable body text layer across multiple lines.',
      72,
      200,
      { width: 440 },
    )
    doc.text('Campus lab assistant work supporting 40 students in software testing workshops.', 72, 280)
    doc.text(' Additional verified body text line to exceed the body item threshold cleanly.', 72, 320)
    doc.text(' Fourth body text line ensuring direct text classification without OCR.', 72, 360)

    // Page 2: header-only text + image body -> PDF_BODY_UNREAD ('partial')
    doc.addPage()
    doc.fontSize(11).text('HeaderContact: 13800001111', 72, 30)
    doc.image(samplePng, 72, 100, { width: 450, height: 620 })

    // Page 3: pure scanned image -> NO_TEXT_LAYER ('partial')
    doc.addPage()
    doc.image(samplePng, 72, 80, { width: 450, height: 640 })
  })

  let draft = await CampusImportDraft.create({
    _id: draftId,
    userId: uid,
    purpose: 'resume',
    status: 'received',
    phase: '文件已收好',
    filePath: pdfPath,
    filename: '混合扫描简历.pdf',
    mime: 'application/pdf',
    kind: 'pdf',
    bytes: bytes.length,
    expectedBytes: bytes.length,
    uploadComplete: true,
    leaseToken: 'lease-1',
    leaseUntil: new Date(Date.now() + 300000),
  })

  const renderCalls = []
  const ocrCalls = []

  // First attempt: Page 2 OCR succeeds, Page 3 OCR times out
  await processDraft(draft, {
    renderPdfPages: async (_file, pages) => {
      renderCalls.push([...pages])
      return {
        busy: false,
        pages: new Map(pages.map((p) => [p, `data:image/png;base64,PAGE_${p}`])),
      }
    },
    ocr: async ({ imageDataUrl }) => {
      ocrCalls.push(imageDataUrl)
      if (imageDataUrl.endsWith('PAGE_2')) {
        return '校园选课小程序项目\n2024年03月-2024年09月 参与前端界面优化，服务 300 名同学，没有担任负责人。'
      }
      throw limitError('OCR_TIMEOUT')
    },
    runModels: async () => assert.fail('must not call LLM while page 3 OCR timed out'),
  })

  assert.deepEqual(renderCalls, [[2, 3]])
  assert.deepEqual(ocrCalls, ['data:image/png;base64,PAGE_2', 'data:image/png;base64,PAGE_3'])
  await CampusImportDraft.updateOne({ _id: draftId }, { $set: { leaseUntil: null } })

  const afterFailure = await getDraftView(String(draftId))
  assert.equal(afterFailure.status, 200)
  assert.equal(afterFailure.body.data.status, 'failed')
  assert.equal(afterFailure.body.data.code, 'OCR_TIMEOUT')
  assert.equal(afterFailure.body.data.canContinue, true)
  assert.equal(afterFailure.body.data.blocks[0].status, 'read')
  assert.equal(afterFailure.body.data.blocks[1].status, 'vision_unverified')
  assert.match(afterFailure.body.data.blocks[1].text, /HeaderContact: 13800001111/)
  assert.match(afterFailure.body.data.blocks[1].text, /服务 300 名同学/)
  assert.equal(afterFailure.body.data.blocks[2].status, 'partial')

  // Second attempt (continue): must ONLY render & OCR Page 3, reusing Page 1 & Page 2
  draft = await CampusImportDraft.findById(draftId)
  draft.leaseToken = 'lease-2'
  draft.leaseUntil = new Date(Date.now() + 300000)
  await draft.save()

  await processDraft(draft, {
    renderPdfPages: async (_file, pages) => {
      renderCalls.push([...pages])
      return {
        busy: false,
        pages: new Map(pages.map((p) => [p, `data:image/png;base64,PAGE_${p}`])),
      }
    },
    ocr: async ({ imageDataUrl }) => {
      ocrCalls.push(imageDataUrl)
      return '技能与证书：英语六级，熟悉 React'
    },
    runModels: async ({ blocks, issues, userId, operationId }) => {
      assert.equal(blocks[0].status, 'read')
      assert.equal(blocks[1].status, 'vision_unverified')
      assert.equal(blocks[2].status, 'vision_unverified')
      const { runImportModels } = await import('../importAi.js')
      return runImportModels({
        blocks,
        issues,
        userId,
        operationId,
        generate: async () => JSON.stringify({
          name: '',
          phone: '13800001111',
          education: [{
            sourceBlockId: 'page-1',
            evidence: 'Test University',
            institution: 'Test University',
            degree: 'Bachelor',
            field: 'Software Engineering',
            dateText: '2021.09-2025.06',
            fullText: 'Education: Test University 2021.09-2025.06 Bachelor of Software Engineering.',
          }],
          experiences: [{
            sourceBlockId: 'page-2',
            evidence: '参与前端界面优化',
            kind: 'project',
            title: '校园选课小程序项目',
            dateText: '2024年03月-2024年09月',
            fullText: '校园选课小程序项目\n2024年03月-2024年09月 参与前端界面优化，服务 300 名同学，没有担任负责人。',
          }],
          skills: [{ sourceBlockId: 'page-3', evidence: '熟悉 React', name: 'React' }],
        }),
      })
    },
  })

  assert.deepEqual(renderCalls, [[2, 3], [3]])
  assert.equal(ocrCalls.filter((item) => item.endsWith('PAGE_2')).length, 1)
  assert.equal(ocrCalls.filter((item) => item.endsWith('PAGE_3')).length, 2)
  await CampusImportDraft.updateOne({ _id: draftId }, { $set: { leaseUntil: null } })

  const afterResume = await getDraftView(String(draftId))
  assert.equal(afterResume.body.data.status, 'review')
  assert.equal(afterResume.body.data.experiences, 1)
  assert.equal(afterResume.body.data.skills, 1)
  const issueCodes = afterResume.body.data.issues.map((i) => `${i.blockId}:${i.code}`)
  assert.ok(issueCodes.includes('page-2:VISION_UNVERIFIED'))
  assert.ok(issueCodes.includes('page-3:VISION_UNVERIFIED'))
  assert.ok(!issueCodes.some((item) => item.endsWith('NO_TEXT_LAYER') || item.endsWith('PDF_BODY_UNREAD')))
})

test('all-blank scanned PDF ends in terminal NO_TEXT_LAYER and >5 scanned pages ends in terminal SCANNED_PAGE_LIMIT', async () => {
  const samplePng = createSolidPng(48, 48, [255, 255, 255])

  // Case 1: 1-page blank scanned PDF -> OCR yields NO_TEXT_LAYER -> terminal
  const blankId = new mongoose.Types.ObjectId()
  const blankPath = path.join(directory, `${blankId}.pdf`)
  const blankBytes = await writePdf(blankPath, (doc) => {
    doc.addPage()
    doc.image(samplePng, 50, 50, { width: 400, height: 500 })
  })
  const blankDraft = await CampusImportDraft.create({
    _id: blankId,
    userId: uid,
    purpose: 'resume',
    status: 'received',
    filePath: blankPath,
    filename: '空白扫描件.pdf',
    mime: 'application/pdf',
    kind: 'pdf',
    bytes: blankBytes.length,
    expectedBytes: blankBytes.length,
    uploadComplete: true,
    leaseToken: 'lease-blank',
    leaseUntil: new Date(Date.now() + 300000),
  })
  await processDraft(blankDraft, {
    renderPdfPages: async () => ({ busy: false, pages: new Map([[1, 'data:image/png;base64,BLANK']]) }),
    ocr: async () => { throw limitError('NO_TEXT_LAYER') },
  })
  const blankView = await getDraftView(String(blankId))
  assert.equal(blankView.body.data.status, 'failed')
  assert.equal(blankView.body.data.code, 'NO_TEXT_LAYER')
  assert.equal(blankView.body.data.canContinue, false)

  // Case 2: 6-page scanned PDF -> SCANNED_PAGE_LIMIT before render/OCR -> terminal
  const overId = new mongoose.Types.ObjectId()
  const overPath = path.join(directory, `${overId}.pdf`)
  const overBytes = await writePdf(overPath, (doc) => {
    for (let i = 0; i < 6; i += 1) {
      doc.addPage()
      doc.image(samplePng, 50, 50, { width: 400, height: 500 })
    }
  })
  const overDraft = await CampusImportDraft.create({
    _id: overId,
    userId: uid,
    purpose: 'resume',
    status: 'received',
    filePath: overPath,
    filename: '超页扫描件.pdf',
    mime: 'application/pdf',
    kind: 'pdf',
    bytes: overBytes.length,
    expectedBytes: overBytes.length,
    uploadComplete: true,
    leaseToken: 'lease-over',
    leaseUntil: new Date(Date.now() + 300000),
  })
  await processDraft(overDraft, {
    renderPdfPages: async () => assert.fail('must not render when scanned pages > 5'),
    ocr: async () => assert.fail('must not call OCR when scanned pages > 5'),
  })
  const overView = await getDraftView(String(overId))
  assert.equal(overView.body.data.status, 'failed')
  assert.equal(overView.body.data.code, 'SCANNED_PAGE_LIMIT')
  assert.equal(overView.body.data.canContinue, false)
  assert.match(overView.body.data.phase, /5 页上限/)
})

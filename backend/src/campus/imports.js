import express from 'express'
import fs from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import mongoose from 'mongoose'
import { asyncHandler } from '../middleware/errorHandler.js'
import { parseInChild, readImportImage } from './importParse.js'
import { runImportModels } from './importAi.js'
import { extractImageText } from './ocrService.js'
import { renderPdfPagesToImages } from './pdfPageRenderer.js'
import { campusError } from './errors.js'
import { LIMITS, limitError, noteScannedPdfPages } from './importLimits.js'
import { importModelQuota } from './importModelQuota.js'
import { IMPORT_ROOT, IMPORT_WORK_BYTES, accountImport, importQuotaBook, removeImportFiles } from './importStorage.js'
import { confirmImport, previewConfirmation, restoreImport, retryImportCache } from './importConfirm.js'
import { stableImportId } from './confirmLedger.js'
import { CampusConfirmLedger, CampusImportDraft } from './models.js'

const TYPES = new Map([
  ['application/pdf', 'pdf'], ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
  ['image/png', 'png'], ['image/jpeg', 'jpeg'], ['image/webp', 'webp'],
])
const LEASE_MS = 300000
const TERMINAL_CODES = new Set([
  'IMPORT_RESULT_UNKNOWN', 'IMPORT_VALIDATION', 'MODEL_BUDGET_EXCEEDED',
  'NO_TEXT_LAYER', 'SCANNED_PAGE_LIMIT', 'FILE_LIMIT', 'TEXT_TOO_LONG',
  'UNZIP_LIMIT', 'PAGE_LIMIT', 'PIXEL_LIMIT', 'FRAME_LIMIT',
  'IMAGE_HEADER', 'DOCX_INVALID', 'IMPORT_TYPE',
])
const router = express.Router()
const ownFilter = (id, uid) => ({ _id: id, userId: uid, purpose: { $ne: 'job' } })

export function mergePageOcrText(priorText = '', ocrText = '') {
  const cleanOcr = String(ocrText || '').trim()
  const cleanPrior = String(priorText || '').trim()
  if (!cleanPrior) return cleanOcr
  if (!cleanOcr) return cleanPrior
  const compactOcr = cleanOcr.replace(/\s+/g, '')
  const missingLines = cleanPrior
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !compactOcr.includes(line.replace(/\s+/g, '')))
  return missingLines.length ? `${missingLines.join('\n')}\n${cleanOcr}` : cleanOcr
}

export function failurePhase(code) {
  switch (code) {
    case 'SCANNED_PAGE_LIMIT':
      return '材料已保留：需要图片识别的 PDF 页面超过 5 页上限，请节选简历页后重新上传'
    case 'PAGE_LIMIT':
      return '材料已保留：PDF 超过 30 页上限，请节选简历页后重新上传'
    case 'NO_TEXT_LAYER':
      return '材料已保留：未识别到可读文字，请核对原件或更换清晰文件'
    case 'TEXT_TOO_LONG':
      return '材料已保留：提取文字超过字数上限，请精简文件后重新上传'
    case 'OCR_UNAVAILABLE':
      return '材料已保留：图片文字识别服务未就绪，稍后可点击继续读取'
    case 'OCR_TIMEOUT':
      return '材料已保留：页面文字识别超时，可点击继续读取重试剩余页面'
    case 'OCR_FAILED':
      return '材料已保留：页面文字识别暂时未完成，可点击继续读取重试'
    case 'PDF_RENDER_TIMEOUT':
    case 'PDF_RENDER_FAILED':
      return '材料已保留：扫描页渲染暂时未完成，可点击继续读取重试'
    default:
      return '材料已保留，整理未完成'
  }
}

async function ownedDraft(id, uid) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw campusError(404, 'IMPORT_NOT_FOUND', '没有找到这份导入。')
  const draft = await CampusImportDraft.findOne(ownFilter(id, uid))
  if (!draft) throw campusError(404, 'IMPORT_NOT_FOUND', '没有找到这份导入。')
  return draft
}

function issueIds(issues, draftId) {
  return issues.map((issue, index) => ({ ...issue, id: stableImportId(draftId, `issue:${issue.code}:${issue.blockId || issue.sourceBlockId || ''}:${issue.field || ''}:${index}`) }))
}

async function hasOriginal(draft) {
  if (!draft.filePath) return false
  try { return (await fs.stat(draft.filePath)).isFile() } catch (error) { if (error.code === 'ENOENT') return false; throw error }
}

async function draftView(draft, { detail = true, ledger: suppliedLedger, ledgerLoaded = false } = {}) {
  const ledger = ledgerLoaded ? suppliedLedger : (suppliedLedger || await CampusConfirmLedger.findOne({ draftId: draft._id, userId: draft.userId }).lean())
  const conflicted = ledger?.status === 'conflicted'
  const now = Date.now()
  const active = draft.leaseUntil && new Date(draft.leaseUntil).getTime() > now
  const saving = ledger && ['pending', 'saving', 'unknown'].includes(ledger.status)
  const saveActive = saving && new Date(ledger.leaseUntil).getTime() > now
  const status = ['saved', 'restored', 'restoring'].includes(ledger?.status) ? ledger.status : saving ? saveActive ? 'saving' : 'save_unknown' : draft.status
  const result = ledger?.frozen?.material || draft.result
  const kept = await hasOriginal(draft)
  const terminal = TERMINAL_CODES.has(draft.errorCode)
  const canContinue = !active && (saving || (!['ready', 'review', 'saved', 'restored', 'restoring', 'discarding'].includes(status) && kept && !terminal))
  const view = {
    id: String(draft._id), status, phase: status === 'save_unknown' ? '保存结果未知' : status === 'restoring' ? '恢复结果未知，可以继续恢复' : draft.phase,
    kept, canContinue: Boolean(canContinue), busy: Boolean(active || status === 'busy' || saveActive),
    failed: ['failed', 'save_unknown'].includes(status), code: ledger?.errorCode || draft.errorCode || null,
    filename: draft.filename || '', mime: draft.mime, createdAt: draft.createdAt,
    summary: result?.summary || '', experiences: result?.experiences?.length || 0, skills: result?.skills?.length || 0,
    decisions: (draft.issues || []).length, resumeId: ledger?.frozen?.resumeId || (draft.resumeId ? String(draft.resumeId) : null),
    resumeTitle: ledger?.frozen?.resumeTitle || '', saved: ['saved', 'restoring'].includes(status), cachePending: Boolean(ledger?.cachePending),
    canRestore: ['saved', 'restoring'].includes(ledger?.status), frozen: Boolean(ledger && !conflicted),
  }
  if (detail) {
    const destination = ledger && !conflicted ? { candidates: ledger.frozen.candidates || [], resumeChoices: [] } : await previewConfirmation(draft)
    Object.assign(view, destination, { result, blocks: draft.blocks || [], issues: draft.issues || [] })
    view.decisions += destination.candidates.length
    if (ledger && !conflicted) {
      view.resumeId = ledger.frozen.resumeId
      view.resumeTitle = ledger.frozen.resumeTitle
      view.changes = ledger.frozen.plans.map((plan) => ({ kind: plan.kind, changed: plan.changed, created: !plan.before }))
    }
  }
  return view
}

async function claimDraft(draft) {
  const token = randomUUID()
  const claimed = await CampusImportDraft.findOneAndUpdate({ ...ownFilter(draft._id, draft.userId), $or: [{ leaseUntil: { $lte: new Date() } }, { leaseUntil: null }] }, { $set: { leaseToken: token, leaseUntil: new Date(Date.now() + LEASE_MS) } }, { new: true })
  if (!claimed) throw campusError(409, 'IMPORT_BUSY', '这份材料正在处理，请稍后查看。')
  return claimed
}

async function persistDraft(draft, values, { processing = true } = {}) {
  Object.assign(draft, values)
  await accountImport(draft, null, { processing })
  const written = await CampusImportDraft.updateOne({ _id: draft._id, userId: draft.userId, leaseToken: draft.leaseToken }, { $set: { ...values, reservedBytes: draft.reservedBytes, leaseUntil: new Date(Date.now() + LEASE_MS) } })
  if (!written.matchedCount) throw campusError(409, 'IMPORT_LEASE_EXPIRED', '另一次操作已接管这份材料，请刷新查看。')
}

async function releaseDraft(draft) {
  await CampusImportDraft.updateOne({ _id: draft._id, leaseToken: draft.leaseToken }, { $set: { leaseUntil: null } })
}

export async function processDraft(draft, {
  parseDocumentInChild = parseInChild,
  renderPdfPages = renderPdfPagesToImages,
  ocr = extractImageText,
  readImage = readImportImage,
  runModels = runImportModels,
} = {}) {
  if (await CampusConfirmLedger.exists({ draftId: draft._id })) return confirmImport(draft)
  if (['saved', 'restored', 'ready', 'review'].includes(draft.status)) return null
  if (!await hasOriginal(draft)) throw campusError(409, 'IMPORT_FILE_MISSING', '上传没有完成或原件已丢失，请丢弃后更换文件。')
  if (!draft.uploadComplete) {
    const size = (await fs.stat(draft.filePath)).size
    if (size !== draft.expectedBytes) throw campusError(409, 'IMPORT_UPLOAD_INCOMPLETE', '上次上传没有完成，请更换文件。')
    await persistDraft(draft, { uploadComplete: true, bytes: size })
  }
  try {
    if (!draft.parseComplete) {
      await persistDraft(draft, { status: 'processing', phase: '正在读取材料', errorCode: null })
      const parsed = await parseDocumentInChild(draft.filePath, {
        mode: draft.kind, previousBlocks: draft.toObject().blocks || [],
        onBlock: async (block) => {
          const blocks = [...(draft.blocks || [])]
          const index = blocks.findIndex((old) => old.id === block.id)
          if (index < 0) blocks.push(block); else blocks[index] = block
          await persistDraft(draft, { blocks })
        },
      })
      if (parsed.busy) {
        await persistDraft(draft, { status: 'busy', phase: '文件已收好', errorCode: 'IMPORT_BUSY' }, { processing: false })
        return null
      }
      const readFailed = (parsed.blocks || []).some((block) => block.status === 'failed')
      const parseOk = Boolean(parsed.ok && !readFailed)
      const parseErrorCode = readFailed ? 'PAGE_READ_FAILED' : parsed.code || null
      await persistDraft(draft, {
        blocks: parsed.blocks || draft.blocks || [],
        issues: issueIds(parsed.issues || [], String(draft._id)),
        parseComplete: parseOk,
        status: parseOk ? 'parsed' : 'failed',
        ...(parseOk ? {} : { phase: failurePhase(parseErrorCode) }),
        errorCode: parseErrorCode,
      }, { processing: parseOk })
      // Do not spend the model budget on a truncated source. Completed pages
      // are durable and the parser retries only failed blocks on Continue.
      if (!parseOk) return null
    }
    if (draft.kind === 'pdf') {
      const snapshot = draft.toObject()
      const currentBlocks = (snapshot.blocks || []).map((block) => ({ ...block }))
      let currentIssues = [...(snapshot.issues || [])]
      const pendingIndices = []
      for (let index = 0; index < currentBlocks.length; index += 1) {
        if (currentBlocks[index].kind === 'page' && currentBlocks[index].status === 'partial') {
          pendingIndices.push(index)
        }
      }
      if (pendingIndices.length > 0) {
        noteScannedPdfPages(pendingIndices.length)
        await persistDraft(draft, { status: 'processing', phase: '正在渲染扫描页面', errorCode: null })
        const pageNumbers = pendingIndices.map((idx) => (
          Number.isInteger(currentBlocks[idx].page) ? currentBlocks[idx].page : idx + 1
        ))
        const rendered = await renderPdfPages(draft.filePath, pageNumbers)
        if (rendered?.busy) {
          await persistDraft(draft, { status: 'busy', phase: '文件已收好，稍后可继续识别', errorCode: 'IMPORT_BUSY' }, { processing: false })
          return null
        }
        const renderedMap = rendered?.pages instanceof Map
          ? rendered.pages
          : new Map(Object.entries(rendered?.pages || {}).map(([k, v]) => [Number(k), v]))
        for (let step = 0; step < pendingIndices.length; step += 1) {
          const blockIndex = pendingIndices[step]
          const target = currentBlocks[blockIndex]
          const pageNumber = pageNumbers[step]
          const imageDataUrl = renderedMap.get(pageNumber)
          if (!imageDataUrl) throw limitError('PDF_RENDER_FAILED')
          await persistDraft(draft, {
            status: 'processing',
            phase: pendingIndices.length > 1 ? `正在识别扫描页文字（第 ${step + 1}/${pendingIndices.length} 页）` : '正在识别扫描页文字',
            errorCode: null,
          })
          try {
            const ocrText = await ocr({ imageDataUrl })
            const mergedText = mergePageOcrText(target.text, ocrText)
            if (mergedText.length > LIMITS.textChars) throw limitError('TEXT_TOO_LONG')
            currentBlocks[blockIndex] = { ...target, text: mergedText, status: 'vision_unverified' }
            currentIssues = [
              ...currentIssues.filter((item) => !(item.blockId === target.id && ['NO_TEXT_LAYER', 'PDF_BODY_UNREAD', 'VISION_UNVERIFIED'].includes(item.code))),
              {
                id: `${target.id}-vision`,
                code: 'VISION_UNVERIFIED',
                blockId: target.id,
                message: `第 ${pageNumber} 页文字由图片识别读取，可能存在遗漏或错字；请对照原件确认姓名、日期和重要内容。`,
              },
            ]
          } catch (ocrError) {
            if (ocrError?.code === 'NO_TEXT_LAYER') {
              if (target.text?.trim()) {
                currentBlocks[blockIndex] = { ...target, status: 'vision_unverified' }
                currentIssues = [
                  ...currentIssues.filter((item) => !(item.blockId === target.id && ['NO_TEXT_LAYER', 'PDF_BODY_UNREAD', 'VISION_UNVERIFIED'].includes(item.code))),
                  {
                    id: `${target.id}-vision`,
                    code: 'VISION_UNVERIFIED',
                    blockId: target.id,
                    message: `第 ${pageNumber} 页图片未识别出额外文字，已保留原有文字层；请对照原件核对。`,
                  },
                ]
              } else {
                currentBlocks[blockIndex] = { ...target, text: '', status: 'unreadable' }
                currentIssues = [
                  ...currentIssues.filter((item) => !(item.blockId === target.id && ['NO_TEXT_LAYER', 'PDF_BODY_UNREAD', 'VISION_UNVERIFIED'].includes(item.code))),
                  {
                    id: `${target.id}-empty`,
                    code: 'NO_TEXT_LAYER',
                    blockId: target.id,
                    message: `第 ${pageNumber} 页未识别出可读文字，请对照原件确认是否为空白页或装饰页。`,
                  },
                ]
              }
            } else {
              throw ocrError
            }
          }
          await persistDraft(draft, { blocks: currentBlocks, issues: issueIds(currentIssues, String(draft._id)) })
        }
        const totalChars = currentBlocks.reduce((sum, block) => sum + (block.text || '').length, 0)
        if (!currentBlocks.some((block) => (block.text || '').trim())) throw limitError('NO_TEXT_LAYER')
        if (totalChars > LIMITS.textChars) throw limitError('TEXT_TOO_LONG')
      }
    }
    const isImage = ['png', 'jpeg', 'webp'].includes(draft.kind)
    if (isImage) {
      const currentBlocks = draft.toObject().blocks || []
      const needsOcr = currentBlocks.some((block) => block.kind === 'image' && !block.text?.trim())
      if (needsOcr) {
        await persistDraft(draft, { status: 'processing', phase: '正在识别图片文字', errorCode: null })
        const imageDataUrl = await readImage(draft.filePath, draft.kind)
        const ocrBlocks = []
        for (const block of currentBlocks) {
          if (block.kind === 'image' && !block.text?.trim()) {
            const text = await ocr({ imageDataUrl })
            ocrBlocks.push({ ...block, text, status: 'vision_unverified' })
          } else {
            ocrBlocks.push(block)
          }
        }
        const ocrIssues = issueIds([
          ...(draft.toObject().issues || []).filter((item) => item.code !== 'VISION_UNVERIFIED'),
          ...ocrBlocks.filter((b) => b.status === 'vision_unverified').map((b) => ({
            id: `${b.id}-vision`,
            code: 'VISION_UNVERIFIED',
            blockId: b.id,
            message: '图片文字由模型读取，可能遗漏；请对照原图确认姓名、日期和重要内容。',
          })),
        ], String(draft._id))
        await persistDraft(draft, { blocks: ocrBlocks, issues: ocrIssues })
      }
    }
    await persistDraft(draft, { status: 'processing', phase: '正在整理经历', errorCode: null })
    // Mongoose arrays are proxies and cannot cross structuredClone/worker
    // boundaries. Snapshot once so checkpoint persistence cannot rehydrate the
    // pipeline's in-flight source blocks or previously received model output.
    const material = draft.toObject()
    const organized = await runModels({
      blocks: material.blocks, issues: material.issues,
      sourceText: (material.blocks || []).map((block) => block.text || '').join('\n'),
      quota: importModelQuota, operationId: String(draft._id), userId: draft.userId, state: material.modelState || {},
      onCheckpoint: async (modelState) => persistDraft(draft, { modelState }),
    })
    const issues = issueIds(organized.issues || organized.result?.issues || [], String(draft._id))
    await persistDraft(draft, { result: organized.result, blocks: organized.blocks || draft.blocks, issues, status: issues.length ? 'review' : 'ready', phase: issues.length ? '有几处需要确认' : '整理完成', errorCode: null }, { processing: false })
    return null
  } catch (error) {
    const code = error.code || 'IMPORT_FAILED'
    await persistDraft(draft, { status: 'failed', phase: failurePhase(code), errorCode: code }, { processing: false })
    return null
  }
}

router.get('/imports', asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1), limit = Number(req.query.limit || 20)
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw campusError(400, 'INVALID_PAGINATION', '分页参数不正确。')
  const filter = { userId: req.user.uid, purpose: { $ne: 'job' } }
  const [drafts, total] = await Promise.all([
    CampusImportDraft.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-blocks -modelState')
      .lean(),
    CampusImportDraft.countDocuments(filter),
  ])
  const ledgers = drafts.length
    ? await CampusConfirmLedger.find({ draftId: { $in: drafts.map((d) => d._id) }, userId: req.user.uid })
        .select('draftId status leaseUntil errorCode cachePending frozen.resumeId frozen.resumeTitle frozen.material.summary frozen.material.experiences frozen.material.skills')
        .lean()
    : []
  const ledgerByDraft = new Map(ledgers.map((row) => [String(row.draftId), row]))
  const items = await Promise.all(drafts.map((draft) => draftView(draft, {
    detail: false,
    ledger: ledgerByDraft.get(String(draft._id)) || null,
    ledgerLoaded: true,
  })))
  res.json({ success: true, data: { items, page, limit, total } })
}))

router.get('/imports/:id', asyncHandler(async (req, res) => {
  res.json({ success: true, data: await draftView(await ownedDraft(req.params.id, req.user.uid)) })
}))

router.get('/imports/:id/source', asyncHandler(async (req, res, next) => {
  const draft = await ownedDraft(req.params.id, req.user.uid)
  if (!await hasOriginal(draft)) throw campusError(404, 'IMPORT_FILE_MISSING', '没有找到原件，可能上次上传没有完成。')
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': draft.mime || 'application/octet-stream', 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(draft.filename || `source.${draft.kind}`)}` })
  res.sendFile(path.resolve(draft.filePath), (error) => { if (error) next(error) })
}))

router.post('/imports', asyncHandler(async (req, res) => {
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim()
  const kind = TYPES.get(mime)
  const expectedBytes = Number(req.headers['content-length'])
  if (!kind) throw campusError(415, 'IMPORT_TYPE', '只接受 PDF（含扫描版）、DOCX、PNG、JPEG 或 WEBP。')
  if (!Number.isSafeInteger(expectedBytes) || expectedBytes < 1) throw campusError(411, 'IMPORT_LENGTH', '上传需要声明文件长度。')
  if (expectedBytes > LIMITS.fileBytes) throw campusError(413, 'FILE_TOO_LARGE', '每份材料最多 10MB。')
  const id = new mongoose.Types.ObjectId()
  const filePath = path.join(IMPORT_ROOT, `${id}.${kind}`)
  let filename
  try { filename = decodeURIComponent(String(req.headers['x-file-name'] || `材料.${kind}`)) } catch { filename = `材料.${kind}` }
  filename = Array.from(path.basename(filename), character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 ? '' : character).join('').slice(0, 200)
  // The owner-visible record precedes capacity reservation and disk creation.
  // A crash anywhere after this point leaves a discoverable, discardable draft.
  let draft = await CampusImportDraft.create({ _id: id, userId: req.user.uid, purpose: 'resume', status: 'uploading', phase: '正在接收文件', filePath, filename, mime, kind, expectedBytes, leaseToken: randomUUID(), leaseUntil: new Date(Date.now() + LEASE_MS) })
  const reserved = await importQuotaBook.reserve({ uid: req.user.uid, draftId: String(id), bytes: expectedBytes + IMPORT_WORK_BYTES })
  if (!reserved.ok) {
    await CampusImportDraft.deleteOne({ _id: id, userId: req.user.uid })
    throw campusError(409, reserved.code, reserved.code === 'GLOBAL_FULL' ? '暂存空间已满，可以丢弃自己的材料或稍后再试。' : '个人暂存已达上限，请先丢弃不再需要的导入。')
  }
  try {
    await fs.mkdir(IMPORT_ROOT, { recursive: true, mode: 0o700 })
    let bytes = 0
    let renewedAt = Date.now()
    const counter = new Transform({
      transform(chunk, encoding, callback) {
        bytes += chunk.length
        if (bytes > expectedBytes || bytes > LIMITS.fileBytes) return callback(campusError(413, 'FILE_TOO_LARGE', '上传超过声明大小。'))
        if (Date.now() - renewedAt > 30000) {
          renewedAt = Date.now()
          CampusImportDraft.updateOne({ _id: id, leaseToken: draft.leaseToken }, { $set: { leaseUntil: new Date(Date.now() + LEASE_MS) } }).then((updated) => callback(updated.matchedCount ? null : campusError(409, 'IMPORT_LEASE_EXPIRED', '上传已停止。'), chunk), callback)
        } else callback(null, chunk)
      },
    })
    await pipeline(req, counter, createWriteStream(`${filePath}.partial`, { flags: 'wx', mode: 0o600 }))
    if (bytes !== expectedBytes) throw campusError(400, 'IMPORT_LENGTH_MISMATCH', '文件上传没有完成。')
    await fs.rename(`${filePath}.partial`, filePath)
    await persistDraft(draft, { bytes, uploadComplete: true, status: 'received', phase: '文件已收好' })
  } catch (error) {
    await removeImportFiles(draft)
    await importQuotaBook.release(String(id))
    await CampusImportDraft.deleteOne({ _id: id, leaseToken: draft.leaseToken })
    throw error
  }
  try { await processDraft(draft) } finally { await releaseDraft(draft) }
  draft = await ownedDraft(String(id), req.user.uid)
  res.status(['ready', 'review'].includes(draft.status) ? 201 : 202).json({ success: true, data: await draftView(draft) })
}))

router.post('/imports/:id/continue', asyncHandler(async (req, res) => {
  const draft = await claimDraft(await ownedDraft(req.params.id, req.user.uid))
  try { await processDraft(draft) } finally { await releaseDraft(draft) }
  const updated = await ownedDraft(req.params.id, req.user.uid)
  res.json({ success: true, data: await draftView(updated) })
}))

router.post('/imports/:id/confirm', asyncHandler(async (req, res) => {
  const draft = await claimDraft(await ownedDraft(req.params.id, req.user.uid))
  let ledger
  try { ledger = await confirmImport(draft, req.body || {}) } finally { await releaseDraft(draft) }
  res.json({ success: true, saved: true, cachePending: ledger.cachePending, data: await draftView(await ownedDraft(req.params.id, req.user.uid), { ledger }) })
}))

router.post('/imports/:id/restore', asyncHandler(async (req, res) => {
  const draft = await claimDraft(await ownedDraft(req.params.id, req.user.uid))
  let ledger
  try { ledger = await restoreImport(draft) } finally { await releaseDraft(draft) }
  res.json({ success: true, restored: true, cachePending: ledger.cachePending, data: await draftView(await ownedDraft(req.params.id, req.user.uid), { ledger }) })
}))

router.post('/imports/:id/cache', asyncHandler(async (req, res) => {
  const draft = await ownedDraft(req.params.id, req.user.uid)
  const ledger = await retryImportCache(draft)
  res.json({ success: true, saved: ledger.status === 'saved', cachePending: ledger.cachePending, data: await draftView(draft, { ledger }) })
}))

router.delete('/imports/:id', asyncHandler(async (req, res) => {
  const draft = await claimDraft(await ownedDraft(req.params.id, req.user.uid))
  try {
    const ledger = await CampusConfirmLedger.findOne({ draftId: draft._id, userId: req.user.uid }).lean()
    if (ledger && !['saved', 'restored', 'conflicted'].includes(ledger.status)) throw campusError(409, 'IMPORT_SAVE_INCOMPLETE', '保存结果尚未确定，请先继续保存，避免丢失恢复记录。')
    await CampusImportDraft.updateOne({ _id: draft._id, leaseToken: draft.leaseToken }, { $set: { status: 'discarding' } })
    await removeImportFiles(draft)
    await CampusConfirmLedger.deleteOne({ draftId: draft._id, userId: req.user.uid })
    // Clear material before releasing its accounting; failure is retryable.
    await CampusImportDraft.updateOne({ _id: draft._id, leaseToken: draft.leaseToken }, { $set: { blocks: [], modelState: {}, result: null, issues: [], bytes: 0 } })
    await importQuotaBook.release(String(draft._id))
    await CampusImportDraft.deleteOne({ _id: draft._id, leaseToken: draft.leaseToken })
    res.json({ success: true, data: { id: String(draft._id), discarded: true } })
  } finally { await releaseDraft(draft) }
}))

export default router

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, Link, MemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ResumePage from '../../pages/ResumePage'
import UnsavedWorkProvider from '../UnsavedWorkProvider'
import { campusData, campusFetch } from '../../api'

vi.mock('../../api', () => ({
  campusData: vi.fn(),
  campusFetch: vi.fn(),
  resumeRows: (payload) => payload.data,
  logClientEvent: vi.fn(),
  downloadBlob: vi.fn(),
  downloadDiagnostics: vi.fn(),
  errorText: () => '请求未完成',
}))
vi.mock('../VoiceInput', () => ({ default: () => null }))
vi.mock('../JobSelect', () => ({ default: () => null }))

beforeEach(() => {
  campusData.mockImplementation(async (path) => {
    if (path === '/me') return { profile: { fullName: '测试同学', email: 'student@campus.edu.cn' }, student: { targetJobId: null } }
    if (path === '/me/targets') return []
    return { items: [], total: 0 }
  })
  campusFetch.mockImplementation(() => Promise.resolve({ data: [] }))
})

afterEach(() => {
  cleanup()
  document.getElementById('eb-isolated-print-frame')?.remove()
  vi.clearAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('renders the anonymized Editorial Builder showcase and applies skeleton into blank editor without implicit server save', async () => {
  render(<MemoryRouter initialEntries={['/resume']}><ResumePage /></MemoryRouter>)
  await screen.findByLabelText('真实经历与简历正文')

  fireEvent.click(screen.getByRole('button', { name: '模板与范例' }))
  expect(await screen.findByRole('heading', { name: '大一大二零实习入门简历范例（陈小芽）' })).toBeVisible()
  expect(screen.getByRole('heading', { name: '陈小芽' })).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: '切换看：进阶技术范例（林知行）' }))
  expect(await screen.findByRole('heading', { name: '高阶技术项目单页 A4 简历范例（林知行）' })).toBeVisible()
  expect(screen.getByRole('heading', { name: '林知行' })).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: '用这套结构开始写（不覆盖旧简历）' }))

  const textarea = screen.getByLabelText('真实经历与简历正文')
  expect(textarea).toBeVisible()
  expect(textarea.value).toContain('## 核心项目与系统工程')
  // Applying skeleton updates local draft only — zero POST/PUT server writes
  expect(campusFetch.mock.calls.filter(([, opts]) => opts?.method === 'POST' || opts?.method === 'PUT')).toHaveLength(0)
})

it('lets zero-internship freshmen preview and apply the beginner starter template in one click', async () => {
  render(<MemoryRouter initialEntries={['/resume']}><ResumePage /></MemoryRouter>)
  await screen.findByLabelText('真实经历与简历正文')

  fireEvent.click(screen.getByRole('button', { name: '模板与范例' }))
  expect(await screen.findByRole('heading', { name: '陈小芽' })).toBeVisible()

  fireEvent.click(screen.getByRole('button', { name: '套用入门模板（不覆盖旧简历）' }))
  const textarea = screen.getByLabelText('真实经历与简历正文')
  expect(textarea).toBeVisible()
  expect(textarea.value).toContain('课程作业与校内实践')
  expect(screen.getByLabelText('简历标题')).toHaveValue('我的第一份简历草稿')
})

it('guards non-empty dirty editor before applying skeleton and live-previews current Markdown honestly', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const media = Object.assign(new EventTarget(), { matches: true })
  vi.stubGlobal('matchMedia', (query) => query === '(max-width: 767px)' ? media : undefined)

  const router = createMemoryRouter([
    { path: '/resume', element: <UnsavedWorkProvider><ResumePage /><Link to="/away">离开</Link></UnsavedWorkProvider> },
    { path: '/away', element: <h1>已离开</h1> },
  ], { initialEntries: ['/resume'] })
  render(<RouterProvider router={router} />)

  const textarea = await screen.findByLabelText('真实经历与简历正文')
  const customDraft = '# 张三 | zhangsan | 杭州\n\n## 核心项目\n### 分布式调度器 | 高并发任务编排 | [blue:核心作者] | 2026.05\n- **锁机制：**基于 `pg_advisory_xact_lock` 实现 **99.9%** 幂等派发。'
  fireEvent.change(textarea, { target: { value: customDraft } })

  // Switch to templates tab on mobile — replaces resumeTab without prompting confirm
  fireEvent.click(screen.getByRole('button', { name: '模板与范例' }))
  await waitFor(() => expect(router.state.location.state).toMatchObject({ resumeTab: 'templates' }))
  expect(confirm).not.toHaveBeenCalled()

  // Declining skeleton apply preserves dirty draft
  fireEvent.click(screen.getByRole('button', { name: '套用入门模板（不覆盖旧简历）' }))
  expect(confirm).toHaveBeenCalledOnce()

  // Live preview of user's own current draft
  fireEvent.click(screen.getByRole('button', { name: '预览我的当前简历' }))
  expect(await screen.findByRole('heading', { name: '张三' })).toBeVisible()
  expect(screen.getByText('pg_advisory_xact_lock').tagName).toBe('CODE')
  expect(screen.getByText('核心作者')).toBeVisible()

  // Return to edit view — original draft intact, and leaving /resume is still guarded
  fireEvent.click(screen.getByRole('button', { name: '编辑简历' }))
  expect(screen.getByLabelText('真实经历与简历正文')).toHaveValue(customDraft)

  await act(async () => { fireEvent.click(screen.getByRole('link', { name: '离开' })) })
  expect(confirm).toHaveBeenCalledTimes(2)
})

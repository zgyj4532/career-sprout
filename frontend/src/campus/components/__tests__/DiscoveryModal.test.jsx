import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import HomePage from '../../pages/HomePage'
import DiscoveryPage from '../../pages/DiscoveryPage'
import { campusData, campusFetch } from '../../api'

vi.mock('../../api', () => ({
  campusData: vi.fn(),
  campusFetch: vi.fn(),
  resumeRows: (payload) => payload.data,
  errorText: () => '启动交流失败',
  downloadDiagnostics: vi.fn(),
}))
vi.mock('../Slogan', () => ({ default: () => <h1>职芽</h1> }))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it('opens Discovery as an in-place modal from HomePage and restores focus on Escape', async () => {
  campusData.mockResolvedValue({ items: [] })
  campusFetch.mockResolvedValue({ data: [] })
  const router = createMemoryRouter([
    { path: '/', element: <HomePage /> },
    { path: '/discovery', element: <DiscoveryPage /> },
  ], { initialEntries: ['/'] })

  render(<RouterProvider router={router} />)
  const trigger = await screen.findByRole('link', { name: '没简历也可以给我讲讲你感兴趣的事' })
  expect(trigger).toHaveAttribute('href', '/discovery')

  trigger.focus()
  fireEvent.click(trigger)

  expect(router.state.location.pathname).toBe('/')
  const dialog = screen.getByRole('dialog', { name: '没简历也可以给我讲讲你感兴趣的事' })
  expect(dialog).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '开始聊聊' })).toHaveFocus()

  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
})

it('starts a discovery session from the modal and navigates to the focus room', async () => {
  campusData.mockResolvedValue({ items: [] })
  campusFetch.mockImplementation(async (path) => {
    if (path === '/api/interview/discovery/start') return { data: { interviewId: 'disc-101' } }
    return { data: [] }
  })
  const router = createMemoryRouter([
    { path: '/', element: <HomePage /> },
    { path: '/interview/session/:id', element: <p>已进入交流练习间</p> },
  ], { initialEntries: ['/'] })

  render(<RouterProvider router={router} />)
  fireEvent.click(await screen.findByRole('link', { name: '没简历也可以给我讲讲你感兴趣的事' }))
  fireEvent.click(screen.getByRole('button', { name: '开始聊聊' }))

  await waitFor(() => expect(screen.getByText('已进入交流练习间')).toBeInTheDocument())
  expect(router.state.location.pathname).toBe('/interview/session/disc-101')
})

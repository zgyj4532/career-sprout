import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'
import CampusDatePicker from '../CampusDatePicker'

afterEach(() => cleanup())

function Harness({ initial = '' }) {
  const [date, setDate] = useState(initial)
  return <CampusDatePicker label="最早开始" name="availability.startDate" value={date} onChange={setDate} />
}

it('opens the custom botanical calendar, selects a date, clears it, and closes on Escape', () => {
  render(<Harness initial="2026-12-10" />)
  const input = screen.getByLabelText('最早开始')
  expect(input).toHaveValue('2026-12-10')

  fireEvent.click(screen.getByRole('button', { name: '选择最早开始' }))
  expect(screen.getByRole('dialog', { name: '最早开始日历' })).toBeInTheDocument()
  expect(screen.getByText('2026 年 12 月')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: '25' }))
  expect(input).toHaveValue('2026-12-25')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: '选择最早开始' }))
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: '选择最早开始' }))
  fireEvent.click(screen.getByRole('button', { name: '清除' }))
  expect(input).toHaveValue('')
})

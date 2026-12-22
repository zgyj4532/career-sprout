import { useEffect, useId, useRef, useState } from 'react'
import { CalendarArt } from '../art/Decor'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

function pad2(num) {
  return String(num).padStart(2, '0')
}

function formatIso(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

function todayIsoString() {
  const now = new Date()
  return formatIso(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function parseIsoDate(value) {
  if (typeof value !== 'string') return null
  const match = value.trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const check = new Date(year, month - 1, day)
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null
  return { year, month, day, iso: formatIso(year, month, day) }
}

function buildCalendarCells(year, month) {
  const firstDow = new Date(year, month - 1, 1).getDay()
  const leading = (firstDow + 6) % 7
  const daysInMonth = new Date(year, month, 0).getDate()
  const prevMonthDays = new Date(year, month - 1, 0).getDate()
  const cells = []

  const prevYear = month === 1 ? year - 1 : year
  const prevMonth = month === 1 ? 12 : month - 1
  for (let i = leading - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i
    cells.push({ iso: formatIso(prevYear, prevMonth, day), day, inMonth: false })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ iso: formatIso(year, month, day), day, inMonth: true })
  }

  const nextYear = month === 12 ? year + 1 : year
  const nextMonth = month === 12 ? 1 : month + 1
  let trailingDay = 1
  while (cells.length < 42) {
    cells.push({ iso: formatIso(nextYear, nextMonth, trailingDay), day: trailingDay, inMonth: false })
    trailingDay += 1
  }
  return cells
}

export default function CampusDatePicker({
  label,
  name,
  value = '',
  onChange,
  disabled = false,
  placeholder = '选择日期（如 2026-07-01）',
}) {
  const inputId = useId()
  const rootRef = useRef(null)
  const controlRef = useRef(null)
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState('below')

  const parsed = parseIsoDate(value)
  const initialDate = parsed || parseIsoDate(todayIsoString())
  const [viewYear, setViewYear] = useState(initialDate.year)
  const [viewMonth, setViewMonth] = useState(initialDate.month)

  useEffect(() => {
    const next = parseIsoDate(value)
    if (next) {
      setViewYear(next.year)
      setViewMonth(next.month)
    }
  }, [value])

  function openCalendar() {
    if (disabled) return
    const rect = controlRef.current?.getBoundingClientRect()
    if (rect && typeof window !== 'undefined') {
      const spaceBelow = window.innerHeight - rect.bottom
      setPlacement(spaceBelow < 340 && rect.top > 340 ? 'above' : 'below')
    }
    const target = parseIsoDate(value) || parseIsoDate(todayIsoString())
    setViewYear(target.year)
    setViewMonth(target.month)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        inputRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function shiftMonth(delta) {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth() + 1)
  }

  function chooseIso(iso) {
    onChange?.(iso)
    setOpen(false)
    inputRef.current?.focus()
  }

  const todayIso = todayIsoString()
  const selectedIso = parsed?.iso || ''
  const cells = open ? buildCalendarCells(viewYear, viewMonth) : []

  return (
    <div className="campus-date-picker" ref={rootRef}>
      <label className="campus-date-label" htmlFor={inputId}>{label}</label>
      <div className="campus-date-control" ref={controlRef}>
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className="campus-date-input"
          name={name}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onClick={() => { if (!open) openCalendar() }}
          onChange={(event) => onChange?.(event.target.value)}
          onBlur={(event) => {
            const normalized = parseIsoDate(event.target.value)
            if (normalized && normalized.iso !== event.target.value) {
              onChange?.(normalized.iso)
            }
          }}
        />
        <button
          type="button"
          className="campus-date-trigger"
          aria-label={`选择${label}`}
          aria-expanded={open}
          disabled={disabled}
          onClick={() => { if (open) setOpen(false); else openCalendar() }}
        >
          <CalendarArt />
        </button>
      </div>
      {open && !disabled && (
        <div
          className={`campus-calendar-popover${placement === 'above' ? ' is-above' : ''}`}
          role="dialog"
          aria-label={`${label}日历`}
        >
          <div className="campus-cal-header">
            <div className="campus-cal-nav-group">
              <button type="button" className="campus-cal-nav" aria-label="上一年" onClick={() => shiftMonth(-12)}>«</button>
              <button type="button" className="campus-cal-nav" aria-label="上一月" onClick={() => shiftMonth(-1)}>‹</button>
            </div>
            <strong className="campus-cal-title">{viewYear} 年 {viewMonth} 月</strong>
            <div className="campus-cal-nav-group">
              <button type="button" className="campus-cal-nav" aria-label="下一月" onClick={() => shiftMonth(1)}>›</button>
              <button type="button" className="campus-cal-nav" aria-label="下一年" onClick={() => shiftMonth(12)}>»</button>
            </div>
          </div>
          <div className="campus-cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="campus-cal-grid">
            {cells.map((cell) => (
              <button
                key={cell.iso}
                type="button"
                aria-pressed={cell.iso === selectedIso}
                className={`campus-cal-day${cell.inMonth ? '' : ' is-outside'}${cell.iso === todayIso ? ' is-today' : ''}${cell.iso === selectedIso ? ' is-selected' : ''}`}
                onClick={() => chooseIso(cell.iso)}
              >
                {cell.day}
              </button>
            ))}
          </div>
          <div className="campus-cal-footer">
            <button type="button" className="campus-cal-action" onClick={() => chooseIso('')}>清除</button>
            <button type="button" className="campus-cal-action is-today-btn" onClick={() => chooseIso(todayIso)}>今天</button>
          </div>
        </div>
      )}
    </div>
  )
}

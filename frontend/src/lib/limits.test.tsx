import type { ReactElement } from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { TEXT_MAX_LENGTH } from './limits'
import { AddTaskForm } from '@/features/tasks/AddTaskForm'
import { TaskItem } from '@/features/tasks/TaskItem'
import { AddRoutineForm } from '@/features/routines/AddRoutineForm'
import { AddEventForm } from '@/features/events/AddEventForm'
import { EventItem } from '@/features/events/EventItem'
import { AddChecklistForm } from '@/features/checklists/AddChecklistForm'
import { AddChecklistItemForm } from '@/features/checklists/AddChecklistItemForm'
import type { Task } from '@/features/tasks/types'
import type { Event } from '@/features/events/types'

afterEach(cleanup)

const max = String(TEXT_MAX_LENGTH)

const task: Task = {
  id: 1,
  title: '할 일',
  memo: null,
  date: '2026-12-03',
  done: false,
  category: null,
  priority: null,
  startTime: null,
} as Task

const event: Event = {
  id: 7,
  title: '회의',
  memo: null,
  date: '2026-03-02',
  recurrence: 'WEEKLY',
  occurrenceDate: '2026-03-09',
  createdAt: '2026-03-01T00:00:00Z',
  category: null,
  overridden: false,
  seriesTitle: '회의',
  seriesMemo: null,
}

describe('텍스트 입력 길이 제한', () => {
  it('추가 폼의 제목·내용 입력에 maxLength가 걸려 있다', () => {
    const onAdd = vi.fn()
    const cases: [() => ReactElement, string][] = [
      [() => <AddTaskForm onAdd={onAdd} categories={[]} />, '할 일을 입력하세요'],
      [() => <AddRoutineForm onAdd={onAdd} />, '루틴 이름 (요일을 골라 추가)'],
      [() => <AddEventForm onAdd={onAdd} defaultDate="2026-12-03" categories={[]} />, '이벤트를 입력하세요'],
      [() => <AddChecklistForm onAdd={onAdd} categories={[]} />, '체크리스트 이름을 입력하세요'],
      [() => <AddChecklistItemForm onAdd={onAdd} />, '항목을 입력하세요'],
    ]
    for (const [element, placeholder] of cases) {
      render(element())
      expect(screen.getByPlaceholderText(placeholder).getAttribute('maxlength')).toBe(max)
      cleanup()
    }
  })

  it('할 일 수정 폼의 제목·메모에 maxLength가 걸려 있다', () => {
    render(<TaskItem task={task} onToggle={vi.fn()} onDelete={vi.fn()} onMoveToTomorrow={vi.fn()} onUpdate={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /수정/ }))

    expect(screen.getByLabelText('할일 제목').getAttribute('maxlength')).toBe(max)
    expect(screen.getByLabelText('할일 메모').getAttribute('maxlength')).toBe(max)
  })

  it('이벤트 회차·시리즈 수정 폼의 제목·메모에 maxLength가 걸려 있다', () => {
    render(
      <EventItem
        event={event}
        onDelete={vi.fn()}
        onUpdateOccurrence={vi.fn()}
        onUpdateSeries={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '이 일정만 수정' }))
    expect(screen.getByLabelText('이 일정 제목').getAttribute('maxlength')).toBe(max)
    expect(screen.getByLabelText('이 일정 메모').getAttribute('maxlength')).toBe(max)
    fireEvent.click(screen.getByRole('button', { name: '취소' }))

    fireEvent.click(screen.getByRole('button', { name: '시리즈 수정' }))
    expect(screen.getByLabelText('시리즈 제목').getAttribute('maxlength')).toBe(max)
    expect(screen.getByLabelText('시리즈 메모').getAttribute('maxlength')).toBe(max)
  })
})

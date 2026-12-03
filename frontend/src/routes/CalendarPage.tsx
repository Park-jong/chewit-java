import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, StatusNote } from '@/components/page'
import { useCalendarQuery } from '@/features/calendar/hooks'
import type { CalendarDay } from '@/features/calendar/types'
import { MonthGrid, type MonthGridItem } from '@/features/calendar/MonthGrid'
import { addMonthsISO, formatDisplayMonth, todayYearMonth } from '@/lib/date'

function toCalendarItems(day: CalendarDay | undefined): MonthGridItem[] {
  if (!day) {
    return []
  }
  return [
    ...day.tasks.map((task) => ({
      key: `task-${task.id}`,
      label: task.title,
      muted: task.done,
      category: task.category,
    })),
    ...day.routines.map((routine) => ({
      key: `routine-${routine.id}`,
      label: routine.title,
      muted: routine.done,
      category: null,
    })),
    ...day.events.map((event) => ({
      key: `event-${event.id}`,
      label: event.title,
      muted: false,
      category: event.category,
    })),
  ]
}

export function CalendarPage() {
  const [month, setMonth] = useState(todayYearMonth())

  const calendarQuery = useCalendarQuery(month)
  const daysByDate = new Map((calendarQuery.data?.days ?? []).map((day) => [day.date, day]))

  return (
    <AppShell wide>
      <PeriodHeader
        title={formatDisplayMonth(month)}
        isCurrent={month === todayYearMonth()}
        currentLabel="이번 달"
        previousLabel="이전 달"
        nextLabel="다음 달"
        onPrevious={() => setMonth((m) => addMonthsISO(m, -1))}
        onNext={() => setMonth((m) => addMonthsISO(m, 1))}
        onCurrent={() => setMonth(todayYearMonth())}
      />

      {calendarQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
      {calendarQuery.isError && <StatusNote tone="error">달력을 불러오지 못했습니다.</StatusNote>}

      {calendarQuery.data && (
        <MonthGrid month={month} itemsFor={(date) => toCalendarItems(daysByDate.get(date))} />
      )}
    </AppShell>
  )
}

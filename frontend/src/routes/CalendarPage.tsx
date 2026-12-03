import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, StatusNote } from '@/components/page'
import { weekdayTextClass } from '@/lib/weekday'
import { useCalendarQuery } from '@/features/calendar/hooks'
import type { CalendarDay } from '@/features/calendar/types'
import { CategoryDot } from '@/features/categories/CategoryDot'
import type { CategorySummary } from '@/features/categories/types'
import { addMonthsISO, formatDisplayMonth, todayISO, todayYearMonth } from '@/lib/date'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

const MAX_VISIBLE_ITEMS = 3

interface CalendarItem {
  key: string
  label: string
  muted: boolean
  category: CategorySummary | null
}

function toCalendarItems(day: CalendarDay | undefined): CalendarItem[] {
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

function buildMonthGrid(month: string): (string | null)[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const firstDayOfWeek = new Date(year, monthNumber - 1, 1).getDay()
  const daysInMonth = new Date(year, monthNumber, 0).getDate()

  const cells: (string | null)[] = Array.from({ length: firstDayOfWeek }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${month}-${String(day).padStart(2, '0')}`)
  }
  while (cells.length % 7 !== 0) {
    cells.push(null)
  }
  return cells
}

export function CalendarPage() {
  const [month, setMonth] = useState(todayYearMonth())

  const calendarQuery = useCalendarQuery(month)
  const daysByDate = new Map((calendarQuery.data?.days ?? []).map((day) => [day.date, day]))
  const cells = buildMonthGrid(month)
  const today = todayISO()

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
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="grid min-w-[36rem] grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border text-sm">
            {WEEKDAY_LABELS.map((label, index) => (
              <div
                key={label}
                className={cn('bg-card px-2 py-1.5 text-xs font-medium text-muted-foreground', weekdayTextClass(index))}
              >
                {label}
              </div>
            ))}
            {cells.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} className="min-h-24 bg-background" />
              }
              const items = toCalendarItems(daysByDate.get(date))
              const visibleItems = items.slice(0, MAX_VISIBLE_ITEMS)
              const remaining = items.length - visibleItems.length
              const dayNumber = Number(date.slice(-2))

              return (
                <div key={date} className="flex min-h-24 flex-col gap-1 bg-card p-1.5">
                  <span
                    className={cn(
                      'w-fit rounded-sm px-1 text-xs font-medium tabular-nums',
                      weekdayTextClass(index % 7),
                      date === today && 'bg-highlight font-bold text-highlight-foreground',
                    )}
                  >
                    {dayNumber}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {visibleItems.map((item) => (
                      <span key={item.key} className="flex items-center gap-1">
                        <CategoryDot category={item.category} reserveSpace />
                        <span
                          className={cn(
                            'truncate text-xs',
                            item.muted && 'text-muted-foreground line-through',
                          )}
                        >
                          {item.label}
                        </span>
                      </span>
                    ))}
                    {remaining > 0 && (
                      <Badge variant="secondary" className="w-fit text-[10px] font-normal">
                        +{remaining}개 더
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </AppShell>
  )
}

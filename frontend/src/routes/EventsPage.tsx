import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, Section, StatusNote } from '@/components/page'
import { weekdayTextClass } from '@/lib/weekday'
import {
  useCreateEventMutation,
  useDeleteEventMutation,
  useDeleteEventOccurrenceMutation,
  useUpdateEventMutation,
  useUpdateEventOccurrenceMutation,
  useEventsQuery,
} from '@/features/events/hooks'
import { EventItem } from '@/features/events/EventItem'
import { AddEventForm } from '@/features/events/AddEventForm'
import { CategoryDot } from '@/features/categories/CategoryDot'
import { useCategoriesQuery } from '@/features/categories/hooks'
import type { Event, RecurrenceType, UpdateEventRequest } from '@/features/events/types'
import {
  addMonthsISO,
  formatDisplayDate,
  formatDisplayMonth,
  parseMonthParam,
  todayISO,
  todayYearMonth,
} from '@/lib/date'
import { getErrorMessage } from '@/lib/error'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

const MAX_VISIBLE_EVENTS = 3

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

function groupEventsByDate(events: Event[] | undefined): Map<string, Event[]> {
  const map = new Map<string, Event[]>()
  for (const event of events ?? []) {
    const list = map.get(event.occurrenceDate) ?? []
    list.push(event)
    map.set(event.occurrenceDate, list)
  }
  return map
}

export function EventsPage() {
  // 검색 결과 등에서 ?month=YYYY-MM으로 진입하면 그 달로 시작하고, 잘못된 값이면 이번 달로 폴백한다.
  const [searchParams] = useSearchParams()
  const [month, setMonth] = useState(() => parseMonthParam(searchParams.get('month')) ?? todayYearMonth())
  const [selectedDate, setSelectedDate] = useState(() =>
    month === todayYearMonth() ? todayISO() : `${month}-01`,
  )

  const eventsQuery = useEventsQuery(month)
  const categoriesQuery = useCategoriesQuery()
  const createEvent = useCreateEventMutation()
  const deleteEvent = useDeleteEventMutation()
  const deleteOccurrence = useDeleteEventOccurrenceMutation()
  const updateOccurrence = useUpdateEventOccurrenceMutation()
  const updateEvent = useUpdateEventMutation()

  const isMutating =
    createEvent.isPending ||
    deleteEvent.isPending ||
    deleteOccurrence.isPending ||
    updateOccurrence.isPending ||
    updateEvent.isPending
  const eventsByDate = groupEventsByDate(eventsQuery.data)
  const cells = buildMonthGrid(month)
  const today = todayISO()
  const selectedEvents = eventsByDate.get(selectedDate) ?? []

  function handleSelectMonth(nextMonth: string) {
    setMonth(nextMonth)
    if (!selectedDate.startsWith(nextMonth)) {
      setSelectedDate(`${nextMonth}-01`)
    }
  }

  function handleAdd(
    title: string,
    date: string,
    recurrence: RecurrenceType,
    categoryId: number | null,
  ) {
    createEvent.mutate(
      { title, date, recurrence, categoryId },
      {
        onSuccess: () => setSelectedDate(date),
        onError: (error) => toast.error(getErrorMessage(error, '이벤트 추가에 실패했습니다.')),
      },
    )
  }

  function handleDelete(id: number) {
    deleteEvent.mutate(id, {
      onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')),
    })
  }

  function handleDeleteOccurrence(id: number, occurrenceDate: string) {
    deleteOccurrence.mutate(
      { id, occurrenceDate },
      { onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')) },
    )
  }

  function handleUpdateOccurrence(
    id: number,
    occurrenceDate: string,
    request: { title: string; memo?: string },
  ) {
    updateOccurrence.mutate(
      { id, occurrenceDate, request },
      { onError: (error) => toast.error(getErrorMessage(error, '수정에 실패했습니다.')) },
    )
  }

  function handleUpdateSeries(id: number, request: UpdateEventRequest) {
    updateEvent.mutate(
      { id, request },
      { onError: (error) => toast.error(getErrorMessage(error, '수정에 실패했습니다.')) },
    )
  }

  return (
    <AppShell wide>
      <PeriodHeader
        title={formatDisplayMonth(month)}
        isCurrent={month === todayYearMonth()}
        currentLabel="이번 달"
        previousLabel="이전 달"
        nextLabel="다음 달"
        onPrevious={() => handleSelectMonth(addMonthsISO(month, -1))}
        onNext={() => handleSelectMonth(addMonthsISO(month, 1))}
        onCurrent={() => handleSelectMonth(todayYearMonth())}
      />

      {eventsQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
      {eventsQuery.isError && <StatusNote tone="error">이벤트를 불러오지 못했습니다.</StatusNote>}

      {eventsQuery.data && (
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
              const dayEvents = eventsByDate.get(date) ?? []
              const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS)
              const remaining = dayEvents.length - visibleEvents.length
              const dayNumber = Number(date.slice(-2))
              const isSelected = date === selectedDate

              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  aria-current={isSelected ? 'date' : undefined}
                  className={cn(
                    'flex min-h-24 flex-col gap-1 bg-card p-1.5 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
                    isSelected && 'bg-accent shadow-[inset_0_0_0_2px_var(--color-primary)]',
                  )}
                >
                  <span
                    className={cn(
                      'w-fit rounded-sm px-1 text-xs font-medium tabular-nums',
                      weekdayTextClass(index % 7),
                      date === today && 'bg-highlight font-bold text-highlight-foreground',
                    )}
                  >
                    {dayNumber}
                  </span>
                  <div className="flex w-full min-w-0 flex-col gap-0.5">
                    {visibleEvents.map((event) => (
                      <span key={event.id} className="flex items-center gap-1">
                        <CategoryDot category={event.category} reserveSpace />
                        <span className="truncate text-xs">{event.title}</span>
                      </span>
                    ))}
                    {remaining > 0 && (
                      <Badge variant="secondary" className="w-fit text-[10px] font-normal">
                        +{remaining}개 더
                      </Badge>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <Section title={formatDisplayDate(selectedDate)} meta={selectedEvents.length > 0 ? `${selectedEvents.length}건` : undefined}>
        <AddEventForm
          key={selectedDate}
          onAdd={handleAdd}
          defaultDate={selectedDate}
          categories={categoriesQuery.data ?? []}
          disabled={createEvent.isPending}
        />

        {selectedEvents.length === 0 ? (
          <StatusNote>이 날은 이벤트가 없습니다.</StatusNote>
        ) : (
          <div className="list-group">
            {selectedEvents.map((event) => (
              <EventItem
                key={`${event.id}-${event.occurrenceDate}`}
                event={event}
                onDelete={handleDelete}
                onDeleteOccurrence={handleDeleteOccurrence}
                onUpdateOccurrence={handleUpdateOccurrence}
                onUpdateSeries={handleUpdateSeries}
                categories={categoriesQuery.data ?? []}
                disabled={isMutating}
              />
            ))}
          </div>
        )}
      </Section>
    </AppShell>
  )
}

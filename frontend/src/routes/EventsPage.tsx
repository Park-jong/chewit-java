import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, Section, StatusNote } from '@/components/page'
import { MonthGrid } from '@/features/calendar/MonthGrid'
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
        <MonthGrid
          month={month}
          itemsFor={(date) =>
            (eventsByDate.get(date) ?? []).map((event) => ({
              key: String(event.id),
              label: event.title,
              category: event.category,
            }))
          }
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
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

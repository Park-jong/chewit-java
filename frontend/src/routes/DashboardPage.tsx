import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, Section, StatusNote } from '@/components/page'
import {
  useCarryOverTasksMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useTasksQuery,
  useToggleTaskMutation,
  useUpdateTaskMutation,
} from '@/features/tasks/hooks'
import type { Task, UpdateTaskRequest } from '@/features/tasks/types'
import { TaskItem } from '@/features/tasks/TaskItem'
import { AddTaskForm, type NewTaskInput } from '@/features/tasks/AddTaskForm'
import {
  useCreateRoutineMutation,
  useDeleteRoutineMutation,
  useRoutinesQuery,
  useToggleRoutineMutation,
} from '@/features/routines/hooks'
import { RoutineItem } from '@/features/routines/RoutineItem'
import { AddRoutineForm } from '@/features/routines/AddRoutineForm'
import type { DayOfWeek } from '@/features/routines/types'
import { useEventsQuery } from '@/features/events/hooks'
import { useCategoriesQuery } from '@/features/categories/hooks'
import { CategoryBadge } from '@/features/categories/CategoryBadge'
import { CategoryDot } from '@/features/categories/CategoryDot'
import { RECURRENCE_LABELS } from '@/features/events/types'
import { addDaysISO, formatTitleDate, formatYear, normalizeTime, parseDateParam, todayISO } from '@/lib/date'
import { getErrorMessage } from '@/lib/error'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// 시간이 있는 항목을 시간 오름차순으로 앞에, 없는 항목은 뒤에 둔다. 같은 시간이면 서버 순서를 유지한다(안정 정렬).
function sortByStartTime(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const timeA = normalizeTime(a.startTime)
    const timeB = normalizeTime(b.startTime)
    if (timeA === timeB) return 0
    if (timeA === null) return 1
    if (timeB === null) return -1
    return timeA < timeB ? -1 : 1
  })
}

export function DashboardPage() {
  // 검색 결과 등에서 ?date=YYYY-MM-DD로 진입하면 그 날짜로 시작하고, 잘못된 값이면 오늘로 폴백한다.
  const [searchParams] = useSearchParams()
  const [date, setDate] = useState(() => parseDateParam(searchParams.get('date')) ?? todayISO())
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null)

  const tasksQuery = useTasksQuery(date)
  const createTask = useCreateTaskMutation()
  const toggleTask = useToggleTaskMutation()
  const deleteTask = useDeleteTaskMutation()
  const updateTask = useUpdateTaskMutation()
  const carryOverTasks = useCarryOverTasksMutation()

  const categoriesQuery = useCategoriesQuery()
  const categories = categoriesQuery.data ?? []

  const routinesQuery = useRoutinesQuery(date)
  const createRoutine = useCreateRoutineMutation()
  const toggleRoutine = useToggleRoutineMutation()
  const deleteRoutine = useDeleteRoutineMutation()

  const eventsQuery = useEventsQuery(date.slice(0, 7))
  const todaysEvents = eventsQuery.data?.filter((event) => event.occurrenceDate === date)

  const incompleteCount = tasksQuery.data?.filter((task) => !task.done).length ?? 0
  const taskTotal = tasksQuery.data?.length ?? 0
  const routineDoneCount = routinesQuery.data?.filter((routine) => routine.done).length ?? 0

  // 삭제된 카테고리가 필터로 남아 있으면 전체로 취급한다.
  const activeFilter = categories.some((category) => category.id === categoryFilter) ? categoryFilter : null
  const filteredTasks =
    activeFilter === null
      ? tasksQuery.data
      : tasksQuery.data?.filter((task) => task.category?.id === activeFilter)
  const visibleTasks = filteredTasks && sortByStartTime(filteredTasks)

  const isMutating =
    createTask.isPending ||
    toggleTask.isPending ||
    deleteTask.isPending ||
    updateTask.isPending ||
    carryOverTasks.isPending
  const isRoutineMutating =
    createRoutine.isPending || toggleRoutine.isPending || deleteRoutine.isPending

  function handleAdd({ title, categoryId, priority, startTime }: NewTaskInput) {
    createTask.mutate(
      { title, date, categoryId, priority, startTime },
      { onError: (error) => toast.error(getErrorMessage(error, '할일 추가에 실패했습니다.')) },
    )
  }

  function handleToggle(id: number) {
    toggleTask.mutate(id, {
      onError: (error) => toast.error(getErrorMessage(error, '상태 변경에 실패했습니다.')),
    })
  }

  function handleDelete(id: number) {
    deleteTask.mutate(id, {
      onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')),
    })
  }

  function handleMoveToTomorrow(task: Task) {
    updateTask.mutate(
      {
        id: task.id,
        request: {
          title: task.title,
          memo: task.memo ?? undefined,
          date: addDaysISO(task.date, 1),
          categoryId: task.category?.id ?? null,
          priority: task.priority,
          startTime: task.startTime,
        },
      },
      { onError: (error) => toast.error(getErrorMessage(error, '이월에 실패했습니다.')) },
    )
  }

  function handleUpdate(id: number, request: UpdateTaskRequest) {
    updateTask.mutate(
      { id, request },
      { onError: (error) => toast.error(getErrorMessage(error, '수정에 실패했습니다.')) },
    )
  }

  function handleCarryOver() {
    carryOverTasks.mutate(
      { fromDate: date, toDate: addDaysISO(date, 1) },
      {
        onSuccess: (result) => toast.success(`${result.movedCount}개를 이월했어요`),
        onError: (error) => toast.error(getErrorMessage(error, '이월에 실패했습니다.')),
      },
    )
  }

  function handleAddRoutine(title: string, daysOfWeek: DayOfWeek[]) {
    createRoutine.mutate(
      { title, daysOfWeek },
      { onError: (error) => toast.error(getErrorMessage(error, '루틴 추가에 실패했습니다.')) },
    )
  }

  function handleToggleRoutine(id: number) {
    toggleRoutine.mutate(
      { id, date },
      { onError: (error) => toast.error(getErrorMessage(error, '상태 변경에 실패했습니다.')) },
    )
  }

  function handleDeleteRoutine(id: number) {
    deleteRoutine.mutate(id, {
      onError: (error) => toast.error(getErrorMessage(error, '삭제에 실패했습니다.')),
    })
  }

  const chipClass = (active: boolean) =>
    cn(
      'inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      active
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-border bg-card text-muted-foreground hover:text-foreground',
    )

  return (
    <AppShell>
      <PeriodHeader
        context={formatYear(date)}
        title={formatTitleDate(date)}
        isCurrent={date === todayISO()}
        currentLabel="오늘"
        previousLabel="이전 날"
        nextLabel="다음 날"
        onPrevious={() => setDate((d) => addDaysISO(d, -1))}
        onNext={() => setDate((d) => addDaysISO(d, 1))}
        onCurrent={() => setDate(todayISO())}
      />

      <Section
        title="할 일"
        meta={taskTotal > 0 ? `${taskTotal - incompleteCount} / ${taskTotal} 완료` : undefined}
      >
        <AddTaskForm onAdd={handleAdd} categories={categories} disabled={createTask.isPending} />

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="카테고리 필터">
            <button
              type="button"
              aria-pressed={activeFilter === null}
              onClick={() => setCategoryFilter(null)}
              className={chipClass(activeFilter === null)}
            >
              전체
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={activeFilter === category.id}
                onClick={() => setCategoryFilter(category.id)}
                className={chipClass(activeFilter === category.id)}
              >
                <CategoryDot
                  category={category}
                  decorative
                  against={activeFilter === category.id ? 'primary' : 'page'}
                />
                {category.name}
              </button>
            ))}
          </div>
        )}

        {tasksQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
        {tasksQuery.isError && <StatusNote tone="error">할일을 불러오지 못했습니다.</StatusNote>}
        {tasksQuery.data?.length === 0 && (
          <StatusNote>이 날은 할일이 없습니다. 위 입력창에서 추가해 보세요.</StatusNote>
        )}
        {tasksQuery.data?.length !== 0 && visibleTasks?.length === 0 && (
          <StatusNote>이 카테고리의 할일이 없습니다.</StatusNote>
        )}
        {visibleTasks && visibleTasks.length > 0 && (
          <div className="list-group">
            {visibleTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onMoveToTomorrow={handleMoveToTomorrow}
                onUpdate={handleUpdate}
                categories={categories}
                disabled={isMutating}
              />
            ))}
          </div>
        )}
        {incompleteCount > 0 && (
          <Button variant="outline" size="sm" className="self-start" disabled={isMutating} onClick={handleCarryOver}>
            {activeFilter === null ? '' : '전체 '}미완료 {incompleteCount}개 다음 날로 이월
          </Button>
        )}
      </Section>

      <Section
        title="루틴"
        meta={routinesQuery.data?.length ? `${routineDoneCount} / ${routinesQuery.data.length} 완료` : undefined}
      >
        <AddRoutineForm onAdd={handleAddRoutine} disabled={createRoutine.isPending} />

        {routinesQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
        {routinesQuery.isError && <StatusNote tone="error">루틴을 불러오지 못했습니다.</StatusNote>}
        {routinesQuery.data?.length === 0 && <StatusNote>이 날은 루틴이 없습니다.</StatusNote>}
        {routinesQuery.data && routinesQuery.data.length > 0 && (
          <div className="list-group">
            {routinesQuery.data.map((routine) => (
              <RoutineItem
                key={routine.id}
                routine={routine}
                onToggle={handleToggleRoutine}
                onDelete={handleDeleteRoutine}
                disabled={isRoutineMutating}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="이벤트">
        {eventsQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
        {eventsQuery.isError && <StatusNote tone="error">이벤트를 불러오지 못했습니다.</StatusNote>}
        {todaysEvents?.length === 0 && <StatusNote>이 날은 이벤트가 없습니다.</StatusNote>}
        {todaysEvents && todaysEvents.length > 0 && (
          <div className="list-group">
            {todaysEvents.map((event) => (
              <div key={`${event.id}-${event.occurrenceDate}`} className="flex flex-col gap-0.5 px-4 py-3">
                <p className="truncate">{event.title}</p>
                {(event.recurrence !== 'NONE' || event.memo || event.category) && (
                  <div className="flex min-w-0 items-center gap-3">
                    {event.category && (
                      <span className="shrink-0">
                        <CategoryBadge category={event.category} />
                      </span>
                    )}
                    {(event.recurrence !== 'NONE' || event.memo) && (
                      <p className="min-w-0 truncate text-sm text-muted-foreground">
                        {event.recurrence !== 'NONE' && RECURRENCE_LABELS[event.recurrence]}
                        {event.recurrence !== 'NONE' && event.memo && ' · '}
                        {event.memo}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>
    </AppShell>
  )
}

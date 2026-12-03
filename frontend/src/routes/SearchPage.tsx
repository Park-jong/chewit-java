import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { AppShell } from '@/components/AppShell'
import { PageTitle, StatusNote } from '@/components/page'
import { useCategoriesQuery } from '@/features/categories/hooks'
import { CategoryBadge } from '@/features/categories/CategoryBadge'
import { CategorySelect } from '@/features/categories/CategorySelect'
import { RECURRENCE_LABELS } from '@/features/events/types'
import { Highlight } from '@/features/search/Highlight'
import { useDebouncedValue, useSearchQuery } from '@/features/search/hooks'
import { SEARCH_QUERY_MAX_LENGTH } from '@/features/search/types'
import { formatDisplayDate } from '@/lib/date'
import { cn } from '@/lib/utils'

const SEARCH_DEBOUNCE_MS = 300

const ITEM_LINK_CLASS =
  'flex flex-col gap-1 px-4 py-3 transition-colors outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset'
const GROUP_TITLE_CLASS = 'flex items-baseline gap-2 text-base font-semibold'

export function SearchPage() {
  const [input, setInput] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null)

  const categoriesQuery = useCategoriesQuery()
  const categories = categoriesQuery.data ?? []

  const q = useDebouncedValue(input.trim(), SEARCH_DEBOUNCE_MS)
  // 삭제된 카테고리가 필터로 남아 있으면 전체로 취급한다.
  const activeFilter = categories.some((category) => category.id === categoryFilter) ? categoryFilter : null
  const searchQuery = useSearchQuery(q, activeFilter)
  const result = searchQuery.data

  const isEmpty =
    result !== undefined &&
    result.tasks.length === 0 &&
    result.events.length === 0 &&
    result.checklists.length === 0

  return (
    <AppShell>
      <PageTitle>검색</PageTitle>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
          type="search"
          aria-label="검색어"
          placeholder="할일, 이벤트, 체크리스트 검색"
          value={input}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          onChange={(event) => setInput(event.target.value)}
          className="h-10 w-full rounded-md border border-input bg-card pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>
        <CategorySelect
          categories={categories}
          value={activeFilter}
          onChange={setCategoryFilter}
          emptyLabel="전체 카테고리"
          className="h-10"
        />
      </div>

      {q.length === 0 && <StatusNote>검색어를 입력해 주세요.</StatusNote>}
      {q.length > 0 && searchQuery.isPending && <StatusNote>검색 중...</StatusNote>}
      {searchQuery.isError && <StatusNote tone="error">검색에 실패했습니다.</StatusNote>}
      {isEmpty && <StatusNote>검색 결과가 없습니다.</StatusNote>}

      {result && result.tasks.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="할일 결과">
          <h2 className={GROUP_TITLE_CLASS}>
            할일 <span className="text-sm font-normal text-muted-foreground tabular-nums">{result.tasks.length}</span>
          </h2>
          <div className="list-group">
          {result.tasks.map((task) => (
            <Link key={task.id} to={`/?date=${task.date}`} className={ITEM_LINK_CLASS}>
              <span className={cn(task.done && 'text-muted-foreground line-through')}>
                <Highlight text={task.title} query={q} />
              </span>
              {task.memo && (
                <span className="truncate text-xs text-muted-foreground">
                  <Highlight text={task.memo} query={q} />
                </span>
              )}
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {formatDisplayDate(task.date)}
                <CategoryBadge category={task.category} />
              </span>
            </Link>
          ))}
          </div>
        </section>
      )}

      {result && result.events.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="이벤트 결과">
          <h2 className={GROUP_TITLE_CLASS}>
            이벤트 <span className="text-sm font-normal text-muted-foreground tabular-nums">{result.events.length}</span>
          </h2>
          <div className="list-group">
          {result.events.map((event) => (
            <Link key={event.id} to={`/events?month=${event.date.slice(0, 7)}`} className={ITEM_LINK_CLASS}>
              <span>
                <Highlight text={event.title} query={q} />
              </span>
              {event.memo && (
                <span className="truncate text-xs text-muted-foreground">
                  <Highlight text={event.memo} query={q} />
                </span>
              )}
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {formatDisplayDate(event.date)} · {RECURRENCE_LABELS[event.recurrence]}
                <CategoryBadge category={event.category} />
              </span>
            </Link>
          ))}
          </div>
        </section>
      )}

      {result && result.checklists.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="체크리스트 결과">
          <h2 className={GROUP_TITLE_CLASS}>
            체크리스트{' '}
            <span className="text-sm font-normal text-muted-foreground tabular-nums">{result.checklists.length}</span>
          </h2>
          <div className="list-group">
          {result.checklists.map((checklist) => (
            <Link key={checklist.id} to={`/checklists?open=${checklist.id}`} className={ITEM_LINK_CLASS}>
              <span>
                <Highlight text={checklist.title} query={q} />
              </span>
              {checklist.matchedItems.map((content, index) => (
                <span key={index} className="truncate text-xs text-muted-foreground">
                  · <Highlight text={content} query={q} />
                </span>
              ))}
              <CategoryBadge category={checklist.category} />
            </Link>
          ))}
          </div>
        </section>
      )}
    </AppShell>
  )
}

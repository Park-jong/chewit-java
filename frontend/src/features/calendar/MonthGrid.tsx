import { CategoryDot } from '@/features/categories/CategoryDot'
import type { CategorySummary } from '@/features/categories/types'
import { Badge } from '@/components/ui/badge'
import { weekdayTextClass } from '@/lib/weekday'
import { todayISO } from '@/lib/date'
import { cn } from '@/lib/utils'

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']
const MAX_VISIBLE_ITEMS = 3

export interface MonthGridItem {
  key: string
  label: string
  muted?: boolean
  category: CategorySummary | null
}

// 일요일 시작 7열 격자. 앞뒤 빈칸은 null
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

interface MonthGridProps {
  month: string
  itemsFor: (date: string) => MonthGridItem[]
  // 있으면 날짜 칸이 선택 가능한 버튼이 된다.
  selectedDate?: string
  onSelectDate?: (date: string) => void
}

export function MonthGrid({ month, itemsFor, selectedDate, onSelectDate }: MonthGridProps) {
  const today = todayISO()

  return (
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
        {buildMonthGrid(month).map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="min-h-24 bg-background" />
          }
          const items = itemsFor(date)
          const visibleItems = items.slice(0, MAX_VISIBLE_ITEMS)
          const remaining = items.length - visibleItems.length

          const content = (
            <>
              <span
                className={cn(
                  'w-fit rounded-sm px-1 text-xs font-medium tabular-nums',
                  weekdayTextClass(index % 7),
                  date === today && 'bg-highlight font-bold text-highlight-foreground',
                )}
              >
                {Number(date.slice(-2))}
              </span>
              <div className="flex w-full min-w-0 flex-col gap-0.5">
                {visibleItems.map((item) => (
                  <span key={item.key} className="flex items-center gap-1">
                    <CategoryDot category={item.category} reserveSpace />
                    <span className={cn('truncate text-xs', item.muted && 'text-muted-foreground line-through')}>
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
            </>
          )

          if (!onSelectDate) {
            return (
              <div key={date} className="flex min-h-24 flex-col gap-1 bg-card p-1.5">
                {content}
              </div>
            )
          }
          const isSelected = date === selectedDate
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-current={isSelected ? 'date' : undefined}
              className={cn(
                'flex min-h-24 flex-col gap-1 bg-card p-1.5 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
                isSelected && 'bg-accent shadow-[inset_0_0_0_2px_var(--color-primary)]',
              )}
            >
              {content}
            </button>
          )
        })}
      </div>
    </div>
  )
}

import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PeriodHeaderProps {
  // 제목 위의 보조 정보(연도 등). 없으면 그리지 않는다.
  context?: ReactNode
  title: ReactNode
  // 현재 보고 있는 기간이 오늘(이번 달)이면 true. 제목에 형광펜을 긋고 '오늘' 버튼을 비활성화한다.
  isCurrent: boolean
  currentLabel: string
  previousLabel: string
  nextLabel: string
  onPrevious: () => void
  onNext: () => void
  onCurrent: () => void
}

// 날짜·월 단위 화면의 큰 제목과 이전/현재/다음 이동 버튼.
export function PeriodHeader({
  context,
  title,
  isCurrent,
  currentLabel,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  onCurrent,
}: PeriodHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        {context && <p className="text-sm text-muted-foreground tabular-nums">{context}</p>}
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.03em] tabular-nums sm:text-[2rem]">
          <span className={cn(isCurrent && 'marker')}>{title}</span>
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="outline" size="icon-sm" onClick={onPrevious} aria-label={previousLabel}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="sm" onClick={onCurrent} disabled={isCurrent}>
          {currentLabel}
        </Button>
        <Button variant="outline" size="icon-sm" onClick={onNext} aria-label={nextLabel}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

// 기간 이동이 없는 화면의 제목.
export function PageTitle({ children, description }: { children: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.03em] sm:text-[2rem]">{children}</h1>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  )
}

interface SectionProps {
  title: string
  // 제목 오른쪽의 보조 정보(남은 개수 등)
  meta?: ReactNode
  children: ReactNode
  className?: string
}

// 화면 안의 한 묶음. 제목은 h2로 두고, 내용은 아래에 쌓는다.
export function Section({ title, meta, children, className }: SectionProps) {
  return (
    <section className={cn('flex flex-col gap-3', className)} aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold tracking-[-0.01em]">{title}</h2>
        {meta && <span className="text-sm text-muted-foreground tabular-nums">{meta}</span>}
      </div>
      {children}
    </section>
  )
}

// 비어 있음·불러오는 중·실패 안내. tone="error"면 오류 색을 쓴다.
export function StatusNote({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'error' }) {
  return (
    <p className={cn('status-note', tone === 'error' && 'border-destructive/40 text-destructive')}>{children}</p>
  )
}


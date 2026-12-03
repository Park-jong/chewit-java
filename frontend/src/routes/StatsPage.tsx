import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { PeriodHeader, Section, StatusNote } from '@/components/page'
import { useMonthlyStatsQuery } from '@/features/stats/hooks'
import { ExportCard } from '@/features/export/ExportCard'
import { StatTile } from '@/features/stats/StatTile'
import { DailyCompletionChart } from '@/features/stats/DailyCompletionChart'
import { addMonthsISO, formatDisplayMonth, todayYearMonth } from '@/lib/date'

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

export function StatsPage() {
  const [month, setMonth] = useState(todayYearMonth())

  const statsQuery = useMonthlyStatsQuery(month)
  const stats = statsQuery.data

  return (
    <AppShell>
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

      {statsQuery.isPending && <StatusNote>불러오는 중...</StatusNote>}
      {statsQuery.isError && <StatusNote tone="error">통계를 불러오지 못했습니다.</StatusNote>}

      {stats && (
        <>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border">
            <StatTile
              label="할일 완료율"
              value={formatPercent(stats.taskStats.completionRate)}
              rate={stats.taskStats.completionRate}
              description={`${stats.taskStats.completed} / ${stats.taskStats.total}건 완료`}
            />
            <StatTile
              label="루틴 완료율"
              value={formatPercent(stats.routineStats.completionRate)}
              rate={stats.routineStats.completionRate}
              description={`${stats.routineStats.completed} / ${stats.routineStats.expected}회 완료`}
            />
            <StatTile
              label="체크리스트 완료율"
              value={formatPercent(stats.checklistStats.completionRate)}
              rate={stats.checklistStats.completionRate}
              description={`${stats.checklistStats.completedItems} / ${stats.checklistStats.totalItems}개 항목 (${stats.checklistStats.totalChecklists}개 목록)`}
            />
            <StatTile
              label="이벤트"
              value={`${stats.eventStats.occurrences}건`}
              description="이 달에 발생한 이벤트"
            />
          </div>

          {stats.routineStreaks.length > 0 && (
            <Section title="루틴 연속 달성">
              <ul className="list-group">
                {stats.routineStreaks.map((streak) => (
                  <li key={streak.routineId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{streak.title}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      현재 {streak.currentStreak}일 · 최고 {streak.longestStreak}일
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="할일 완료 추이">
            <div className="rounded-lg border bg-card p-4">
              <DailyCompletionChart daily={stats.taskStats.daily} completedLabel="완료" totalLabel="전체" />
            </div>
          </Section>

          <Section title="루틴 완료 추이">
            <div className="rounded-lg border bg-card p-4">
              <DailyCompletionChart daily={stats.routineStats.daily} completedLabel="완료" totalLabel="예정" />
            </div>
          </Section>
        </>
      )}

      <ExportCard />
    </AppShell>
  )
}

interface StatTileProps {
  label: string
  value: string
  description: string
  // 0~1 완료율. 있으면 값 아래에 진행 막대를 그린다.
  rate?: number
}

// 통계 묶음(StatsPage의 한 칸). 테두리는 바깥 묶음이 그린다.
export function StatTile({ label, value, description, rate }: StatTileProps) {
  return (
    <div className="flex flex-col gap-1.5 bg-card p-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-[1.625rem] leading-none font-bold tracking-[-0.02em] tabular-nums">{value}</span>
      {rate !== undefined && (
        <span aria-hidden="true" className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full rounded-full bg-primary"
            style={{ width: `${Math.min(Math.max(rate, 0), 1) * 100}%` }}
          />
        </span>
      )}
      <span className="text-xs text-muted-foreground tabular-nums">{description}</span>
    </div>
  )
}

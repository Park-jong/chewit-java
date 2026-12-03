// 달력 관례: 일요일은 붉게, 토요일은 파랗게. index는 0=일 ~ 6=토.
export function weekdayTextClass(index: number): string | undefined {
  if (index === 0) return 'text-destructive'
  if (index === 6) return 'text-primary'
  return undefined
}

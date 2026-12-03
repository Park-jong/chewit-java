function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

function parseISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00`)
}

export function addDaysISO(iso: string, delta: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + delta)
  return toISODate(date)
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function formatDisplayDate(iso: string): string {
  const date = parseISODate(iso)
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`
}

// 큰 제목용: "10월 15일 목요일"
export function formatTitleDate(iso: string): string {
  const date = parseISODate(iso)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}요일`
}

export function formatYear(iso: string): string {
  return `${iso.slice(0, 4)}년`
}

export function formatMonthDay(iso: string): string {
  const date = parseISODate(iso)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`
}

export function todayYearMonth(): string {
  const today = todayISO()
  return today.slice(0, 7)
}

export function addMonthsISO(yearMonth: string, delta: number): string {
  const [year, month] = yearMonth.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

export function formatDisplayMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number)
  return `${year}년 ${month}월`
}

// 쿼리 파라미터용 검증: 형식이 맞고 실제로 존재하는 날짜/월일 때만 값을 돌려주고, 아니면 null.
export function parseDateParam(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return toISODate(parseISODate(value)) === value ? value : null
}

export function parseMonthParam(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null
  const month = Number(value.slice(5))
  return month >= 1 && month <= 12 ? value : null
}

// 서버의 "HH:mm" 또는 "HH:mm:ss" 시간을 "HH:mm"으로 맞춘다. 비었거나 형식이 아니면 null.
export function normalizeTime(value: string | null | undefined): string | null {
  if (!value) return null
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(value)
  return match ? `${match[1]}:${match[2]}` : null
}

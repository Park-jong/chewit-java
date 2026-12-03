import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { NavBar } from '@/components/NavBar'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/AuthContext'
import { ReminderControl } from '@/features/reminders/ReminderControl'
import { ThemeToggle } from '@/features/theme/ThemeToggle'
import { cn } from '@/lib/utils'

interface AppShellProps {
  children: ReactNode
  // 캘린더처럼 가로 공간이 필요한 화면은 넓은 폭을 쓴다.
  wide?: boolean
}

// 로그인한 화면 공통 틀: 워드마크, 알림·테마·계정 버튼, 탭 내비게이션, 본문.
export function AppShell({ children, wide = false }: AppShellProps) {
  const { user, logout } = useAuth()

  return (
    <div
      className={cn(
        'mx-auto flex min-h-svh flex-col gap-8 px-4 pt-4 pb-16 sm:px-6 sm:pt-6',
        wide ? 'max-w-4xl' : 'max-w-2xl',
      )}
    >
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="rounded-sm text-[1.375rem] leading-none font-extrabold tracking-[-0.045em] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            chewit
          </Link>
          <div className="flex min-w-0 items-center gap-0.5">
            <ReminderControl />
            <ThemeToggle />
            <span aria-hidden="true" className="mx-1.5 h-4 w-px shrink-0 bg-border" />
            {user?.displayName && (
              <span className="hidden max-w-32 truncate pr-1 text-sm text-muted-foreground sm:inline">
                {user.displayName}님
              </span>
            )}
            <Button variant="ghost" size="sm" className="shrink-0 text-xs text-muted-foreground" onClick={logout}>
              로그아웃
            </Button>
          </div>
        </div>
        <NavBar />
      </header>
      <main className="flex flex-col gap-8">{children}</main>
    </div>
  )
}

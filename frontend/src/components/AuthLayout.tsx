import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/features/theme/ThemeToggle'

interface AuthLayoutProps {
  title: string
  description: string
  children: ReactNode
}

// 로그인·회원가입 공통 틀. 로고와 한 줄 소개 아래에 폼 카드를 둔다.
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="fixed top-3 right-3">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-8">
        <div className="flex flex-col gap-3">
          <p className="text-primary">
            <Logo className="block h-11" />
            <span className="sr-only">chewit</span>
          </p>
          <p className="text-muted-foreground">할 일, 루틴, 일정을 하루 한 장에 정리하는 플래너</p>
        </div>
        <div className="flex flex-col gap-5 rounded-xl border bg-card p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-semibold">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

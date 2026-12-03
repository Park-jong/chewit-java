import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { AuthLayout } from './AuthLayout'

vi.mock('@/features/theme/ThemeToggle', () => ({ ThemeToggle: () => null }))

afterEach(() => {
  cleanup()
})

describe('AuthLayout', () => {
  it('로고 SVG는 숨기고 chewit 이름은 스크린리더용 글자로 남긴다', () => {
    render(
      <AuthLayout title="로그인" description="계정으로 들어가세요">
        <div />
      </AuthLayout>,
    )

    const name = screen.getByText('chewit')
    expect(name).toHaveClass('sr-only')
    expect(name.parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('heading', { level: 1, name: '로그인' })).toBeInTheDocument()
  })
})

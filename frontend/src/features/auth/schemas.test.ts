import { describe, it, expect } from 'vitest'
import { signupSchema } from './schemas'

const base = { email: 'a@b.com', password: 'password123', displayName: '닉네임' }

describe('signupSchema', () => {
  it('비밀번호가 72바이트면 통과하고 73바이트면 거부한다', () => {
    expect(signupSchema.safeParse({ ...base, password: 'a'.repeat(72) }).success).toBe(true)
    const result = signupSchema.safeParse({ ...base, password: 'a'.repeat(73) })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      '비밀번호는 72바이트(영문 72자, 한글 24자) 이하여야 합니다.',
    )
  })

  it('한글은 글자당 3바이트로 계산해 24자까지만 허용한다', () => {
    expect(signupSchema.safeParse({ ...base, password: '가'.repeat(24) }).success).toBe(true)
    expect(signupSchema.safeParse({ ...base, password: '가'.repeat(25) }).success).toBe(false)
  })

  it('이름은 50자까지만 허용한다', () => {
    expect(signupSchema.safeParse({ ...base, displayName: 'a'.repeat(50) }).success).toBe(true)
    expect(signupSchema.safeParse({ ...base, displayName: 'a'.repeat(51) }).success).toBe(false)
  })
})

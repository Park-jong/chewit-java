import { z } from 'zod'
import { DISPLAY_NAME_MAX_LENGTH } from '@/lib/limits'

export const loginSchema = z.object({
  email: z.email('올바른 이메일 형식이 아닙니다.'),
  password: z.string().min(1, '비밀번호를 입력해주세요.'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const signupSchema = z.object({
  email: z.email('올바른 이메일 형식이 아닙니다.'),
  password: z
    .string()
    .min(8, '비밀번호는 8자 이상이어야 합니다.')
    // BCrypt는 72바이트까지만 처리하므로 백엔드와 같은 기준으로 막는다.
    .refine((value) => new TextEncoder().encode(value).length <= 72, {
      message: '비밀번호는 72바이트(영문 72자, 한글 24자) 이하여야 합니다.',
    }),
  displayName: z
    .string()
    .min(1, '이름을 입력해주세요.')
    .max(DISPLAY_NAME_MAX_LENGTH, `이름은 ${DISPLAY_NAME_MAX_LENGTH}자 이하여야 합니다.`),
})

export type SignupFormValues = z.infer<typeof signupSchema>

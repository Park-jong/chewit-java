import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosResponse } from 'axios'
import { AuthProvider, useAuth } from './AuthContext'
import { TOKEN_STORAGE_KEY } from '@/lib/api'
import * as authApi from './api'
import type { UserResponse } from './types'

vi.mock('./api')

const mockedAuthApi = vi.mocked(authApi)

function renderUseAuth() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  }
  return { ...renderHook(() => useAuth(), { wrapper }), queryClient }
}

function httpError(status: number) {
  const response = { data: {}, status, statusText: '', headers: {}, config: {} } as AxiosResponse
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, response)
}

const sampleUser: UserResponse = { id: 1, email: 'test@test.com', displayName: '닉네임' }

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
})

afterEach(() => {
  localStorage.clear()
})

describe('AuthContext', () => {
  it('토큰이 없으면 unauthenticated 상태다', () => {
    const { result } = renderUseAuth()

    expect(result.current.status).toBe('unauthenticated')
    expect(result.current.user).toBeNull()
  })

  it('토큰이 있고 /me 조회에 성공하면 authenticated로 전환된다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockResolvedValue(sampleUser)

    const { result } = renderUseAuth()

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toEqual(sampleUser)
  })

  it.each([401, 403])('/me가 %i로 거부되면 토큰을 지우고 unauthenticated가 된다', async (status) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token')
    mockedAuthApi.fetchCurrentUser.mockRejectedValue(httpError(status))

    const { result } = renderUseAuth()

    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('네트워크 오류(응답 없음)면 토큰을 유지하고 user 없이 authenticated로 취급한다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))

    const { result } = renderUseAuth()

    await waitFor(() => expect(mockedAuthApi.fetchCurrentUser).toHaveBeenCalled())
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('valid-token')
  })

  it('5xx 오류면 토큰을 유지한다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockRejectedValue(httpError(503))

    const { result } = renderUseAuth()

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('valid-token')
  })

  it('일시적 오류 뒤 재조회에 성공하면 user가 채워지고, 이후 401이면 로그아웃된다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))

    const { result, queryClient } = renderUseAuth()
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toBeNull()

    mockedAuthApi.fetchCurrentUser.mockResolvedValueOnce(sampleUser)
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['auth', 'me'] })
    })
    await waitFor(() => expect(result.current.user).toEqual(sampleUser))

    mockedAuthApi.fetchCurrentUser.mockRejectedValueOnce(httpError(401))
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['auth', 'me'] })
    })
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('login 성공 시 토큰을 저장하고 authenticated로 전환된다', async () => {
    mockedAuthApi.login.mockResolvedValue({ token: 'new-token', user: sampleUser })
    // hasToken이 true로 바뀌며 /me 쿼리가 활성화돼 백그라운드로 재조회될 수 있으므로 동일한 값으로 응답하게 둔다.
    mockedAuthApi.fetchCurrentUser.mockResolvedValue(sampleUser)

    const { result } = renderUseAuth()
    expect(result.current.status).toBe('unauthenticated')

    await act(async () => {
      await result.current.login({ email: 'test@test.com', password: 'password123' })
    })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-token')
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user).toEqual(sampleUser)
  })

  it('logout 호출 시 토큰을 지우고 unauthenticated로 전환된다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockResolvedValue(sampleUser)

    const { result } = renderUseAuth()
    await waitFor(() => expect(result.current.status).toBe('authenticated'))

    act(() => {
      result.current.logout()
    })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(result.current.status).toBe('unauthenticated')
  })

  it('logout 시 이전 사용자의 쿼리 캐시를 모두 비운다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token')
    mockedAuthApi.fetchCurrentUser.mockResolvedValue(sampleUser)

    const { result, queryClient } = renderUseAuth()
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    queryClient.setQueryData(['tasks', '2026-12-03'], [{ id: 1 }])

    act(() => {
      result.current.logout()
    })

    expect(queryClient.getQueryData(['tasks', '2026-12-03'])).toBeUndefined()
    expect(result.current.status).toBe('unauthenticated')
  })

  it('토큰이 거부되면 쿼리 캐시를 모두 비운다', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token')
    mockedAuthApi.fetchCurrentUser.mockRejectedValue(httpError(401))

    const { result, queryClient } = renderUseAuth()
    queryClient.setQueryData(['tasks', '2026-12-03'], [{ id: 1 }])

    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    expect(queryClient.getQueryData(['tasks', '2026-12-03'])).toBeUndefined()
  })
})

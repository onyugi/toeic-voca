import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthLoading, useAuth } from '../context/AuthContext'

type AuthMode = 'login' | 'signup'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 이메일·비밀번호 로그인과 회원가입 */
export function LoginPage() {
  const { loading, user, signIn, signUp } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <AuthLoading />
  if (user) return <Navigate to="/" replace />

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setErrorMessage('')
    setSuccessMessage('')
    setPassword('')
    setPasswordConfirm('')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const trimmedEmail = email.trim()
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage('올바른 이메일 주소를 입력해 주세요.')
      return
    }
    if (password.length < 8) {
      setErrorMessage('비밀번호는 8자 이상이어야 합니다.')
      return
    }
    if (mode === 'signup' && password !== passwordConfirm) {
      setErrorMessage('비밀번호 확인이 일치하지 않습니다.')
      return
    }

    setSubmitting(true)
    if (mode === 'login') {
      const error = await signIn(trimmedEmail, password)
      setSubmitting(false)
      if (error) setErrorMessage(toKoreanAuthError(error))
      return
    }

    const result = await signUp(trimmedEmail, password)
    setSubmitting(false)
    if (result.error) {
      setErrorMessage(toKoreanAuthError(result.error))
      return
    }
    if (result.needsEmailConfirmation) {
      setSuccessMessage(
        '가입 메일을 보냈습니다. 메일함의 인증 링크를 눌러 주세요. 인증이 끝나면 이 페이지에서 로그인할 수 있습니다.',
      )
      return
    }
    setSuccessMessage('회원가입이 완료되었습니다.')
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_-24px_rgba(37,99,235,0.45)] sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">
          TOEIC VOCABULARY
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">
          {mode === 'login' ? '로그인' : '회원가입'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {mode === 'login'
            ? '이메일과 비밀번호로 학습 기록에 접속합니다.'
            : '가입 후 이메일 인증을 마치면 로그인할 수 있습니다.'}
        </p>

        <div className="mt-5 flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={modeButtonClass(mode === 'login')}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={modeButtonClass(mode === 'signup')}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-muted">이메일</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-muted">
              비밀번호
            </span>
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
          {mode === 'signup' && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-muted">
                비밀번호 확인
              </span>
              <input
                type="password"
                autoComplete="new-password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </label>
          )}

          {errorMessage && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800" role="status">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting
              ? '처리 중...'
              : mode === 'login'
                ? '로그인'
                : '회원가입'}
          </button>
        </form>
      </div>
    </div>
  )
}

function modeButtonClass(active: boolean) {
  return [
    'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition',
    active ? 'bg-white text-brand-700 shadow-sm' : 'text-muted',
  ].join(' ')
}

function toKoreanAuthError(message: string) {
  const normalized = message.toLowerCase()
  if (normalized.includes('invalid login credentials')) {
    return '이메일 또는 비밀번호가 올바르지 않습니다.'
  }
  if (normalized.includes('email not confirmed')) {
    return '이메일 인증이 아직 완료되지 않았습니다. 메일함의 인증 링크를 눌러 주세요.'
  }
  if (normalized.includes('user already registered')) {
    return '이미 가입된 이메일입니다. 로그인해 주세요.'
  }
  return message
}

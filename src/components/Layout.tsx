import { Link, NavLink, useLocation } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

interface LayoutProps {
  children: ReactNode
}

/** 공통 상단 네비게이션과 페이지 래퍼 */
export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation()
  const { user, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const studyActive = pathname.includes('/study')
  const wordbooksActive =
    pathname.startsWith('/wordbooks') && !studyActive

  const linkClass = (active: boolean) =>
    [
      'rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
      active
        ? 'bg-brand-600 text-white'
        : 'text-muted hover:bg-brand-50 hover:text-brand-700',
    ].join(' ')

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-10 pt-6 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="text-lg font-extrabold tracking-tight text-brand-700">
          TOEIC VOCABULARY
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={({ isActive }) => linkClass(isActive)}>
              홈
            </NavLink>
            <Link to="/wordbooks" className={linkClass(wordbooksActive)}>
              단어장
            </Link>
            <Link to="/study" className={linkClass(studyActive)}>
              학습
            </Link>
          </nav>
          <span className="max-w-40 truncate text-xs text-muted sm:max-w-56 sm:text-sm">
            {user?.email}
          </span>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true)
              void signOut().finally(() => setSigningOut(false))
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-muted transition hover:bg-slate-50 disabled:opacity-60"
          >
            로그아웃
          </button>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  )
}

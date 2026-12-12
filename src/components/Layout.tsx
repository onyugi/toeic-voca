import { Link, NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

interface LayoutProps {
  children: ReactNode
}

/** 공통 상단 네비게이션과 페이지 래퍼 */
export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation()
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
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  )
}

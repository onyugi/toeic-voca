import { Link } from 'react-router-dom'
import { ProgressSummary } from '../components/ProgressSummary'
import { WordBookCard } from '../components/WordBookCard'
import { useProgressContext } from '../context/ProgressContext'

/** 메인 화면: 통합 진도 + 단어장 바로가기 */
export function HomePage() {
  const {
    totalCount,
    memorizedCount,
    unmemorizedCount,
    progressPercent,
    wordBooks,
    getBookStats,
    defaultWordBookId,
  } = useProgressContext()

  return (
    <div className="flex flex-1 flex-col items-center gap-10 py-6">
      <div className="w-full max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">
          Study Platform
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          TOEIC VOCABULARY
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted">
          단어장을 만들고, 미암기 단어를 순환하며 효율적으로 암기하세요.
        </p>
      </div>

      <div className="w-full max-w-2xl">
        <ProgressSummary
          totalCount={totalCount}
          memorizedCount={memorizedCount}
          unmemorizedCount={unmemorizedCount}
          progressPercent={progressPercent}
        />
      </div>

      <div className="flex w-full max-w-2xl flex-col gap-3 sm:flex-row">
        <Link
          to={`/wordbooks/${defaultWordBookId}/study`}
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-brand-600 px-6 py-3.5 text-center text-sm font-bold text-white transition hover:bg-brand-700"
        >
          기본 단어장 학습
        </Link>
        <Link
          to="/wordbooks"
          className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-center text-sm font-bold text-ink transition hover:bg-slate-50"
        >
          단어장 관리
        </Link>
      </div>

      <section className="w-full max-w-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">내 단어장</h2>
          <Link
            to="/wordbooks"
            className="text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            전체 보기
          </Link>
        </div>
        <div className="space-y-3">
          {wordBooks.slice(0, 3).map((book) => {
            const stats = getBookStats(book.id)
            return (
              <WordBookCard
                key={book.id}
                book={book}
                totalCount={stats.totalCount}
                memorizedCount={stats.memorizedCount}
                progressPercent={stats.progressPercent}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}

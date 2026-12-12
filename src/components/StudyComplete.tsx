import { Link } from 'react-router-dom'

interface StudyCompleteProps {
  bookName: string
  totalCount: number
  memorizedCount: number
  bookId: string
}

/** 선택한 단어장의 미암기 단어가 없을 때 보여주는 완료 화면 */
export function StudyComplete({
  bookName,
  totalCount,
  memorizedCount,
  bookId,
}: StudyCompleteProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-brand-200 bg-white px-6 py-10 text-center shadow-[0_12px_40px_-20px_rgba(37,99,235,0.35)]">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">
        Complete
      </p>
      <h2 className="mt-3 text-2xl font-extrabold text-ink sm:text-3xl">
        학습 완료!
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        <span className="font-semibold text-ink">{bookName}</span> 단어장의
        미암기 단어를 모두 학습했습니다.
      </p>

      <div className="mt-6 grid w-full grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 px-3 py-4">
          <p className="text-xs text-muted">전체 단어</p>
          <p className="mt-1 text-2xl font-bold text-ink">{totalCount}</p>
        </div>
        <div className="rounded-2xl border border-brand-200 bg-brand-50 px-3 py-4">
          <p className="text-xs text-muted">암기 완료</p>
          <p className="mt-1 text-2xl font-bold text-brand-700">{memorizedCount}</p>
        </div>
      </div>

      <div className="mt-8 flex w-full flex-col gap-2">
        <Link
          to="/wordbooks"
          className="rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
        >
          단어장 목록으로
        </Link>
        <Link
          to={`/wordbooks/${bookId}`}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50"
        >
          단어 목록 보기
        </Link>
      </div>
    </div>
  )
}

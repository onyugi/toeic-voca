import { Link } from 'react-router-dom'
import type { WordBook } from '../types/vocabulary'

interface WordBookCardProps {
  book: WordBook
  totalCount: number
  memorizedCount: number
  progressPercent: number
  onRename?: () => void
  onDelete?: () => void
}

/** 단어장 목록에 표시되는 카드 */
export function WordBookCard({
  book,
  totalCount,
  memorizedCount,
  progressPercent,
  onRename,
  onDelete,
}: WordBookCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-brand-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-lg font-bold text-ink">{book.name}</h3>
            {book.isDefault && (
              <span className="rounded-md bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
                기본
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {totalCount}개 단어 · {memorizedCount}개 암기 · {progressPercent}%
          </p>
        </div>
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-brand-100"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-all"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={`/wordbooks/${book.id}`}
          className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          단어 관리
        </Link>
        <Link
          to={`/wordbooks/${book.id}/study`}
          className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-100"
        >
          학습하기
        </Link>
        {onRename && (
          <button
            type="button"
            onClick={onRename}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-muted transition hover:bg-slate-50"
          >
            이름 수정
          </button>
        )}
        {onDelete && !book.isDefault && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            삭제
          </button>
        )}
      </div>
    </article>
  )
}

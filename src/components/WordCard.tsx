import { useEffect, useState } from 'react'
import type { Word } from '../types/vocabulary'

interface WordCardProps {
  word: Word
  isMemorized: boolean
  /** 암기 완료 후 다음 미암기 단어로 이동 */
  onMemorize: () => void
  /** 암기 취소 (미암기로 되돌림) */
  onUnmemorize: () => void
  onPrev: () => void
  onNext: () => void
  /** 암기 상태 변경 없이 다음 미암기로 */
  onSkip: () => void
  hasPrev: boolean
  hasNext: boolean
  /** 미암기 순환 안에서의 순서 표시용 */
  currentIndex: number
  totalCount: number
  /** 단어장 전체 단어 수 (표시용) */
  bookTotalCount?: number
}

/**
 * 단어 암기 카드
 * - 앞면: 영어 단어
 * - 클릭 시 뒷면: 한국어 뜻 + 예문
 */
export function WordCard({
  word,
  isMemorized,
  onMemorize,
  onUnmemorize,
  onPrev,
  onNext,
  onSkip,
  hasPrev,
  hasNext,
  currentIndex,
  totalCount,
  bookTotalCount,
}: WordCardProps) {
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    setFlipped(false)
  }, [word.id])

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center">
      <p className="mb-3 text-sm font-medium text-muted">
        미암기 {currentIndex + 1} / {totalCount}
        {typeof bookTotalCount === 'number' && (
          <span className="text-slate-400"> · 전체 {bookTotalCount}개</span>
        )}
        {isMemorized && (
          <span className="ml-2 rounded-md bg-brand-100 px-2 py-0.5 text-brand-700">
            암기 완료
          </span>
        )}
      </p>

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className="group relative w-full min-h-[280px] cursor-pointer rounded-3xl border border-brand-200 bg-white p-8 text-left shadow-[0_12px_40px_-20px_rgba(37,99,235,0.45)] transition hover:border-brand-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:min-h-[320px] sm:p-10"
        aria-label={flipped ? '영어 단어 보기' : '한국어 뜻 보기'}
      >
        <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-brand-600">
          {flipped ? 'Meaning' : 'Word'} · 클릭하여 뒤집기
        </p>

        {!flipped ? (
          <div className="flex h-full flex-col justify-center">
            <p className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {word.english}
            </p>
            <p className="mt-3 text-sm text-muted">{word.partOfSpeech}</p>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-center gap-4">
            <div>
              <p className="text-3xl font-extrabold text-brand-700 sm:text-4xl">
                {word.korean}
              </p>
              <p className="mt-1 text-sm text-muted">{word.partOfSpeech}</p>
            </div>
            <div className="rounded-2xl bg-brand-50 p-4">
              <p className="text-sm font-medium leading-relaxed text-ink">
                {word.example}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {word.exampleMeaning}
              </p>
            </div>
          </div>
        )}
      </button>

      {/* 이전 / 다음 / 넘기기 */}
      <div className="mt-6 grid w-full grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          이전
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={!hasNext}
          className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          넘기기
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          다음
        </button>
      </div>

      <div className="mt-3 flex w-full items-center gap-3">
        {isMemorized ? (
          <button
            type="button"
            onClick={onUnmemorize}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-muted transition hover:bg-slate-50"
          >
            암기 취소
          </button>
        ) : (
          <button
            type="button"
            onClick={onMemorize}
            className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            암기 완료
          </button>
        )}
      </div>
    </div>
  )
}

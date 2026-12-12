import type { Word, WordFilter } from '../types/vocabulary'

interface WordListProps {
  words: Word[]
  filter: WordFilter
  onFilterChange: (filter: WordFilter) => void
  isMemorized: (wordId: string) => boolean
  onSelectWord?: (wordId: string) => void
  onEditWord?: (wordId: string) => void
  onDeleteWord?: (wordId: string) => void
  onToggleMemorized?: (wordId: string) => void
}

const FILTERS: { value: WordFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'memorized', label: '암기' },
  { value: 'unmemorized', label: '미암기' },
]

/** 필터 가능한 단어 목록 */
export function WordList({
  words,
  filter,
  onFilterChange,
  isMemorized,
  onSelectWord,
  onEditWord,
  onDeleteWord,
  onToggleMemorized,
}: WordListProps) {
  return (
    <section className="w-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-ink">단어 목록</h2>
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => onFilterChange(item.value)}
              className={[
                'rounded-lg px-3 py-1.5 text-sm font-semibold transition',
                filter === item.value
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {words.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-muted">
          해당 조건의 단어가 없습니다.
        </p>
      ) : (
        <ul className="space-y-3">
          {words.map((word) => {
            const memorized = isMemorized(word.id)
            return (
              <li
                key={word.id}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-4 transition hover:border-brand-300"
              >
                <button
                  type="button"
                  onClick={() => onSelectWord?.(word.id)}
                  className="flex w-full items-start justify-between gap-4 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-lg font-bold text-ink">{word.english}</p>
                    <p className="mt-1 text-sm text-muted">
                      {word.korean} · {word.partOfSpeech}
                    </p>
                    {word.example && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {word.example}
                      </p>
                    )}
                    {word.exampleMeaning && (
                      <p className="mt-1 text-sm text-muted">{word.exampleMeaning}</p>
                    )}
                  </div>
                  <span
                    className={[
                      'shrink-0 rounded-md px-2 py-1 text-xs font-semibold',
                      memorized
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-slate-100 text-muted',
                    ].join(' ')}
                  >
                    {memorized ? '암기' : '미암기'}
                  </span>
                </button>

                {(onEditWord || onDeleteWord || onToggleMemorized) && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {onToggleMemorized && (
                      <button
                        type="button"
                        onClick={() => onToggleMemorized(word.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-slate-50"
                      >
                        {memorized ? '암기 취소' : '암기 완료'}
                      </button>
                    )}
                    {onEditWord && (
                      <button
                        type="button"
                        onClick={() => onEditWord(word.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-slate-50"
                      >
                        수정
                      </button>
                    )}
                    {onDeleteWord && (
                      <button
                        type="button"
                        onClick={() => onDeleteWord(word.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

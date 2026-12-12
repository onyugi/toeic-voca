interface ProgressSummaryProps {
  totalCount: number
  memorizedCount: number
  unmemorizedCount: number
  progressPercent: number
}

/** 전체 단어 수 · 암기/미암기 · 진도율을 한눈에 보여주는 요약 영역 */
export function ProgressSummary({
  totalCount,
  memorizedCount,
  unmemorizedCount,
  progressPercent,
}: ProgressSummaryProps) {
  return (
    <section className="w-full">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">전체 학습 진도</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {progressPercent}%
          </p>
        </div>
        <p className="text-sm text-muted">
          {memorizedCount} / {totalCount} 단어 암기
        </p>
      </div>

      {/* 진도 바 */}
      <div
        className="mb-6 h-3 w-full overflow-hidden rounded-full bg-brand-100"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="학습 진도율"
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="전체 단어" value={totalCount} />
        <StatCard label="암기한 단어" value={memorizedCount} accent />
        <StatCard label="미암기 단어" value={unmemorizedCount} />
      </div>
    </section>
  )
}

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string
  value: number
  accent?: boolean
}) {
  return (
    <div
      className={[
        'rounded-2xl border px-4 py-4',
        accent
          ? 'border-brand-200 bg-brand-50'
          : 'border-slate-200 bg-white',
      ].join(' ')}
    >
      <p className="text-sm text-muted">{label}</p>
      <p
        className={[
          'mt-1 text-2xl font-bold',
          accent ? 'text-brand-700' : 'text-ink',
        ].join(' ')}
      >
        {value}
      </p>
    </div>
  )
}

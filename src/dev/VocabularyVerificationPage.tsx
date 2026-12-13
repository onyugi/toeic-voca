import { useState } from 'react'
import { useServerVocabulary } from '../context/ServerVocabularyContext'
import { MigrationPrecheckPanel } from './MigrationPrecheckPanel'
import { runMapperChecks, runReadChecks, type CheckResult } from './vocabularyVerification'

/**
 * 임시 검증 페이지.
 * 제거 시 이 파일, vocabularyVerification.ts, localBackup.ts, migrationPrecheck.ts,
 * MigrationPrecheckPanel.tsx, App.tsx의 /dev/vocabulary-verify 라우트를 삭제한다.
 */
export function VocabularyVerificationPage() {
  const server = useServerVocabulary()
  const local = readLocalSnapshot()
  const [mapperChecks, setMapperChecks] = useState<CheckResult[]>([])
  const [readChecks, setReadChecks] = useState<CheckResult[]>([])
  const [running, setRunning] = useState(false)

  const run = async () => {
    setRunning(true)
    setMapperChecks(runMapperChecks())
    setReadChecks(await runReadChecks())
    setRunning(false)
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
        임시 검증 · 읽기 전용
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-ink">읽기 서비스·변환 검증</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        로그인한 계정으로 조회하고, 변환은 화면 안의 임시 객체로만 확인합니다.
        데이터베이스에는 쓰지 않습니다.
      </p>
      <MigrationPrecheckPanel />
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm">
        <h2 className="text-lg font-bold text-ink">초기화 상태</h2>
        <dl className="mt-3 space-y-2">
          <StatusRow label="인증" value={authLabel(server.authPhase)} />
          <StatusRow label="서버 데이터" value={serverLabel(server.serverPhase)} />
          <StatusRow label="서버 저장 허용" value={server.canPersistToServer ? '허용' : '차단'} />
          <StatusRow
            label="사용자 변경"
            value={server.userEdited ? '변경됨' : '초기 상태'}
          />
        </dl>
        {server.error && (
          <p className="mt-3 text-red-700">
            {server.error.code ?? '코드 없음'} {server.error.message}
          </p>
        )}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">항목</th>
                <th className="py-1 pr-3 font-medium">서버</th>
                <th className="py-1 pr-3 font-medium">localStorage</th>
                <th className="py-1 font-medium">차이</th>
              </tr>
            </thead>
            <tbody>
              <CountRow
                label="단어장"
                serverCount={server.wordBooks.length}
                localCount={local.wordBooks}
              />
              <CountRow
                label="단어"
                serverCount={server.words.length}
                localCount={local.words}
              />
              <CountRow
                label="암기 기록"
                serverCount={countProgress(server.progressByBook)}
                localCount={local.progress}
              />
              <CountRow
                label="학습 위치"
                serverCount={Object.keys(server.studyPositionByBook).length}
                localCount={local.positions}
              />
            </tbody>
          </table>
        </div>
      </section>
      <button
        type="button"
        onClick={() => void run()}
        disabled={running}
        className="mt-5 w-fit rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
      >
        {running ? '검증 중...' : '검증 실행'}
      </button>
      <CheckList title="데이터 변환" checks={mapperChecks} />
      <CheckList title="조회" checks={readChecks} />
    </div>
  )
}

function authLabel(phase: 'checking' | 'ready') {
  return phase === 'checking' ? '인증 상태 확인 중' : '인증 완료'
}

function serverLabel(phase: 'idle' | 'loading' | 'success' | 'error') {
  if (phase === 'loading') return '서버 데이터 로딩 중'
  if (phase === 'success') return '서버 데이터 조회 성공'
  if (phase === 'error') return '서버 데이터 조회 실패'
  return '서버 조회 대기'
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  )
}

function CountRow({
  label,
  serverCount,
  localCount,
}: {
  label: string
  serverCount: number
  localCount: number
}) {
  return (
    <tr className="border-t border-slate-100">
      <td className="py-2 pr-3">{label}</td>
      <td className="py-2 pr-3">{serverCount}</td>
      <td className="py-2 pr-3">{localCount}</td>
      <td className="py-2">{serverCount - localCount}</td>
    </tr>
  )
}

function countProgress(progress: Record<string, Record<string, boolean>>) {
  return Object.values(progress).reduce((sum, book) => sum + Object.keys(book).length, 0)
}

/** localStorage를 읽기만 한다. loadAppData는 기본 단어를 다시 넣을 수 있어 쓰지 않는다. */
function readLocalSnapshot() {
  return {
    wordBooks: readCount('toeic-voca-wordbooks', 'array'),
    words: readCount('toeic-voca-words', 'array'),
    progress: readCount('toeic-voca-progress-by-book', 'progress'),
    positions: readCount('toeic-voca-study-position', 'object'),
  }
}

function readCount(key: string, kind: 'array' | 'object' | 'progress') {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null') as unknown
    if (kind === 'array') return Array.isArray(parsed) ? parsed.length : 0
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 0
    if (kind === 'object') return Object.keys(parsed).length
    return Object.values(parsed as Record<string, unknown>).reduce<number>((sum, value) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return sum
      return sum + Object.keys(value).length
    }, 0)
  } catch {
    return 0
  }
}

function CheckList({ title, checks }: { title: string; checks: CheckResult[] }) {
  if (checks.length === 0) return null
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <ul className="mt-3 space-y-2">
        {checks.map((check) => (
          <li key={check.name} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-ink">{check.name}</p>
              <span
                className={[
                  'rounded-md px-2 py-1 text-xs font-semibold',
                  check.ok ? 'bg-brand-100 text-brand-700' : 'bg-red-50 text-red-700',
                ].join(' ')}
              >
                {check.ok ? '통과' : '실패'}
              </span>
            </div>
            <p className="mt-1 break-all text-sm text-muted">{check.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

import { useState } from 'react'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

/**
 * 임시 개발용 페이지.
 * 제거 시 이 파일과 App.tsx의 /dev/supabase-read 라우트만 삭제하면 됩니다.
 * SELECT만 실행합니다.
 */

const TABLES = [
  'word_books',
  'words',
  'word_progress',
  'study_positions',
] as const

type TableName = (typeof TABLES)[number]

interface TableReadResult {
  table: TableName
  ok: boolean
  rowCount: number | null
  errorCode: string | null
  errorMessage: string | null
}

interface SessionInfo {
  hasSession: boolean
  userId: string | null
  email: string | null
}

export function SupabaseReadTestPage() {
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null)
  const [results, setResults] = useState<TableReadResult[]>([])
  const [running, setRunning] = useState(false)
  const [sessionError, setSessionError] = useState<string | null>(null)

  const runReadTest = async () => {
    setRunning(true)
    setSessionError(null)
    setResults([])

    const { data, error } = await supabase.auth.getSession()
    if (error) {
      setSessionInfo(null)
      setSessionError(error.message)
      setRunning(false)
      return
    }

    const user = data.session?.user ?? null
    setSessionInfo({
      hasSession: Boolean(data.session),
      userId: user?.id ?? null,
      email: user?.email ?? null,
    })

    if (!user) {
      setSessionError('로그인 세션이 없습니다.')
      setRunning(false)
      return
    }

    const nextResults: TableReadResult[] = []
    for (const table of TABLES) {
      nextResults.push(await readTable(table, user.id))
    }
    setResults(nextResults)
    setRunning(false)
  }

  return (
    <div className="mx-auto w-full max-w-2xl py-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
        임시 개발용 · 읽기 전용
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-ink">Supabase SELECT 테스트</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        로그인한 사용자의 user_id로 네 테이블을 조회합니다. 데이터를 추가하거나
        수정하거나 삭제하지 않습니다.
      </p>

      <button
        type="button"
        onClick={() => void runReadTest()}
        disabled={running}
        className="mt-5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {running ? '조회 중...' : 'SELECT 실행'}
      </button>

      {sessionError && (
        <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {sessionError}
        </p>
      )}

      {sessionInfo && (
        <dl className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">세션</dt>
            <dd className="font-semibold text-ink">
              {sessionInfo.hasSession ? '있음' : '없음'}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">이메일</dt>
            <dd className="truncate font-semibold text-ink">{sessionInfo.email ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-muted">user.id</dt>
            <dd className="mt-1 break-all font-mono text-xs text-ink">
              {sessionInfo.userId ?? '-'}
            </dd>
          </div>
        </dl>
      )}

      {results.length > 0 && (
        <ul className="mt-4 space-y-3">
          {results.map((result) => (
            <li
              key={result.table}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold text-ink">{result.table}</h2>
                <span
                  className={[
                    'rounded-md px-2 py-1 text-xs font-semibold',
                    result.ok
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-red-50 text-red-700',
                  ].join(' ')}
                >
                  {result.ok ? '성공' : '실패'}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">
                행 개수: {result.rowCount ?? '-'}
              </p>
              {!result.ok && (
                <p className="mt-2 text-sm text-red-700">
                  {result.errorCode ?? '코드 없음'} · {result.errorMessage}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

async function readTable(table: TableName, userId: string): Promise<TableReadResult> {
  const { data, error, count } = await supabase
    .from(table)
    .select('*', { count: 'exact' })
    .eq('user_id', userId)

  if (error) {
    return {
      table,
      ok: false,
      rowCount: null,
      errorCode: error.code,
      errorMessage: formatPostgrestError(error),
    }
  }

  return {
    table,
    ok: true,
    rowCount: count ?? data?.length ?? 0,
    errorCode: null,
    errorMessage: null,
  }
}

function formatPostgrestError(error: PostgrestError) {
  return error.message
}

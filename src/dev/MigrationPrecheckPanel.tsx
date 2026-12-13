import { useEffect, useState } from 'react'
import {
  countSnapshot,
  createLocalBackup,
  downloadLocalBackup,
  jsonTypeLabel,
  LOCAL_BACKUP_KEYS,
  type LocalBackupFile,
} from './localBackup'
import {
  readSignedInAccount,
  runMigrationPrecheck,
  type CountCell,
  type MigrationPrecheckReport,
} from './migrationPrecheck'

/**
 * 개발용 백업·이전 사전 검사.
 * 다운로드와 조회만 하고 localStorage와 Supabase에는 쓰지 않는다.
 */
export function MigrationPrecheckPanel() {
  if (!import.meta.env.DEV) return null
  return <MigrationPrecheckBody />
}

function MigrationPrecheckBody() {
  const [backup, setBackup] = useState<LocalBackupFile | null>(null)
  const [downloadedAt, setDownloadedAt] = useState<string | null>(null)
  const [report, setReport] = useState<MigrationPrecheckReport | null>(null)
  const [running, setRunning] = useState(false)
  const [precheckError, setPrecheckError] = useState<string | null>(null)

  const refreshBackup = () => {
    setBackup(createLocalBackup({ id: null, email: null }))
  }

  useEffect(() => {
    refreshBackup()
    let ignore = false
    setRunning(true)
    runMigrationPrecheck()
      .then((next) => {
        if (ignore) return
        setReport(next)
        setBackup(
          createLocalBackup({
            id: next.userId,
            email: next.email,
          }),
        )
        setPrecheckError(null)
      })
      .catch((cause: unknown) => {
        if (ignore) return
        setPrecheckError(cause instanceof Error ? cause.message : '사전 검사를 끝내지 못했습니다.')
      })
      .finally(() => {
        if (!ignore) setRunning(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  const download = async () => {
    const account = await readSignedInAccount()
    const file = createLocalBackup(account)
    downloadLocalBackup(file)
    setBackup(file)
    setDownloadedAt(file.createdAt)
  }

  return (
    <>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm">
        <h2 className="text-lg font-bold text-ink">로컬 데이터 백업</h2>
        <p className="mt-2 leading-relaxed text-muted">
          앱이 쓰는 단어장 키만 JSON 파일로 저장합니다. localStorage는 바꾸지 않고, 로그인 토큰은
          포함하지 않습니다.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">키</th>
                <th className="py-1 pr-3 font-medium">존재</th>
                <th className="py-1 pr-3 font-medium">자료형</th>
                <th className="py-1 font-medium">개수</th>
              </tr>
            </thead>
            <tbody>
              {LOCAL_BACKUP_KEYS.map((key) => {
                const snapshot = backup?.keys[key]
                const count = snapshot ? countSnapshot(key, snapshot) : null
                return (
                  <tr key={key} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-medium text-ink">{key}</td>
                    <td className="py-2 pr-3">{snapshot?.present ? '있음' : '없음'}</td>
                    <td className="py-2 pr-3">
                      {snapshot ? jsonTypeLabel(snapshot.jsonType) : '확인 중'}
                    </td>
                    <td className="py-2">{count === null ? '확인 불가' : count}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={() => void download()}
          className="mt-4 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white"
        >
          백업 파일 다운로드
        </button>
        {downloadedAt && (
          <p className="mt-2 text-muted">백업 파일을 저장했습니다. 생성 시각 {downloadedAt}</p>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">이전 사전 검사</h2>
          <button
            type="button"
            onClick={() => {
              setRunning(true)
              runMigrationPrecheck()
                .then((next) => {
                  setReport(next)
                  setBackup(createLocalBackup({ id: next.userId, email: next.email }))
                  setPrecheckError(null)
                })
                .catch((cause: unknown) => {
                  setPrecheckError(
                    cause instanceof Error ? cause.message : '사전 검사를 끝내지 못했습니다.',
                  )
                })
                .finally(() => setRunning(false))
            }}
            disabled={running}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60"
          >
            {running ? '검사 중' : '다시 검사'}
          </button>
        </div>
        {precheckError && <p className="mt-3 text-red-700">{precheckError}</p>}
        {report && <PrecheckResult report={report} />}
      </section>
    </>
  )
}

function PrecheckResult({ report }: { report: MigrationPrecheckReport }) {
  const errors = report.findings.filter((finding) => finding.level === 'error')
  const warnings = report.findings.filter((finding) => finding.level === 'warning')

  return (
    <div className="mt-4 space-y-5">
      <div
        className={[
          'rounded-xl px-3 py-3',
          report.ready ? 'bg-brand-50 text-brand-800' : 'bg-red-50 text-red-800',
        ].join(' ')}
      >
        <p className="font-bold">{report.ready ? '이전 가능' : '이전 중단'}</p>
        <p className="mt-1">
          {report.ready
            ? '사전 조건을 모두 충족했습니다. 데이터는 옮기지 않았습니다.'
            : '조건을 충족하지 않아 이전을 시작하지 않습니다.'}
        </p>
        {report.ready && report.idRows.some((row) => !row.uuid) && (
          <p className="mt-1">
            ID 컬럼이 uuid이므로 이후 이전을 실행할 때는 로컬 ID를 유지한 채 대응표가 필요합니다.
            대응표는 만들지 않았습니다.
          </p>
        )}
        {report.blockedReasons.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {report.blockedReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
      </div>

      <dl className="space-y-2">
        <InfoRow label="이메일" value={report.email ?? '없음'} />
        <InfoRow label="userId" value={report.userId ?? '없음'} />
        <InfoRow label="세션" value={report.sessionOk ? '정상' : '없음'} />
        <InfoRow label="계정 확인" value={report.accountOk ? '완료' : '미완료'} />
      </dl>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 pr-3 font-medium">항목</th>
              <th className="py-1 pr-3 font-medium">localStorage</th>
              <th className="py-1 font-medium">서버</th>
            </tr>
          </thead>
          <tbody>
            {report.comparison.map((row) => (
              <tr key={row.label} className="border-t border-slate-100">
                <td className="py-2 pr-3">{row.label}</td>
                <td className="py-2 pr-3">
                  <CountValue cell={row.local} />
                </td>
                <td className="py-2">
                  <CountValue cell={row.server} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="font-bold text-ink">무결성 검사</h3>
        <p className="mt-1 text-muted">오류 {errors.length}건 · 경고 {warnings.length}건</p>
        {report.findings.length === 0 ? (
          <p className="mt-2">오류와 경고가 없습니다.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {report.findings.map((finding) => (
              <li
                key={`${finding.level}-${finding.message}`}
                className={[
                  'rounded-xl px-3 py-2',
                  finding.level === 'error'
                    ? 'bg-red-50 text-red-800'
                    : 'bg-amber-50 text-amber-900',
                ].join(' ')}
              >
                <span className="font-semibold">
                  {finding.level === 'error' ? '오류' : '경고'}
                </span>
                <span className="mt-1 block break-words">{finding.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="font-bold text-ink">컬럼 타입과 제약조건</h3>
        <p className="mt-1 break-words text-muted">{report.schemaMessage}</p>
        {report.columns.length > 0 && (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-2 font-medium">테이블</th>
                  <th className="py-1 pr-2 font-medium">컬럼</th>
                  <th className="py-1 pr-2 font-medium">타입</th>
                  <th className="py-1 pr-2 font-medium">format</th>
                  <th className="py-1 pr-2 font-medium">NULL</th>
                  <th className="py-1 font-medium">제약</th>
                </tr>
              </thead>
              <tbody>
                {report.columns.map((column) => (
                  <tr
                    key={`${column.table}.${column.column}`}
                    className="border-t border-slate-100"
                  >
                    <td className="py-1.5 pr-2">{column.table}</td>
                    <td className="py-1.5 pr-2">{column.column}</td>
                    <td className="py-1.5 pr-2">{column.type}</td>
                    <td className="py-1.5 pr-2">{column.format}</td>
                    <td className="py-1.5 pr-2">{column.nullability}</td>
                    <td className="py-1.5">{column.constraints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h3 className="font-bold text-ink">ID 변환 계획</h3>
        <p className="mt-1 leading-relaxed text-muted">{report.idPlan}</p>
        {report.idRows.length > 0 && (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-3 font-medium">구분</th>
                  <th className="py-1 pr-3 font-medium">로컬 ID</th>
                  <th className="py-1 font-medium">UUID</th>
                </tr>
              </thead>
              <tbody>
                {report.idRows.map((row) => (
                  <tr key={`${row.kind}-${row.localId}`} className="border-t border-slate-100">
                    <td className="py-2 pr-3">{row.kind}</td>
                    <td className="py-2 pr-3">{row.localId}</td>
                    <td className="py-2">{row.uuid ? '예' : '아님'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="break-all text-right font-semibold text-ink">{value}</dd>
    </div>
  )
}

function CountValue({ cell }: { cell: CountCell }) {
  if (cell.state === 'error') {
    return <span className="text-red-700">오류: {cell.detail}</span>
  }
  return <span>{cell.count}</span>
}

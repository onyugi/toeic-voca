import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Vite 환경변수에서 필수 값을 읽는다.
 * 값이 없으면 앱이 잘못된 키로 접속하지 않도록 즉시 중단한다.
 */
function readRequiredEnv(
  name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY',
): string {
  const value = import.meta.env[name]

  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `${name} 환경변수가 없습니다. 프로젝트 루트의 .env.local에 ${name}을 설정한 뒤 개발 서버를 다시 시작하세요.`,
    )
  }

  return value
}

/**
 * supabase-js는 프로젝트 루트 주소만 받는다.
 * URL에 /rest/v1 이 붙어 있으면 Auth 경로가 잘못 붙는다.
 */
function normalizeSupabaseUrl(url: string): string {
  return new URL(url).origin
}

export const supabaseUrl = normalizeSupabaseUrl(readRequiredEnv('VITE_SUPABASE_URL'))
export const supabasePublishableKey = readRequiredEnv('VITE_SUPABASE_PUBLISHABLE_KEY')

/** 브라우저에서 사용하는 Supabase 클라이언트. Publishable Key만 사용한다. */
export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey,
)

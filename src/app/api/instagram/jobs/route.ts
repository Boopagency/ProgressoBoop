import { after } from "next/server"

import { instagramJobsSecret } from "@/features/instagram/config"
import { sameText } from "@/features/instagram/logic"
import { collectMetrics } from "@/features/instagram/metrics-job"
import { publishDue } from "@/features/instagram/publish-job"
import { createClient, type SupabaseServerClient } from "@/lib/supabase/server"

/**
 * Jobs do Instagram, chamados só pelo banco (pg_cron → pg_net; veja a
 * migration instagram_accounts). Vem sem sessão: vale o segredo compartilhado
 * (INSTAGRAM_JOBS_SECRET aqui, `instagram_jobs_secret` no Vault), que as
 * funções do banco conferem de novo. Responde na hora e trabalha depois
 * (`after`), para o pg_net não esperar.
 *
 * `refresh_tokens` (todo dia) marca as contas com o acesso vencido;
 * `publish_due` (a cada 5 minutos) publica os posts que venceram
 * (publish-job.ts); `collect_metrics` (de hora em hora) lê as métricas dos
 * posts publicados (metrics-job.ts).
 */

export const maxDuration = 60

const JOBS = ["refresh_tokens", "publish_due", "collect_metrics"] as const
type Job = (typeof JOBS)[number]

/**
 * O token do login unificado não vence (o padrão da configuração) e, quando
 * vence, a Meta só renova com a permissão business_management, que não
 * pedimos: a pessoa reconecta. `instagram_tokens_to_refresh` marca os vencidos.
 */
async function markExpired(supabase: SupabaseServerClient, secret: string) {
  const { error } = await supabase.rpc("instagram_tokens_to_refresh", { p_secret: secret })
  if (error) console.error(`[instagram] acessos vencidos: ${error.message}`)
}

export async function POST(request: Request) {
  const secret = instagramJobsSecret()
  if (!secret) return Response.json({ error: "Jobs do Instagram não configurados." }, { status: 503 })

  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? ""
  if (!sameText(given, secret)) return Response.json({ error: "Não autorizado." }, { status: 401 })

  const body: unknown = await request.json().catch(() => null)
  const job = body && typeof body === "object" ? (body as { job?: unknown }).job : null
  if (!JOBS.includes(job as Job)) return Response.json({ error: "Job desconhecido." }, { status: 400 })

  // Folga para gravar o resultado antes do limite da função.
  const deadline = Date.now() + (maxDuration - 10) * 1000
  const supabase = await createClient()
  after(() =>
    job === "publish_due"
      ? publishDue(supabase, secret, deadline)
      : job === "collect_metrics"
        ? collectMetrics(supabase, secret, deadline)
        : markExpired(supabase, secret)
  )

  return Response.json({ accepted: job }, { status: 202, headers: { "Cache-Control": "no-store" } })
}

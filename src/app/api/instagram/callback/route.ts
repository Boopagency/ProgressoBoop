import { NextResponse, type NextRequest } from "next/server"

import { getSessionUser } from "@/features/auth/session"
import { instagramApp } from "@/features/instagram/config"
import {
  CALLBACK_PATH,
  pickAccount,
  returnPath,
  sameText,
  STATE_COOKIE,
  stateKey,
  verifyState,
  type ConnectNotice,
} from "@/features/instagram/logic"
import { accountDetails, exchangeCode, sharedAccounts, tokenInfo } from "@/features/instagram/meta"
import { getPortalUser } from "@/features/portal/session"
import { createClient } from "@/lib/supabase/server"
import { isUuid } from "@/lib/utils"

/**
 * Volta do OAuth do Instagram. Confere o `state` (assinatura, validade, o
 * nonce do cookie deste navegador) e que quem voltou é quem começou e ainda é
 * da equipe ou do cliente. Troca o código pelo token, lê as permissões, a
 * validade e as contas liberadas, escolhe a deste cliente e grava pelo banco
 * (`save_instagram_account`, com a sessão). O token não vai para o navegador
 * nem para log.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const team = await getSessionUser()
  const portal = team ? null : await getPortalUser()

  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url))
    response.cookies.set(STATE_COOKIE, "", { path: "/api/instagram", maxAge: 0 })
    response.headers.set("Cache-Control", "no-store")
    return response
  }
  const fallback = () => finish(team ? "/clientes" : portal ? "/portal/feed" : "/login")

  const app = instagramApp()
  if (!app) return fallback()

  const check = verifyState(params.get("state") ?? "", stateKey(app.appSecret), Date.now())
  if (!check.ok && check.reason !== "expired") return fallback()
  const payload = check.payload
  if (!isUuid(payload.clientId)) return fallback()
  const back = (notice: ConnectNotice) => finish(returnPath(payload.origin, payload.clientId, notice))

  const nonce = request.cookies.get(STATE_COOKIE)?.value ?? ""
  if (!check.ok || !sameText(nonce, payload.nonce)) return back("expirou")

  const userId = team?.id ?? portal?.id
  const allowed = team
    ? payload.origin === "admin"
    : payload.origin === "portal" && Boolean(portal?.clients.some((client) => client.id === payload.clientId))
  if (!userId || userId !== payload.userId || !allowed) return back("sem-acesso")

  if (params.get("error")) return back("cancelado")
  const code = params.get("code")
  if (!code) {
    console.error(`[instagram] volta sem código: ${(params.get("error_message") ?? "sem motivo").slice(0, 300)}`)
    return back("erro")
  }

  const exchanged = await exchangeCode({
    appId: app.appId,
    appSecret: app.appSecret,
    redirectUri: `${request.nextUrl.origin}${CALLBACK_PATH}`,
    code,
  })
  if (!exchanged.ok) {
    console.error(`[instagram] troca do código: ${exchanged.error}`)
    return back("erro")
  }
  const token = exchanged.value

  const supabase = await createClient()
  const [info, accounts, handle] = await Promise.all([
    tokenInfo({ appId: app.appId, appSecret: app.appSecret, token }),
    sharedAccounts(token),
    team
      ? supabase.from("clients").select("instagram_handle").eq("id", payload.clientId).maybeSingle()
      : supabase.rpc("portal_client_profile", { target_client: payload.clientId }).maybeSingle(),
  ])
  if (!info.ok) {
    console.error(`[instagram] validade do token: ${info.error}`)
    return back("erro")
  }
  if (!accounts.ok) {
    console.error(`[instagram] contas liberadas: ${accounts.error}`)
    return back("erro")
  }
  if (handle.error) console.error(`[instagram] @ do cliente: ${handle.error.message}`)

  const account = pickAccount(accounts.value, handle.data?.instagram_handle ?? null)
  if (typeof account === "string") return back(account)

  // Nome e foto são só detalhe: sem eles, o cartão mostra o @ e a inicial.
  const details = await accountDetails(account.id, token)
  if (!details.ok) console.error(`[instagram] nome e foto: ${details.error}`)

  const { error } = await supabase.rpc("save_instagram_account", {
    p_client_id: payload.clientId,
    p_external_user_id: account.id,
    p_app_user_id: info.value.userId ?? "",
    p_username: account.username,
    p_display_name: details.ok ? (details.value.name ?? "") : "",
    p_profile_picture_url: details.ok ? (details.value.pictureUrl ?? "") : "",
    // A Meta só libera conta profissional e não diz aqui se é Empresa ou Criador; a tela não mostra o tipo.
    p_account_type: "business",
    p_permissions: info.value.permissions,
    p_access_token: token,
    p_expires_in: info.value.expiresIn,
  })
  if (error) {
    console.error(`[instagram] gravar: ${error.code ?? "?"}: ${error.message}`)
    if (error.code === "42501") return back("sem-acesso")
    return back("erro")
  }

  return back("conectado")
}

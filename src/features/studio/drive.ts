import "server-only"

/*
 * Google Drive do Studio, só no servidor: cada vídeo pronto vai para
 * "Boop Studio/<cliente>" no Drive da conta que autorizou. A autorização é um
 * token de atualização (OAuth, escopo drive.file: o app só vê as pastas e os
 * arquivos que ele mesmo criou) nas variáveis da Vercel:
 * GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET e
 * GOOGLE_DRIVE_REFRESH_TOKEN. GOOGLE_DRIVE_FOLDER_ID (opcional) troca a pasta
 * raiz por uma que o app criou. Sem elas, os vídeos ficam só na galeria.
 */

const ROOT_NAME = "Boop Studio"
const FOLDER = "application/vnd.google-apps.folder"

function credentials() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim()
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim()
  return clientId && clientSecret && refreshToken ? { clientId, clientSecret, refreshToken } : null
}

export function driveReady(): boolean {
  return credentials() !== null
}

let cached: { token: string; until: number } | null = null

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token
  const creds = credentials()
  if (!creds) throw new Error("O Google Drive não está configurado.")
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  })
  const json = (await response.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string }
  if (!response.ok || !json.access_token) {
    console.error(`[drive] token ${response.status}: ${json.error ?? ""}`)
    throw new Error("O Google recusou a autorização do Drive. Gere o token de novo.")
  }
  cached = { token: json.access_token, until: Date.now() + ((json.expires_in ?? 3600) - 120) * 1000 }
  return json.access_token
}

async function drive(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`https://www.googleapis.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...init.headers },
    cache: "no-store",
  })
  if (!response.ok) {
    console.error(`[drive] ${response.status} ${path.split("?")[0]}: ${(await response.text()).slice(0, 300)}`)
    throw new Error("O Google Drive recusou o envio.")
  }
  return response
}

/** A pasta com esse nome dentro de `parent` (cria se não houver). */
async function folder(name: string, parent: string): Promise<string> {
  const q = `name = '${name.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}' and mimeType = '${FOLDER}' and '${parent}' in parents and trashed = false`
  const found = (await (await drive(`/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1`)).json()) as { files?: { id: string }[] }
  if (found.files?.[0]) return found.files[0].id
  const created = (await (
    await drive("/drive/v3/files?fields=id", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }),
    })
  ).json()) as { id: string }
  return created.id
}

/**
 * Baixa o vídeo pronto e envia para "Boop Studio/<pasta>". ponytail: o vídeo
 * passa inteiro pela memória (até ~100 MB); para arquivos maiores, enviar em
 * partes pelo envio retomável.
 */
export async function saveVideoToDrive(input: { url: string; name: string; folderName: string }): Promise<{ id: string; link: string }> {
  const source = await fetch(input.url, { cache: "no-store" })
  if (!source.ok) throw new Error("Não foi possível baixar o vídeo da Higgsfield.")
  const video = await source.blob()

  const root = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || (await folder(ROOT_NAME, "root"))
  const parent = await folder(input.folderName, root)

  const session = await drive("/upload/drive/v3/files?uploadType=resumable&fields=id,webViewLink", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4" },
    body: JSON.stringify({ name: input.name, parents: [parent] }),
  })
  const location = session.headers.get("location")
  if (!location) throw new Error("O Google Drive não abriu o envio.")
  const uploaded = await fetch(location, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: video, cache: "no-store" })
  if (!uploaded.ok) {
    console.error(`[drive] envio ${uploaded.status}: ${(await uploaded.text()).slice(0, 300)}`)
    throw new Error("O Google Drive recusou o vídeo.")
  }
  const file = (await uploaded.json()) as { id: string; webViewLink?: string }
  return { id: file.id, link: file.webViewLink ?? `https://drive.google.com/file/d/${file.id}/view` }
}

import {
  Bell,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderKanban,
  HeartHandshake,
  House,
  LayoutGrid,
  MessagesSquare,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react"

/*
 * Menu lateral do portal, no padrão do admin (`components/layout/nav-items.ts`).
 * Comunicação e Notificações levam o contador (não lidas e avisos não lidos).
 * No celular, o menu de baixo (`portal-tab-bar.tsx`) usa as mesmas seções.
 */

export interface PortalNavItem {
  title: string
  href: string
  icon: LucideIcon
  /** Contador ao lado do item. */
  badge?: "messages" | "notifications"
}

export const PORTAL_NAV: PortalNavItem[] = [
  { title: "Início", href: "/portal", icon: House },
  { title: "Estratégia", href: "/portal/estrategia", icon: Workflow },
  { title: "Calendário", href: "/portal/calendario", icon: CalendarDays },
  { title: "Feed", href: "/portal/feed", icon: LayoutGrid },
  { title: "Projetos", href: "/portal/projetos", icon: FolderKanban },
  { title: "Documentos", href: "/portal/documentos", icon: FileText },
  { title: "Financeiro", href: "/portal/financeiro", icon: Wallet },
  { title: "Comunicação", href: "/portal/comunicacao", icon: MessagesSquare, badge: "messages" },
  { title: "Notificações", href: "/portal/notificacoes", icon: Bell, badge: "notifications" },
  { title: "Indicar", href: "/portal/indicar", icon: HeartHandshake },
]

/** Briefing de onboarding: com ele liberado e não enviado, é o único item do menu. */
export const PORTAL_BRIEFING_NAV: PortalNavItem = { title: "Briefing", href: "/portal/briefing", icon: ClipboardList }

/** Itens do menu do cliente escolhido: só o Briefing enquanto ele estiver pendente. */
export function portalNavFor(client: { briefingLocked?: boolean } | null): PortalNavItem[] {
  return client?.briefingLocked ? [PORTAL_BRIEFING_NAV] : PORTAL_NAV
}

/** No menu de baixo do celular, Calendário e Feed ficam juntos em "Conteúdo". */
export const PORTAL_CONTENT_HREFS = ["/portal/calendario", "/portal/feed"]

/**
 * Item do menu da tela atual. O post aberto conta como Início (de onde o
 * cliente costuma chegar a ele); o projeto aberto, como Projetos.
 */
export function portalSectionOf(pathname: string): PortalNavItem | null {
  if (pathname === "/portal" || pathname.startsWith("/portal/posts/")) return PORTAL_NAV[0] ?? null
  if (pathname === PORTAL_BRIEFING_NAV.href || pathname.startsWith(`${PORTAL_BRIEFING_NAV.href}/`)) return PORTAL_BRIEFING_NAV
  return (
    PORTAL_NAV.find((item) => item.href !== "/portal" && (pathname === item.href || pathname.startsWith(`${item.href}/`))) ??
    null
  )
}

/** Página de dentro (post ou projeto aberto): no topo, a seção vira o "voltar". */
export function isPortalDetail(pathname: string): boolean {
  return pathname.startsWith("/portal/posts/") || pathname.startsWith("/portal/projetos/")
}

import {
  BookOpen,
  Building2,
  CalendarDays,
  Clapperboard,
  ChartColumn,
  ClipboardList,
  FileChartColumn,
  FolderKanban,
  Gavel,
  Handshake,
  ListTodo,
  Megaphone,
  MessagesSquare,
  Presentation,
  Repeat,
  Route,
  Sparkles,
  Sun,
  Target,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  title: string
  href: string
  icon: LucideIcon
}

export interface NavGroup {
  /** Rótulo do grupo no menu lateral (o primeiro grupo não tem). */
  label: string | null
  items: NavItem[]
}

/** Menu lateral: o dia a dia primeiro, depois clientes (e o funil) e a gestão da Boop. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: null,
    items: [
      { title: "Hoje", href: "/hoje", icon: Sun },
      { title: "Tarefas", href: "/tarefas", icon: ListTodo },
      { title: "Projetos", href: "/projetos", icon: FolderKanban },
      { title: "Calendário", href: "/calendario", icon: CalendarDays },
      { title: "Reuniões", href: "/reunioes", icon: Presentation },
    ],
  },
  {
    label: "Relacionamento",
    items: [
      { title: "Comercial", href: "/comercial", icon: Handshake },
      { title: "Onboarding", href: "/onboarding", icon: Route },
      { title: "Briefing", href: "/briefing", icon: ClipboardList },
      { title: "Estratégia", href: "/estrategia", icon: Workflow },
      { title: "Conteúdo", href: "/conteudo", icon: Megaphone },
      { title: "Ongoing", href: "/ongoing", icon: Repeat },
      { title: "Studio", href: "/studio", icon: Clapperboard },
      { title: "Clientes", href: "/clientes", icon: Building2 },
      { title: "Comunicações", href: "/comunicacoes", icon: MessagesSquare },
    ],
  },
  {
    label: "Gestão",
    items: [
      { title: "Indicadores", href: "/indicadores", icon: ChartColumn },
      { title: "Metas", href: "/metas", icon: Target },
      { title: "Financeiro", href: "/financeiro", icon: Wallet },
      { title: "Relatórios", href: "/relatorios", icon: FileChartColumn },
      { title: "Decisões", href: "/decisoes", icon: Gavel },
      { title: "Processos", href: "/processos", icon: BookOpen },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

/**
 * Os mais usados, que ficam à vista no trilho do computador. O resto do menu
 * continua igual, só que dentro do "Mais" (nada some, só fica guardado).
 */
const RAIL_HREFS = [
  "/hoje",
  "/tarefas",
  "/onboarding",
  "/briefing",
  "/estrategia",
  "/conteudo",
  "/ongoing",
  "/studio",
  "/clientes",
  "/calendario",
  "/comunicacoes",
]
export const RAIL_ITEMS: NavItem[] = RAIL_HREFS.map((href) => NAV_ITEMS.find((item) => item.href === href)!)
export const MORE_GROUPS: NavGroup[] = NAV_GROUPS.map((group) => ({
  ...group,
  items: group.items.filter((item) => !RAIL_HREFS.includes(item.href)),
})).filter((group) => group.items.length > 0)

/** IA no rodapé do menu: abre o painel para conectar o Boop Admin no Claude (não é uma tela). */
export const CLAUDE_NAV_ITEM = { title: "Claude", icon: Sparkles } as const

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

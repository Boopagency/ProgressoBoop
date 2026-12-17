"use client"

import { ChevronLeft, Plus } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { isActivePath, NAV_ITEMS } from "@/components/layout/nav-items"
import { TOPBAR_CLASS, TOPBAR_SECTION_CLASS } from "@/components/layout/shell-classes"
import type { NotificationFeed } from "@/features/notifications/logic"
import { NotificationBell } from "@/features/notifications/notification-bell"
import { SearchButton } from "@/features/search/command-palette"
import { useNewTask } from "@/features/tasks/new-task-dialog"
import { PersonAvatar } from "@/features/workspace/person-avatar"
import { useWorkspace } from "@/features/workspace/workspace-provider"

/** Seções cujas sub-rotas são abas da mesma tela, não páginas de detalhe. */
const TABBED_SECTIONS = new Set(["/financeiro"])

/**
 * Topo da área logada: a seção atual (ou o "voltar" para ela, nas páginas de
 * dentro), a busca, o sino e a pílula escura da equipe com o "+" de nova
 * tarefa. No celular, o menu fica embaixo (`AppTabBar`). Sem `notifications`
 * (vitrine), o sino não aparece; `activeHref` também é da vitrine.
 */
export function AppTopbar({ notifications, activeHref }: { notifications?: NotificationFeed; activeHref?: string }) {
  const routePath = usePathname()
  const pathname = activeHref ?? routePath
  const current = NAV_ITEMS.find((item) => isActivePath(pathname, item.href))
  const isDetail = current ? pathname !== current.href && !TABBED_SECTIONS.has(current.href) : false

  return (
    <header className={TOPBAR_CLASS}>
      {current ? (
        isDetail ? (
          // Numa página de detalhe (cliente, projeto, reunião…), a seção vira o
          // "voltar": a página não repete o link acima do título.
          <Link
            href={current.href}
            className="-ml-1 flex items-center gap-1 rounded-full px-1 py-0.5 text-[13px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 max-md:h-11 max-md:pr-3 md:ml-0 md:h-11 md:rounded-2xl md:border md:border-glass-edge md:bg-card md:px-3.5 md:shadow-[inset_0_1px_0_var(--glass-highlight)]"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            {current.title}
          </Link>
        ) : (
          <span className={TOPBAR_SECTION_CLASS}>
            <current.icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {current.title}
          </span>
        )
      ) : null}
      <SearchButton className="ml-auto" />
      {notifications ? <NotificationBell initial={notifications} /> : null}
      <TeamPill />
    </header>
  )
}

/** Pílula escura da equipe (as fotos de quem está no Boop) com o "+" de nova tarefa. Só no computador. */
function TeamPill() {
  const { profiles } = useWorkspace()
  const { openNewTask } = useNewTask()
  const shown = profiles.slice(0, 3)

  return (
    <div className="ml-1 hidden h-11 items-center gap-2.5 rounded-full bg-brand-navy pr-1.5 pl-1.5 text-primary-foreground shadow-float md:flex">
      <div className="flex -space-x-2">
        {shown.map((profile, index) => (
          // Fundo sólido atrás da foto: as cores das iniciais são translúcidas e uma vazaria na outra.
          <span key={profile.id} className="rounded-full bg-card-solid ring-2 ring-brand-navy">
            <PersonAvatar name={profile.full_name} avatarUrl={profile.avatar_url} colorIndex={index} className="size-8" />
          </span>
        ))}
      </div>
      <span className="grid pr-1 leading-tight">
        <span className="text-[12.5px] font-medium">Equipe</span>
        <span className="text-[11px] opacity-60">
          {profiles.length} {profiles.length === 1 ? "pessoa" : "pessoas"}
        </span>
      </span>
      <button
        type="button"
        onClick={() => openNewTask()}
        aria-label="Nova tarefa"
        title="Nova tarefa (N)"
        className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 outline-none transition-colors hover:bg-primary-foreground/25 focus-visible:ring-2 focus-visible:ring-glow"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

"use client"

import { LayoutGrid, LogOut, UserRound } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useTransition, type ReactNode } from "react"

import { BoopMark } from "@/components/layout/boop-mark"
import { CLAUDE_NAV_ITEM, isActivePath, MORE_GROUPS, RAIL_ITEMS, type NavItem } from "@/components/layout/nav-items"
import { ThemeMenuItems } from "@/components/layout/theme-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AccountDialog } from "@/features/account/account-dialog"
import { signOut } from "@/features/auth/actions"
import { useUnread } from "@/features/channels/unread-provider"
import { ClaudePanel } from "@/features/mcp/claude-panel"
import { forgetThisDevice } from "@/features/push/browser"
import { PersonAvatar } from "@/features/workspace/person-avatar"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { cn } from "@/lib/utils"

/** Botão quadrado do trilho; o ativo é a pílula azul elétrica que brilha. */
const RAIL_BUTTON =
  "relative flex size-11 shrink-0 items-center [@media(max-height:820px)]:size-9 justify-center rounded-2xl text-sidebar-foreground outline-none transition-[background-color,color,box-shadow] duration-150 hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-glow data-[state=open]:bg-sidebar-accent [&>svg]:size-[19px]"

const COUNT_BADGE =
  "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] leading-none font-semibold text-brand-navy tabular-nums ring-2 ring-card-solid"

/** Dica com o nome, à direita do ícone. */
function RailTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * Menu do computador: um trilho estreito de ícones dentro da moldura, como
 * nas referências. No alto, a marca e a pessoa (conta, tema e "Sair"); no
 * meio, só as telas mais usadas e o "Mais", que abre o resto do menu em
 * blocos; embaixo, o Claude. No celular, o menu fica embaixo (`AppTabBar`).
 * `activeHref` serve à vitrine, que não está na rota da tela.
 */
export function AppRail({ activeHref }: { activeHref?: string }) {
  const routePath = usePathname()
  const pathname = activeHref ?? routePath
  const { unread, pending } = useUnread()
  const { savedViews } = useWorkspace()
  const [moreOpen, setMoreOpen] = useState(false)
  const [claudeOpen, setClaudeOpen] = useState(false)
  const inMore = MORE_GROUPS.some((group) => group.items.some((item) => isActivePath(pathname, item.href)))

  function countFor(item: NavItem): { count: number; label: string } {
    if (item.href === "/comunicacoes") return { count: unread, label: `${unread} ${unread === 1 ? "mensagem não lida" : "mensagens não lidas"}` }
    if (item.href === "/hoje") return { count: pending, label: `${pending} ${pending === 1 ? "pedido de ajuste pendente" : "pedidos de ajuste pendentes"}` }
    return { count: 0, label: "" }
  }

  return (
    <>
      <nav
        aria-label="Menu"
        className="m-2.5 mr-0 hidden w-[68px] shrink-0 flex-col items-center gap-2 rounded-[1.6rem] border bg-card py-3 md:flex"
      >
        <RailTip label="Boop Admin · Hoje">
          <Link
            href="/hoje"
            className="flex size-11 items-center justify-center rounded-full bg-brand-navy shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <BoopMark className="w-6" />
            <span className="sr-only">Boop Admin</span>
          </Link>
        </RailTip>
        <RailUser />

        <ul className="flex flex-1 flex-col items-center justify-center gap-1.5 [@media(max-height:820px)]:gap-0.5">
          {RAIL_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href)
            const { count, label } = countFor(item)
            return (
              <li key={item.href}>
                <RailTip label={item.title}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} data-active={active} className={RAIL_BUTTON}>
                    <item.icon aria-hidden="true" />
                    <span className="sr-only">
                      {item.title}
                      {count > 0 ? `, ${label}` : ""}
                    </span>
                    {count > 0 ? (
                      <span aria-hidden="true" className={COUNT_BADGE}>
                        {count > 99 ? "99+" : count}
                      </span>
                    ) : null}
                  </Link>
                </RailTip>
              </li>
            )
          })}
          <li aria-hidden="true" className="my-1 h-px w-6 bg-border" />
          <li>
            <Popover open={moreOpen} onOpenChange={setMoreOpen}>
              <RailTip label="Mais">
                <PopoverTrigger data-active={inMore && !moreOpen} className={RAIL_BUTTON}>
                  <LayoutGrid aria-hidden="true" />
                  <span className="sr-only">Mais telas</span>
                </PopoverTrigger>
              </RailTip>
              <PopoverContent side="right" align="center" sideOffset={14} className="w-[352px] rounded-[1.6rem] p-2.5">
                <div className="space-y-3">
                  {MORE_GROUPS.map((group) => (
                    <section key={group.label ?? "rotina"}>
                      <p className="px-1.5 pb-1.5 eyebrow text-subtle-foreground">{group.label ?? "Rotina"}</p>
                      <ul className="grid grid-cols-3 gap-1.5">
                        {group.items.map((item) => {
                          const active = isActivePath(pathname, item.href)
                          return (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                onClick={() => setMoreOpen(false)}
                                className={cn(
                                  "flex h-[76px] flex-col items-center justify-center gap-2 rounded-2xl border bg-card px-1 text-center text-[12.5px] font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50",
                                  active && "border-glow/50 text-brand-ink"
                                )}
                              >
                                <item.icon className={cn("size-[19px] text-muted-foreground", active && "text-brand-ink")} aria-hidden="true" />
                                <span className="w-full truncate">{item.title}</span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                  {savedViews.length > 0 ? (
                    <section>
                      <p className="px-1.5 pb-1.5 eyebrow text-subtle-foreground">Visões de tarefas</p>
                      <ul className="flex flex-wrap gap-1.5 px-0.5">
                        {savedViews.slice(0, 8).map((view) => (
                          <li key={view.id}>
                            <Link
                              href={view.query ? `/tarefas?${view.query}` : "/tarefas"}
                              onClick={() => setMoreOpen(false)}
                              className="inline-flex h-8 max-w-[200px] items-center rounded-full border bg-card px-3 text-[12.5px] text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              <span className="truncate">{view.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </div>
              </PopoverContent>
            </Popover>
          </li>
        </ul>

        <RailTip label={CLAUDE_NAV_ITEM.title}>
          <button type="button" onClick={() => setClaudeOpen(true)} className={RAIL_BUTTON}>
            <CLAUDE_NAV_ITEM.icon aria-hidden="true" />
            <span className="sr-only">{CLAUDE_NAV_ITEM.title}</span>
          </button>
        </RailTip>
      </nav>
      <ClaudePanel open={claudeOpen} onOpenChange={setClaudeOpen} />
    </>
  )
}

/** A pessoa logada: a foto abre Minha conta, o tema e "Sair". */
function RailUser() {
  const { currentUser, profiles } = useWorkspace()
  const [isSigningOut, startSignOut] = useTransition()
  const [accountOpen, setAccountOpen] = useState(false)
  const colorIndex = profiles.findIndex((profile) => profile.id === currentUser.id)

  return (
    <>
      <DropdownMenu>
        <RailTip label={currentUser.full_name}>
          <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <PersonAvatar name={currentUser.full_name} avatarUrl={currentUser.avatar_url} colorIndex={colorIndex} className="size-9" />
            <span className="sr-only">Sua conta</span>
          </DropdownMenuTrigger>
        </RailTip>
        <DropdownMenuContent side="right" align="start" sideOffset={12} className="min-w-60">
          <DropdownMenuLabel className="grid font-normal leading-tight">
            <span className="truncate text-[13px] font-medium">{currentUser.full_name}</span>
            <span className="truncate text-xs text-muted-foreground">{currentUser.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setAccountOpen(true)}>
            <UserRound />
            Minha conta
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <ThemeMenuItems />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={isSigningOut}
            onSelect={() =>
              startSignOut(async () => {
                await forgetThisDevice()
                await signOut()
              })
            }
          >
            <LogOut />
            {isSigningOut ? "Saindo…" : "Sair"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AccountDialog
        open={accountOpen}
        onOpenChange={setAccountOpen}
        user={{ name: currentUser.full_name, email: currentUser.email, avatarUrl: currentUser.avatar_url }}
        colorIndex={colorIndex}
      />
    </>
  )
}

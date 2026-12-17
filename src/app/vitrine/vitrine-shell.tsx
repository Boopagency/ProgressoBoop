"use client"

import { Menu } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { AppRail } from "@/components/layout/app-rail"
import { AppTopbar } from "@/components/layout/app-topbar"
import { BoopMark } from "@/components/layout/boop-mark"
import { NAV_ITEMS } from "@/components/layout/nav-items"
import {
  ADMIN_FRAME_CLASS,
  ADMIN_MAIN_CLASS,
  ADMIN_SCROLL_CLASS,
  NAV_ITEM_CLASS,
  TOPBAR_CLASS,
  TOPBAR_SECTION_CLASS,
  TOPBAR_TRIGGER_CLASS,
} from "@/components/layout/shell-classes"
import { TabBar, TabBarItem } from "@/components/layout/tab-bar"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { PORTAL_BRIEFING_NAV, PORTAL_NAV } from "@/features/portal/portal-nav"
import { CommandPaletteProvider } from "@/features/search/command-palette"

/*
 * Casca da vitrine: a mesma moldura, menu, topo e menu de baixo do admin e do
 * portal, com as mesmas classes (`shell-classes.ts`), mas sem os provedores
 * que consultam o servidor (não lidas, sino, alertas do portal). Só para ver
 * o visual com dados de exemplo.
 */
export function VitrineShell({
  area,
  active,
  children,
  briefingOnly = false,
  clientName = "Café Aurora",
}: {
  area: "admin" | "portal"
  active: string
  children: ReactNode
  /** Portal com o briefing pendente: o menu só tem o Briefing. */
  briefingOnly?: boolean
  /** Cliente mostrado no portal. */
  clientName?: string
}) {
  const portalItems = briefingOnly ? [PORTAL_BRIEFING_NAV] : PORTAL_NAV
  const tabs =
    area === "admin"
      ? NAV_ITEMS.filter((item) => ["/hoje", "/tarefas", "/conteudo", "/comunicacoes"].includes(item.href))
      : briefingOnly
        ? portalItems
        : PORTAL_NAV.filter((item) => ["/portal", "/portal/calendario", "/portal/comunicacao", "/portal/notificacoes"].includes(item.href))
  const tabBar = (
    <TabBar label="Menu">
      {tabs.map((item) => (
        <TabBarItem key={item.href} href="#" title={item.href === "/portal/calendario" ? "Conteúdo" : item.title} icon={item.icon} active={item.href === active} count={item.href === "/comunicacoes" || item.href === "/portal/comunicacao" ? 2 : 0} />
      ))}
      <TabBarItem title="Mais" icon={Menu} />
    </TabBar>
  )

  // Admin: a mesma moldura, trilho e topo da área logada (sem o sino, que consulta o servidor).
  if (area === "admin") {
    return (
      <CommandPaletteProvider>
        <div className="flex max-md:[--app-bottom-bar:calc(3.5rem+env(safe-area-inset-bottom))]">
          <div className={ADMIN_FRAME_CLASS}>
            <AppRail activeHref={active} />
            <main className={ADMIN_MAIN_CLASS}>
              <AppTopbar activeHref={active} />
              <div className={ADMIN_SCROLL_CLASS}>{children}</div>
            </main>
          </div>
          {tabBar}
        </div>
      </CommandPaletteProvider>
    )
  }

  const current = portalItems.find((item) => item.href === active)

  return (
    <CommandPaletteProvider>
      <SidebarProvider className="max-md:[--app-bottom-bar:calc(3.5rem+env(safe-area-inset-bottom))]">
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="pt-3">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild className="hover:bg-transparent active:bg-transparent">
                  <Link href="#">
                    <span className="flex size-8 shrink-0 items-center justify-center">
                      <BoopMark className="w-[30px]" />
                    </span>
                    <span className="grid min-w-0 flex-1 text-left leading-tight">
                      <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
                        Boop
                      </span>
                      <span className="truncate text-xs text-muted-foreground">{clientName}</span>
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent className="gap-0">
            {[{ label: null as string | null, items: portalItems }].map((group) => (
              <SidebarGroup key={group.label ?? "principal"} className="py-1.5">
                {group.label ? (
                  <SidebarGroupLabel className="h-7 eyebrow text-[10.5px] text-subtle-foreground">{group.label}</SidebarGroupLabel>
                ) : null}
                <SidebarGroupContent>
                  <SidebarMenu className="gap-0.5">
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton asChild isActive={item.href === active} tooltip={item.title} className={NAV_ITEM_CLASS}>
                          <Link href="#">
                            <item.icon />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="min-w-0 md:h-[calc(100svh-1rem)] md:overflow-hidden">
          <header className={TOPBAR_CLASS}>
            <SidebarTrigger className={TOPBAR_TRIGGER_CLASS} />
            {current ? (
              <span className={TOPBAR_SECTION_CLASS}>
                <current.icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {current.title}
              </span>
            ) : null}
          </header>
          <div className="portal-motion flex-1 max-md:pb-(--app-bottom-bar) md:overflow-y-auto md:[scrollbar-gutter:stable]">
            {children}
          </div>
        </SidebarInset>
        {tabBar}
      </SidebarProvider>
    </CommandPaletteProvider>
  )
}

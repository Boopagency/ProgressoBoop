import type { ReactNode } from "react"

import { AppRail } from "@/components/layout/app-rail"
import { AppTabBar } from "@/components/layout/app-tab-bar"
import { AppTopbar } from "@/components/layout/app-topbar"
import { ADMIN_FRAME_CLASS, ADMIN_MAIN_CLASS, ADMIN_SCROLL_CLASS } from "@/components/layout/shell-classes"
import { requireUser } from "@/features/auth/session"
import { getChannelTotals } from "@/features/channels/queries"
import { UnreadProvider } from "@/features/channels/unread-provider"
import { getNotifications } from "@/features/notifications/queries"
import { PushRefresh } from "@/features/push/push-refresh"
import { CommandPaletteProvider } from "@/features/search/command-palette"
import { NewTaskProvider } from "@/features/tasks/new-task-dialog"
import { getWorkspace } from "@/features/workspace/queries"
import { WorkspaceProvider } from "@/features/workspace/workspace-provider"

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [user, workspace, channelTotals, notifications] = await Promise.all([
    requireUser(),
    getWorkspace(),
    getChannelTotals(),
    getNotifications(),
  ])

  return (
    <WorkspaceProvider workspace={workspace} currentUser={user}>
      <NewTaskProvider>
        <CommandPaletteProvider>
        <UnreadProvider initial={channelTotals}>
        {/* Moldura com o trilho de ícones (computador). No celular, o menu fica embaixo (AppTabBar); --app-bottom-bar é a altura dele. */}
        <div className="flex max-md:[--app-bottom-bar:calc(3.5rem+env(safe-area-inset-bottom))]">
          <div className={ADMIN_FRAME_CLASS}>
            <AppRail />
            <main className={ADMIN_MAIN_CLASS}>
              <AppTopbar notifications={notifications} />
              <div className={ADMIN_SCROLL_CLASS}>{children}</div>
            </main>
          </div>
          <AppTabBar />
          <PushRefresh />
        </div>
        </UnreadProvider>
        </CommandPaletteProvider>
      </NewTaskProvider>
    </WorkspaceProvider>
  )
}

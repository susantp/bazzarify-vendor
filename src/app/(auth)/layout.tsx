import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getSessionUser } from "@/modules/auth/data/auth-service";
import { getSessionToken } from "@/modules/auth/data/lib/auth-lib";
import {
  actionGetPlatformBranding,
  actionGetTenantBranding,
} from "@/modules/auth/domain/branding-actions";
import { getWorkspaceCapabilities } from "@/modules/auth/domain/workspace-capabilities";
import AppProviders from "@/modules/core/components/client/AppProviders";
import { AppSidebar } from "@/modules/core/components/server/AppSidebar";
import { getCookieStore } from "@/modules/core/lib/utils.session";
import type { Metadata } from "next";
import { Sora } from "next/font/google";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { ReactNode } from "react";

export const dynamic = "force-dynamic";

const sora = Sora({
  weight: ["100", "200", "300", "400", "500", "600", "700", "800"],
  display: "swap",
  subsets: ["latin", "latin-ext"],
});

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const capabilities = user ? getWorkspaceCapabilities(user) : null;
  const branding =
    capabilities?.workspace === "tenant"
      ? await actionGetTenantBranding()
      : await actionGetPlatformBranding();
  const name = branding?.display_name ?? "Bazarify";

  return {
    title: { default: name, template: "%s | " + name },
    robots: { index: false, follow: false },
  };
}

export default async function AuthLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const token = await getSessionToken(await getCookieStore());
  if (!token) {
    redirect("/login");
  }
  const sessionUser = await getSessionUser();
  const capabilities = sessionUser
    ? getWorkspaceCapabilities(sessionUser)
    : null;
  const branding =
    capabilities?.workspace === "tenant"
      ? await actionGetTenantBranding()
      : await actionGetPlatformBranding();
  const brandStyle = branding
    ? ({
        "--brand-light-accent": branding.light.accent,
        "--brand-light-on-accent": branding.light.on_accent,
        "--brand-dark-accent": branding.dark.accent,
        "--brand-dark-on-accent": branding.dark.on_accent,
      } as CSSProperties)
    : undefined;
  return (
    <AppProviders>
      <div
        className={
          sora.className + " brand-shell flex min-h-svh flex-col antialiased"
        }
        style={brandStyle}
      >
        <SidebarProvider className="flex min-h-svh flex-row">
          <AppSidebar branding={branding} className="flex-none" />
          <main className="flex min-w-0 flex-1 flex-col space-y-3 bg-slate-200">
            <div className="flex h-16 items-center bg-white px-4">
              <SidebarTrigger />
            </div>
            <div className="flex min-w-0 flex-1 flex-col space-y-5 px-4">
              {children}
            </div>
          </main>
        </SidebarProvider>
      </div>
    </AppProviders>
  );
}

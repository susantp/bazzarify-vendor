import WorkspaceSelection from "@/modules/auth/components/server/WorkspaceSelection";
import { getSessionUser } from "@/modules/auth/data/auth-service";
import { actionGetPlatformBranding } from "@/modules/auth/domain/branding-actions";
import { actionGetTenantInvitations } from "@/modules/auth/domain/workspace-actions";
import { redirect } from "next/navigation";

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const [{ error }, invitations, branding] = await Promise.all([
    searchParams,
    actionGetTenantInvitations(),
    actionGetPlatformBranding(),
  ]);

  return (
    <WorkspaceSelection
      user={user}
      platformName={branding?.display_name ?? "Bazarify"}
      invitations={invitations}
      error={error}
    />
  );
}

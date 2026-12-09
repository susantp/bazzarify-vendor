import BrandingEditor from "@/modules/auth/components/client/BrandingEditor";
import { actionGetTenantBrandingEditor } from "@/modules/auth/domain/branding-actions";
import { requireWorkspaceCapability } from "@/modules/auth/domain/requireWorkspaceCapability";
import ErrorComponent from "@/modules/core/components/client/ErrorComponent";
import PageContainer from "@/modules/core/components/server/PageContainer";

export default async function WorkspaceBrandingPage() {
  await requireWorkspaceCapability(
    "canManageTenantMembers",
    "/workspace/branding",
  );
  const data = await actionGetTenantBrandingEditor();

  return (
    <PageContainer pageTitle="Workspace branding">
      {data ? (
        <BrandingEditor
          initialBranding={data.branding}
          settings={data.settings}
        />
      ) : (
        <ErrorComponent err="Workspace branding could not be loaded." />
      )}
    </PageContainer>
  );
}

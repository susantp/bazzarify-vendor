import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getAuthUser,
  getSessionUserUUID,
} from "@/modules/auth/data/lib/auth-lib";
import { actionGetPlatformBranding } from "@/modules/auth/domain/branding-actions";
import { getVendorStore } from "@/modules/auth/domain/workspace";
import PageContainer from "@/modules/core/components/server/PageContainer";
import { ThemedButton } from "@/modules/core/components/server/ThemedButton";
import { getCookieStore } from "@/modules/core/lib/utils.session";
import SetBusinessAndEmailForm from "@/modules/guest/components/client/registration/SetBusinessAndEmailForm";
import { isStoreProductAuthoringReady } from "@/modules/vendor/domain/schemas/store";
import { actionGetStoreTypeOptions } from "@/modules/vendor/domain/store-actions";
import {
  DEFAULT_STORE_REQUIREMENT_RETURN_PATH,
  buildStoreRemediationPath,
  sanitizeVendorReturnPath,
} from "@/modules/vendor/domain/storeRequirementNavigation";
import Link from "next/link";
import { redirect } from "next/navigation";

interface StoreRequiredPageProps {
  searchParams: Promise<{
    returnTo?: string;
  }>;
}

export default async function StoreRequiredPage({
  searchParams,
}: StoreRequiredPageProps) {
  const { returnTo } = await searchParams;
  const safeReturnTo = returnTo
    ? sanitizeVendorReturnPath(returnTo, DEFAULT_STORE_REQUIREMENT_RETURN_PATH)
    : null;

  const userUuid = await getSessionUserUUID(await getCookieStore());
  if (userUuid) {
    const authUser = await getAuthUser(userUuid);
    const store =
      authUser && !("error" in authUser) ? getVendorStore(authUser) : null;
    if (store) {
      if (!isStoreProductAuthoringReady(store)) {
        redirect(buildStoreRemediationPath(safeReturnTo));
      }

      redirect(safeReturnTo ?? "/store-created");
    }
  }

  const [storeTypeOptions, branding] = await Promise.all([
    actionGetStoreTypeOptions(),
    actionGetPlatformBranding(),
  ]);
  const platformName = branding?.display_name ?? "Bazarify";

  return (
    <PageContainer pageTitle="Store Required">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Create your store before managing products</CardTitle>
            <CardDescription>
              Product management is store-scoped in {platformName}. Create your
              store first, then continue with product authoring.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border bg-slate-50 p-4 text-sm text-slate-700">
              Pick the store type that fits your business. {platformName} will
              assign the starter categories for that type as part of store
              creation, then continue either to your intended product flow or to
              the next onboarding step.
            </div>
            <SetBusinessAndEmailForm
              redirectTo={safeReturnTo}
              storeTypeOptions={storeTypeOptions}
            />
            <ThemedButton variant="outline" asChild className="w-full">
              <Link href="/">Back to dashboard</Link>
            </ThemedButton>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}

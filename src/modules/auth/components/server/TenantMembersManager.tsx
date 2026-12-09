import { Button } from "@/components/ui/button";
import type { TTenantMembership } from "@/modules/auth/domain/schemas/TenantMembershipSchema";
import {
  actionDeactivateTenantMember,
  actionInviteTenantMember,
  actionUpdateTenantMember,
  actionUpdateTenantMemberDeliveryPermission,
  actionUpdateTenantMemberProductDeliveryPermissions,
} from "@/modules/auth/domain/tenant-membership-actions";

const TENANT_ROLES = [
  { value: "tenant-admin", label: "Tenant admin" },
  { value: "sales-manager", label: "Sales manager" },
  { value: "operator", label: "Operator" },
  { value: "vendor", label: "Vendor" },
] as const;

type StoreOption = { uuid: string; name: string };

function RoleAndStoresFields({
  stores,
  role,
  selectedStoreUuids = [],
  allowVendorAssignment = false,
}: {
  stores: StoreOption[];
  role?: string;
  selectedStoreUuids?: string[];
  allowVendorAssignment?: boolean;
}) {
  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm">
        Role
        <select
          className="h-9 rounded-md border bg-background px-2"
          defaultValue={
            TENANT_ROLES.some((item) => item.value === role)
              ? role
              : "sales-manager"
          }
          name="role"
        >
          {TENANT_ROLES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {allowVendorAssignment ? (
        <label className="grid gap-1 text-sm">
          Assign vendor store
          <select
            className="h-9 rounded-md border bg-background px-2"
            defaultValue={selectedStoreUuids[0] ?? ""}
            name="vendor_store_uuid"
          >
            <option value="">No store assigned</option>
            {stores.map((store) => (
              <option key={store.uuid} value={store.uuid}>
                {store.name}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted-foreground">
            A vendor operates one store in this workspace. Invitations must be
            accepted before assignment. Reassignment replaces the current vendor
            and is recorded in the assignment history.
          </span>
        </label>
      ) : null}
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Operator store access</legend>
        <p className="text-xs text-muted-foreground">
          Select stores only when the role is Operator.
        </p>
        {stores.map((store) => (
          <label className="flex items-center gap-2 text-sm" key={store.uuid}>
            <input
              defaultChecked={selectedStoreUuids.includes(store.uuid)}
              name="store_uuids"
              type="checkbox"
              value={store.uuid}
            />
            {store.name}
          </label>
        ))}
        {stores.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add a store before inviting or assigning an operator.
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}

export default function TenantMembersManager({
  memberships,
  stores,
  currentUserUuid,
  platformName,
  updated,
  error,
}: {
  memberships: TTenantMembership[];
  stores: StoreOption[];
  currentUserUuid: string;
  platformName: string;
  updated?: string;
  error?: string;
}) {
  return (
    <div className="grid gap-8">
      {updated ? (
        <p
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm"
          role="status"
        >
          Workspace membership updated.
        </p>
      ) : null}
      {error ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          The membership change could not be saved. Check the role and store
          assignments, then try again.
        </p>
      ) : null}

      <section className="rounded-lg border bg-card p-5">
        <h2 className="text-lg font-semibold">Invite a member</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Invitations are sent to existing {platformName} accounts.
        </p>
        <form action={actionInviteTenantMember} className="grid gap-4">
          <label className="grid gap-1 text-sm">
            Email address
            <input
              autoComplete="email"
              className="h-9 rounded-md border bg-background px-3"
              name="email"
              required
              type="email"
            />
          </label>
          <RoleAndStoresFields stores={stores} />
          <div>
            <Button type="submit">Send invitation</Button>
          </div>
        </form>
      </section>

      <section className="grid gap-3">
        <div>
          <h2 className="text-lg font-semibold">Members</h2>
          <p className="text-sm text-muted-foreground">
            Roles and operator store access apply to this workspace only.
          </p>
        </div>
        {memberships.map((membership) => {
          const currentRole = membership.roles[0] ?? "sales-manager";
          return (
            <article
              className="grid gap-4 rounded-lg border bg-card p-5"
              key={membership.uuid}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">
                    {membership.user.name || membership.user.email || "Account"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {membership.user.email ?? "No email"} · {membership.status}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {TENANT_ROLES.find((item) => item.value === currentRole)
                    ?.label ?? currentRole}
                </p>
              </div>
              {membership.status === "active" ? (
                <div className="grid gap-4 border-t pt-4 md:grid-cols-[minmax(0,1fr)_auto]">
                  {currentRole === "operator" ? (
                    <form
                      action={actionUpdateTenantMemberDeliveryPermission}
                      className="flex flex-wrap items-center gap-3 rounded-md border p-3 md:col-span-2"
                    >
                      <input
                        name="membership_uuid"
                        type="hidden"
                        value={membership.uuid}
                      />
                      <input
                        name="enabled"
                        type="hidden"
                        value={
                          membership.delivery_execution_enabled
                            ? "false"
                            : "true"
                        }
                      />
                      <p className="min-w-0 flex-1 text-sm">
                        Delivery execution is{" "}
                        {membership.delivery_execution_enabled
                          ? "enabled"
                          : "disabled"}
                        . Operators also need store assignments for every unit
                        in a shared run.
                      </p>
                      <Button size="sm" type="submit" variant="outline">
                        {membership.delivery_execution_enabled
                          ? "Revoke delivery access"
                          : "Enable delivery access"}
                      </Button>
                    </form>
                  ) : null}
                  {currentRole === "vendor" &&
                  membership.store_uuids.length === 1 ? (
                    <form
                      action={
                        actionUpdateTenantMemberProductDeliveryPermissions
                      }
                      className="grid gap-3 rounded-md border p-3 md:col-span-2"
                    >
                      <input
                        name="membership_uuid"
                        type="hidden"
                        value={membership.uuid}
                      />
                      <p className="text-sm font-medium">
                        Product delivery permissions
                      </p>
                      <label className="flex items-center justify-between gap-3 text-sm">
                        <span>
                          Configure product delivery preparation and eligibility
                        </span>
                        <select
                          className="h-9 rounded-md border bg-background px-2"
                          defaultValue={String(
                            membership.product_delivery_configuration_enabled,
                          )}
                          name="product_configuration_enabled"
                        >
                          <option value="false">Disabled</option>
                          <option value="true">Enabled</option>
                        </select>
                      </label>
                      <label className="flex items-center justify-between gap-3 text-sm">
                        <span>Configure product delivery fees</span>
                        <select
                          className="h-9 rounded-md border bg-background px-2"
                          defaultValue={String(
                            membership.product_delivery_fee_configuration_enabled,
                          )}
                          name="fee_configuration_enabled"
                        >
                          <option value="false">Disabled</option>
                          <option value="true">Enabled</option>
                        </select>
                      </label>
                      <div>
                        <Button size="sm" type="submit" variant="outline">
                          Save product delivery access
                        </Button>
                      </div>
                    </form>
                  ) : null}
                  <form
                    action={actionUpdateTenantMember}
                    className="grid gap-4"
                  >
                    <input
                      name="membership_uuid"
                      type="hidden"
                      value={membership.uuid}
                    />
                    <RoleAndStoresFields
                      allowVendorAssignment
                      role={currentRole}
                      selectedStoreUuids={membership.store_uuids}
                      stores={stores}
                    />
                    <div>
                      <Button size="sm" type="submit" variant="outline">
                        Save role and access
                      </Button>
                    </div>
                  </form>
                  {membership.user.uuid !== currentUserUuid ? (
                    <form action={actionDeactivateTenantMember}>
                      <input
                        name="membership_uuid"
                        type="hidden"
                        value={membership.uuid}
                      />
                      <Button size="sm" type="submit" variant="destructive">
                        Remove member
                      </Button>
                    </form>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
        {memberships.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            No members are available in this workspace.
          </p>
        ) : null}
      </section>
    </div>
  );
}

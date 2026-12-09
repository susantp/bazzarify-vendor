"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  actionClearTenantLogo,
  actionReplaceTenantLogo,
  actionSaveTenantBranding,
} from "@/modules/auth/domain/branding-actions";
import type {
  TBrandDisplay,
  TTenantBrandingSettings,
} from "@/modules/auth/domain/schemas/BrandingSchema";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState, useTransition } from "react";

type TAction = typeof actionSaveTenantBranding;
type TLogoAction =
  | typeof actionReplaceTenantLogo
  | typeof actionClearTenantLogo;

export default function BrandingEditor({
  initialBranding,
  settings,
}: {
  initialBranding: TBrandDisplay;
  settings: TTenantBrandingSettings;
}) {
  const router = useRouter();
  const [branding, setBranding] = useState(initialBranding);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(action: TAction) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      startTransition(async () => {
        setFeedback(null);
        setError(null);
        const result = await action(formData);
        if (!result.success) {
          setError(Object.values(result.errors).flat().join(" "));
          return;
        }
        setBranding(result.branding);
        setFeedback("Workspace branding saved.");
        router.refresh();
      });
    };
  }

  function logoFormSubmit(action: TLogoAction) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      startTransition(async () => {
        setFeedback(null);
        setError(null);
        const result = await action(formData);
        if (!result.success) {
          setError(Object.values(result.errors).flat().join(" "));
          return;
        }
        setBranding(result.branding);
        setFeedback("Workspace logo updated.");
        router.refresh();
      });
    };
  }

  const lightLogo = settings.logo_light_url ?? branding.logo_light_url;
  const darkLogo = settings.logo_dark_url ?? branding.logo_dark_url;

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Workspace identity</CardTitle>
          <CardDescription>
            These settings brand the authenticated workspace. The public
            marketplace keeps its platform identity.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="flex min-h-16 items-center gap-4 rounded-md border bg-background p-4">
            {lightLogo || darkLogo ? (
              <div className="relative h-12 w-48 shrink-0">
                {lightLogo ? (
                  <Image
                    alt={branding.display_name}
                    className="brand-logo-light object-contain"
                    fill
                    sizes="192px"
                    src={lightLogo}
                    unoptimized
                  />
                ) : (
                  <span className="brand-logo-light absolute inset-0 flex items-center justify-center font-semibold">
                    {branding.display_name}
                  </span>
                )}
                {darkLogo ? (
                  <Image
                    alt=""
                    aria-hidden
                    className="brand-logo-dark object-contain"
                    fill
                    sizes="192px"
                    src={darkLogo}
                    unoptimized
                  />
                ) : (
                  <span className="brand-logo-dark absolute inset-0 flex items-center justify-center font-semibold">
                    {branding.display_name}
                  </span>
                )}
              </div>
            ) : (
              <span className="font-semibold">{branding.display_name}</span>
            )}
            <span className="text-sm text-muted-foreground">
              Preview follows the selected light or dark appearance.
            </span>
          </div>

          <form
            className="grid gap-5"
            onSubmit={submit(actionSaveTenantBranding)}
          >
            <div className="grid gap-2">
              <Label htmlFor="display_name">Workspace display name</Label>
              <Input
                id="display_name"
                maxLength={120}
                name="display_name"
                placeholder={branding.display_name}
                defaultValue={settings.display_name ?? ""}
              />
              <p className="text-sm text-muted-foreground">
                Leave blank to use the workspace name.
              </p>
            </div>
            {(["light", "dark"] as const).map((mode) => (
              <fieldset className="grid gap-3 rounded-md border p-4" key={mode}>
                <legend className="px-1 font-medium">
                  {mode === "light" ? "Light appearance" : "Dark appearance"}
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor={mode + "_accent"}>Accent color</Label>
                    <Input
                      id={mode + "_accent"}
                      maxLength={7}
                      name={mode + "_accent"}
                      placeholder={branding[mode].accent}
                      defaultValue={settings[mode]?.accent ?? ""}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor={mode + "_on_accent"}>
                      Text color on accent
                    </Label>
                    <Input
                      id={mode + "_on_accent"}
                      maxLength={7}
                      name={mode + "_on_accent"}
                      placeholder={branding[mode].on_accent}
                      defaultValue={settings[mode]?.on_accent ?? ""}
                    />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Enter both six-digit colors or leave both blank to inherit.
                  Text contrast is checked before saving.
                </p>
              </fieldset>
            ))}
            <Button disabled={pending} type="submit">
              {pending ? "Saving…" : "Save workspace branding"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <LogoEditor
          currentUrl={lightLogo}
          hasTenantLogo={settings.logo_light_url !== null}
          label="Light appearance logo"
          mode="light"
          pending={pending}
          onClear={logoFormSubmit(actionClearTenantLogo)}
          onReplace={logoFormSubmit(actionReplaceTenantLogo)}
        />
        <LogoEditor
          currentUrl={darkLogo}
          hasTenantLogo={settings.logo_dark_url !== null}
          label="Dark appearance logo"
          mode="dark"
          pending={pending}
          onClear={logoFormSubmit(actionClearTenantLogo)}
          onReplace={logoFormSubmit(actionReplaceTenantLogo)}
        />
      </div>
      {feedback ? (
        <p className="text-sm text-emerald-700" role="status">
          {feedback}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function LogoEditor({
  currentUrl,
  hasTenantLogo,
  label,
  mode,
  pending,
  onClear,
  onReplace,
}: {
  currentUrl: string | null;
  hasTenantLogo: boolean;
  label: string;
  mode: "light" | "dark";
  pending: boolean;
  onClear: (event: FormEvent<HTMLFormElement>) => void;
  onReplace: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
        <CardDescription>
          PNG, JPEG or WebP. Maximum 2 MiB and 2048 pixels per side.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex min-h-20 items-center justify-center rounded-md border bg-background p-4">
          {currentUrl ? (
            <Image
              alt={label + " preview"}
              className="max-h-16 w-auto object-contain"
              height={128}
              src={currentUrl}
              unoptimized
              width={320}
            />
          ) : (
            <span className="text-sm text-muted-foreground">
              No workspace-specific logo. The inherited identity is shown.
            </span>
          )}
        </div>
        <form className="grid gap-3" onSubmit={onReplace}>
          <input name="mode" type="hidden" value={mode} />
          <Label htmlFor={"asset-" + mode}>Choose logo file</Label>
          <Input
            accept="image/png,image/jpeg,image/webp"
            id={"asset-" + mode}
            name="asset"
            required
            type="file"
          />
          <Button disabled={pending} type="submit">
            {pending ? "Saving…" : "Upload logo"}
          </Button>
        </form>
        <form onSubmit={onClear}>
          <input name="mode" type="hidden" value={mode} />
          <Button
            disabled={pending || !hasTenantLogo}
            type="submit"
            variant="outline"
          >
            Clear workspace logo
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

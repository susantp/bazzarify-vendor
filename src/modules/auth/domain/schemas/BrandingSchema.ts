import { z } from "zod";

const BrandColorPairSchema = z
  .object({
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    on_accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  })
  .strict();

const BrandDisplaySchema = z
  .object({
    display_name: z.string().min(1).max(120),
    logo_light_url: z.url().nullable(),
    logo_dark_url: z.url().nullable(),
    light: BrandColorPairSchema,
    dark: BrandColorPairSchema,
  })
  .strict();

export const TenantBrandingPayloadSchema = z
  .object({ branding: BrandDisplaySchema })
  .strict();

const TenantBrandingSettingsSchema = z
  .object({
    display_name: z.string().nullable(),
    logo_light_url: z.url().nullable(),
    logo_dark_url: z.url().nullable(),
    light: BrandColorPairSchema.nullable(),
    dark: BrandColorPairSchema.nullable(),
  })
  .strict();

export const TenantBrandingSettingsPayloadSchema = z
  .object({ settings: TenantBrandingSettingsSchema })
  .strict();

const PlatformBrandingSchema = BrandDisplaySchema.extend({
  support_url: z.url().nullable(),
  support_email: z.email().nullable(),
  vendor_signup_url: z.url().nullable(),
}).strict();

export const PlatformBrandingPayloadSchema = z
  .object({ branding: PlatformBrandingSchema })
  .strict();

export type TBrandDisplay = z.infer<typeof BrandDisplaySchema>;
export type TTenantBrandingSettings = z.infer<
  typeof TenantBrandingSettingsSchema
>;
export type TPlatformBranding = z.infer<typeof PlatformBrandingSchema>;

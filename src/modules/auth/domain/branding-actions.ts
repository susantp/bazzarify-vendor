"use server";

import {
  PlatformBrandingPayloadSchema,
  TenantBrandingPayloadSchema,
  TenantBrandingSettingsPayloadSchema,
  type TBrandDisplay,
  type TPlatformBranding,
  type TTenantBrandingSettings,
} from "@/modules/auth/domain/schemas/BrandingSchema";
import ApiResponseSchema from "@/modules/core/domain/schemas/ApiResponse";
import {
  authAxiosInstance,
  defaultAxiosInstance,
} from "@/modules/core/lib/utils.axios";
import { isAxiosError } from "axios";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const BrandingFormSchema = z.object({
  display_name: z.string().trim().max(120).nullable(),
  light: z
    .object({
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      on_accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .strict()
    .nullable(),
  dark: z
    .object({
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      on_accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .strict()
    .nullable(),
});

type TActionResult =
  | { success: true; branding: TBrandDisplay }
  | { success: false; errors: Record<string, string[]> };

function formText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function formMode(
  formData: FormData,
  mode: "light" | "dark",
): { accent: string; on_accent: string } | null {
  const accent = formText(formData, mode + "_accent");
  const onAccent = formText(formData, mode + "_on_accent");
  return accent === null && onAccent === null
    ? null
    : { accent: accent ?? "", on_accent: onAccent ?? "" };
}

function responseErrors(status: number, data: unknown) {
  if (status === 409) {
    return { form: ["Workspace branding changed. Reload and try again."] };
  }
  const envelope = ApiResponseSchema(z.unknown()).safeParse(data);
  const validation = z
    .record(z.string(), z.array(z.string()))
    .safeParse(envelope.success ? envelope.data.metaData.error : null);
  return status === 422 && validation.success
    ? validation.data
    : {
        form: ["Branding could not be saved. Check the values and try again."],
      };
}

function parsedBranding(data: unknown): TBrandDisplay | null {
  const parsed = ApiResponseSchema(TenantBrandingPayloadSchema).safeParse(data);
  if (!parsed.success || parsed.data.metaData.error) return null;
  return parsed.data.data.payload?.branding ?? null;
}

async function finishBrandingMutation(data: unknown): Promise<TActionResult> {
  const branding = parsedBranding(data);
  if (!branding) {
    return {
      success: false,
      errors: { form: ["The server returned an invalid branding response."] },
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/workspace/branding");
  return { success: true, branding };
}

export async function actionGetTenantBranding(): Promise<TBrandDisplay | null> {
  try {
    const api = await authAxiosInstance();
    const response = await api.get<unknown>("tenants/current/branding");
    return parsedBranding(response.data);
  } catch (error) {
    console.error("[branding] tenant display read failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return null;
  }
}

export async function actionGetTenantBrandingEditor(): Promise<{
  branding: TBrandDisplay;
  settings: TTenantBrandingSettings;
} | null> {
  try {
    const api = await authAxiosInstance();
    const [brandingResponse, settingsResponse] = await Promise.all([
      api.get<unknown>("tenants/current/branding"),
      api.get<unknown>("tenants/current/branding/settings"),
    ]);
    const branding = parsedBranding(brandingResponse.data);
    const settings = ApiResponseSchema(
      TenantBrandingSettingsPayloadSchema,
    ).safeParse(settingsResponse.data);
    if (
      !branding ||
      !settings.success ||
      settings.data.metaData.error ||
      !settings.data.data.payload
    ) {
      return null;
    }

    return { branding, settings: settings.data.data.payload.settings };
  } catch (error) {
    console.error("[branding] tenant editor read failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return null;
  }
}

export async function actionGetPlatformBranding(): Promise<TPlatformBranding | null> {
  try {
    const response =
      await defaultAxiosInstance.get<unknown>("consumer/branding");
    const parsed = ApiResponseSchema(PlatformBrandingPayloadSchema).safeParse(
      response.data,
    );
    if (!parsed.success || parsed.data.metaData.error) return null;
    return parsed.data.data.payload?.branding ?? null;
  } catch (error) {
    console.error("[branding] platform display read failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return null;
  }
}

export async function actionSaveTenantBranding(
  formData: FormData,
): Promise<TActionResult> {
  const parsed = BrandingFormSchema.safeParse({
    display_name: formText(formData, "display_name"),
    light: formMode(formData, "light"),
    dark: formMode(formData, "dark"),
  });
  if (!parsed.success) {
    return {
      success: false,
      errors: {
        form: ["Enter a complete valid color pair or leave both fields blank."],
      },
    };
  }

  try {
    const api = await authAxiosInstance();
    const response = await api.put<unknown>(
      "tenants/current/branding",
      parsed.data,
    );
    if (response.status >= 400) {
      return {
        success: false,
        errors: responseErrors(response.status, response.data),
      };
    }
    return finishBrandingMutation(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      return {
        success: false,
        errors: responseErrors(error.response.status, error.response.data),
      };
    }
    console.error("[branding] tenant text update failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return {
      success: false,
      errors: { form: ["Branding could not be saved."] },
    };
  }
}

export async function actionReplaceTenantLogo(
  formData: FormData,
): Promise<TActionResult> {
  const mode = z.enum(["light", "dark"]).safeParse(formData.get("mode"));
  const asset = formData.get("asset");
  if (!mode.success || !(asset instanceof File)) {
    return {
      success: false,
      errors: { asset: ["Choose a PNG, JPEG or WebP image."] },
    };
  }
  if (asset.size > 2 * 1024 * 1024) {
    return {
      success: false,
      errors: { asset: ["Images must be 2 MiB or smaller."] },
    };
  }

  try {
    const api = await authAxiosInstance();
    const upload = new FormData();
    upload.set("asset", asset, asset.name);
    upload.set("_method", "PUT");
    const response = await api.post<unknown>(
      "tenants/current/branding/assets/" + mode.data,
      upload,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    if (response.status >= 400) {
      return {
        success: false,
        errors: responseErrors(response.status, response.data),
      };
    }
    return finishBrandingMutation(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      console.error("[branding] tenant logo API rejected upload", {
        status: error.response.status,
      });
      return {
        success: false,
        errors: responseErrors(error.response.status, error.response.data),
      };
    }
    console.error("[branding] tenant logo upload failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return {
      success: false,
      errors: { asset: ["The image could not be uploaded."] },
    };
  }
}

export async function actionClearTenantLogo(
  formData: FormData,
): Promise<TActionResult> {
  const mode = z.enum(["light", "dark"]).safeParse(formData.get("mode"));
  if (!mode.success) {
    return { success: false, errors: { form: ["Invalid logo appearance."] } };
  }

  try {
    const api = await authAxiosInstance();
    const response = await api.delete<unknown>(
      "tenants/current/branding/assets/" + mode.data,
    );
    if (response.status >= 400) {
      return {
        success: false,
        errors: responseErrors(response.status, response.data),
      };
    }
    return finishBrandingMutation(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      return {
        success: false,
        errors: responseErrors(error.response.status, error.response.data),
      };
    }
    console.error("[branding] tenant logo clear failed", {
      status: isAxiosError(error) ? error.response?.status : undefined,
    });
    return {
      success: false,
      errors: { form: ["The logo could not be cleared."] },
    };
  }
}

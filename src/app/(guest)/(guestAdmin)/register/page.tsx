import { actionGetPlatformBranding } from "@/modules/auth/domain/branding-actions";
import BrandIdentity from "@/modules/core/components/server/BrandIdentity";
import NewsLetterBanner from "@/modules/core/components/server/NewsletterBanner";
import { categoriesData, footerData } from "@/modules/core/data";
import VendorRegistrationForm from "@/modules/guest/components/client/VendorRegistrationForm";
import Header from "@/modules/guest/components/client/registration/Header";
import WhySellOnBazzarify from "@/modules/guest/components/client/registration/WhySellOnBazzarify";
import { Loader } from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { FaBusinessTime } from "react-icons/fa";
import { LuHeadphones, LuMail } from "react-icons/lu";
import { PiDotOutlineBold, PiMapPinLineLight } from "react-icons/pi";

export const metadata: Metadata = {
  title: "Register",
  description: "Register account",
};

export default async function Page() {
  const branding = await actionGetPlatformBranding();
  const platformName = branding?.display_name ?? "Bazarify";
  return (
    <Suspense fallback={<Loader />}>
      <main className="w-full flex-col py-2">
        <Header
          displayName={platformName}
          darkLogoUrl={branding?.logo_dark_url ?? null}
          lightLogoUrl={branding?.logo_light_url ?? null}
        />
        <VendorRegistrationForm platformName={platformName} />
        <div className="py-8">
          <WhySellOnBazzarify platformName={platformName} />
        </div>
        <NewsLetterBanner />
      </main>
      <Footer
        platformName={platformName}
        logoLightUrl={branding?.logo_light_url ?? null}
        logoDarkUrl={branding?.logo_dark_url ?? null}
        supportEmail={
          branding?.support_email ?? footerData.contactDetails.email
        }
      />
    </Suspense>
  );
}

const Footer = ({
  platformName,
  logoLightUrl,
  logoDarkUrl,
  supportEmail,
}: {
  platformName: string;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  supportEmail: string;
}) => (
  <footer className="flex flex-col space-y-7">
    <div className="px-24 flex-col space-y-10 py-10">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="flex flex-col space-y-5">
          <div>
            <BrandIdentity
              compact
              displayName={platformName}
              darkLogoUrl={logoDarkUrl}
              fallbackLogo={
                platformName === "Bazarify" ? "/logo.png" : undefined
              }
              lightLogoUrl={logoLightUrl}
            />
          </div>
          <div className="flex items-center gap-x-4">
            <PiMapPinLineLight size={16} />
            {footerData.contactDetails.address}
          </div>
          <div className="flex items-center gap-x-4">
            <LuHeadphones size={16} />
            {footerData.contactDetails.contact}
          </div>
          <div className="flex items-center gap-x-4">
            <LuMail size={16} />
            {supportEmail}
          </div>
          <div className="flex items-center gap-x-4">
            <FaBusinessTime size={16} />
            {footerData.contactDetails.openingTime}
          </div>
        </div>
        <div className="hidden  md:flex flex-col space-y-4">
          <div className="p-3">
            <p className="text-2xl font-semibold">Information</p>
          </div>
          <div className="flex flex-col space-y-2">
            {footerData.menu.Information.map((item) => (
              <div
                key={item.id}
                className="flex flex-row items-center space-x-1"
              >
                <PiDotOutlineBold size={32} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
        <div className="hidden  md:flex flex-col space-y-4">
          <div className="p-3">
            <p className="text-2xl font-semibold">Account</p>
          </div>
          <div className="flex flex-col space-y-2">
            {footerData.menu.Account.map((item) => (
              <div
                key={item.id}
                className="flex flex-row items-center space-x-1"
              >
                <PiDotOutlineBold size={32} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
        <div className="hidden  md:flex flex-col space-y-4">
          <div className="p-3">
            <p className="text-2xl font-semibold">Services</p>
          </div>
          <div className="flex flex-col space-y-2">
            {footerData.menu.Services.map((item) => (
              <div
                key={item.id}
                className="flex flex-row items-center space-x-1"
              >
                <PiDotOutlineBold size={32} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
        <div className="hidden  md:flex flex-col space-y-4">
          <div className="p-3">
            <p className="text-2xl font-semibold">Download App</p>
          </div>
          <div>
            <Image
              src="/google-play-badge.png"
              alt="download-bazzarify"
              width={200}
              height={150}
            />
          </div>
          <div className="px-3">
            <Image
              src="/apple-store-badge.png"
              alt="download-bazzarify"
              width={175}
              height={100}
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 items-center space-x-8 ">
        {categoriesData.map((item) => (
          <div
            className="flex cursor-pointer flex-row text-lg font-semibold"
            key={item}
          >
            <p className="leading-8">{item}</p>
          </div>
        ))}
      </div>
    </div>
    <div className="w-full">
      <Image
        src="/payment-banner.png"
        alt="payment-banner"
        width={2048}
        height={50}
      />
    </div>
    <div className="bg-sidebar-primary flex h-14 flex-row items-center px-24">
      <div className="text-primary-foreground">
        <p>
          &copy; {new Date().getFullYear()} bazzarify.com, All right reversed.
        </p>
      </div>
    </div>
  </footer>
);

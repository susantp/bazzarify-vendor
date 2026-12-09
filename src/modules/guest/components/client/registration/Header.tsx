import BrandIdentity from "@/modules/core/components/server/BrandIdentity";
import Link from "next/link";

const Header = ({
  displayName,
  lightLogoUrl,
  darkLogoUrl,
}: {
  displayName: string;
  lightLogoUrl: string | null;
  darkLogoUrl: string | null;
}) => (
  <div className="sticky top-0 z-20 flex flex-row items-center justify-center bg-white px-3 py-4 shadow md:justify-between md:px-24">
    <BrandIdentity
      compact
      displayName={displayName}
      darkLogoUrl={darkLogoUrl}
      fallbackLogo={displayName === "Bazarify" ? "/logo.png" : undefined}
      lightLogoUrl={lightLogoUrl}
    />
    <Link
      className="bg-primary text-primary-foreground flex h-14 items-center justify-center rounded-md px-8 text-2xl hover:animate-pulse has-[>svg]:px-4"
      target={"_blank"}
      href="https://play.google.com/store/apps/details?id=com.techbizz.bazzarify"
    >
      Get App
    </Link>
  </div>
);
export default Header;

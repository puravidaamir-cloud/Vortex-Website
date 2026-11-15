import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = ({ params }: PageProps<"/[locale]/legal/privacy">) => legalMetadata(params, "privacy");

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}

import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = ({ params }: PageProps<"/[locale]/legal/terms">) => legalMetadata(params, "terms");

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}

import { LegalPage, legalMetadata } from "@/components/site/LegalPage";

export const generateMetadata = ({ params }: PageProps<"/[locale]/legal/trademarks">) => legalMetadata(params, "trademarks");

export default function TrademarksPage() {
  return <LegalPage doc="trademarks" />;
}

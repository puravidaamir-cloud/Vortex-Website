/**
 * Structured data for search engines. Escapes `<` so a value can never close
 * the script tag (the data comes from our own catalog, but defence in depth).
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  // Serialized, escaped JSON only; never user HTML (brief §5: no dangerouslySetInnerHTML on user data).
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

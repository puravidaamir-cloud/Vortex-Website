/**
 * Neon connection strings use `sslmode=require`. node-postgres currently treats
 * that as `verify-full` but warns that the meaning will weaken in pg v9. Pin
 * today's behaviour explicitly: TLS with full certificate + hostname checks.
 */
export function withVerifiedSsl(connectionString: string): string {
  const url = new URL(connectionString);
  const mode = url.searchParams.get("sslmode");
  if (mode === null || mode === "require" || mode === "prefer" || mode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}

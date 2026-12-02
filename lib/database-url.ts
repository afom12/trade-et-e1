const SSL_MODES_WITH_LEGACY_NODE_PG_BEHAVIOR = new Set([
  "prefer",
  "require",
  "verify-ca",
]);

/**
 * Preserve node-postgres' current strict TLS behavior while avoiding its
 * deprecated sslmode aliases. Invalid/non-URL values are left untouched so
 * the database driver can report its usual configuration error.
 */
export function normalizePostgresSslMode(connectionString: string | undefined) {
  if (!connectionString) return connectionString;

  try {
    const url = new URL(connectionString);
    const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
    const usesLibpqCompatibility =
      url.searchParams.get("uselibpqcompat")?.toLowerCase() === "true";

    if (
      !usesLibpqCompatibility &&
      sslMode &&
      SSL_MODES_WITH_LEGACY_NODE_PG_BEHAVIOR.has(sslMode)
    ) {
      url.searchParams.set("sslmode", "verify-full");
      return url.toString();
    }
  } catch {
    return connectionString;
  }

  return connectionString;
}

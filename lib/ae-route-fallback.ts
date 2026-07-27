export function isAeMockCatalogFallbackEnabled(): boolean {
  return process.env.AE_ENABLE_MOCK_CATALOG_FALLBACK === 'true';
}

export function aeUnavailableResponse(message: string, status: number = 503) {
  return {
    body: {
      error: message,
      ae_source: 'unavailable',
    },
    status,
  };
}

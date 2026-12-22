/** Sends a browser error to our own logs (app/api/errors). Never throws. */
export function reportClientError(error: Error & { digest?: string }) {
  try {
    navigator.sendBeacon(
      "/api/errors",
      JSON.stringify({
        where: location.pathname.slice(0, 200),
        name: error.name.slice(0, 80),
        message: error.message.slice(0, 500),
        digest: error.digest,
      }),
    );
  } catch {
    // Reporting is best effort.
  }
}

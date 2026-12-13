import type { Instrumentation } from "next";

/** Every uncaught server error goes through the scrubbing reporter (no personal data). */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const { reportError } = await import("./lib/observability/report");
  reportError(error, `${context.routeType} ${request.method} ${request.path}`);
};

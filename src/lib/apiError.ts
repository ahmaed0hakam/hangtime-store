export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

/** True in the static demo build (GitHub Pages), where there is no API server. */
export const IS_DEMO = import.meta.env.VITE_DEMO === "true";

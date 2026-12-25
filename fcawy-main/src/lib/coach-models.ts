/**
 * Models the coach tries in order. The "-latest" names are Google's own aliases that always point to the newest
 * stable model, so they keep working when version numbers change. Override on the server with COACH_MODELS.
 */
export const DEFAULT_COACH_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-flash-latest"];

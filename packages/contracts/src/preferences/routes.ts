import { defineRoute } from "../core/route.js";
import { PreferencesChange, UserPreferences } from "./schemas.js";

export const getPreferencesRoute = defineRoute({
  method: "GET",
  path: "/api/preferences",
  response: UserPreferences,
});

export const updatePreferencesRoute = defineRoute({
  method: "PATCH",
  path: "/api/preferences",
  body: PreferencesChange,
  response: UserPreferences,
});

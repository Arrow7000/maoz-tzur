/**
 * Netlify Edge Function: the visitor's approximate location from their IP,
 * via Netlify's built-in geolocation. No permission prompt, city-level
 * accuracy, which is all lighting times need.
 */
import { geoResponse, type NetlifyGeo } from "./handler.ts";

export default (_request: Request, context: { geo?: NetlifyGeo }) =>
  geoResponse(context.geo);

export const config = { path: "/api/geo" };

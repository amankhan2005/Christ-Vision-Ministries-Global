/** Site details come from src/content/site.js (static — no API call). */
import { SITE, fullAddress, telHref, whatsappHref } from '../content/site.js';

export const useSettings = () => SITE;
export const SettingsProvider = ({ children }) => children;
/** Sunday service for a region. `time` is '' until the church confirms it. */
export const useService = (region) => SITE.serviceTimes.find((t) => t.region === region) || null;
export { fullAddress, telHref, whatsappHref };

import { P } from '../lib/paths.js';

/**
 * Header/menu links — the design's seven, mapped from homepage anchors to real pages,
 * plus "Education" → the Vision Education Mission (VEM) page (client request, Nov 2026).
 */
export const NAV_LINKS = [
  { label: 'Home', href: P.home },
  { label: 'About', href: P.about },
  { label: 'Our Ministries', href: P.ministries },
  { label: 'Leadership', href: P.leadership },
  { label: 'Global Presence', href: P.liberiaBranch },
  { label: 'Education', href: P.visionEducationMission },
  { label: 'Media', href: P.media },
  { label: 'Contact', href: P.contact },
];

/** Footer "Explore" = the nav links plus the remaining pages. */
export const FOOTER_EXPLORE = [
  ...NAV_LINKS,
  { label: 'Vision & Mission', href: P.visionMission },
  { label: 'Events', href: P.events },
  { label: 'Live Worship', href: P.live },
  { label: 'Prayer Requests', href: P.prayerRequests },
  { label: 'Donate', href: P.donate },
];

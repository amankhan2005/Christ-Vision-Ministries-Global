/**
 * Organization-wide details: brand, contact, service times, online worship,
 * social links and footer text. Only confirmed facts are published.
 */
export const SITE = {
  brandName: 'Christ Vision Ministries Global',
  shortName: 'CVM',
  tagline: 'Raising Kingdom Leaders, Transforming Nations',
  mission: 'Winning the lost. Teaching the Word. Loving the needy.',
  established: '2015',
  contact: {
    addressLine: '231 Main Street',
    city: 'Cherry Valley',
    region: 'MA',
    postalCode: '01611',
    country: 'US',
    /** Phone — also shown as "Call us anytime" in the footer. */
    phone: '508-455-5352',
    /**
     * Cell number exactly as supplied by the church (client instruction, Nov 2026). NOTE: it has
     * only 9 digits, so the tel: link cannot connect until the full number is confirmed —
     * see `unconfirmed` below. Do not "complete" it with a guessed digit.
     */
    mobile: '508-873-571',
    email: 'info@christvisionministries.org',
  },
  /** Liberia office — address exactly as supplied by the church (Nov 2026). */
  liberia: {
    label: 'Liberia office',
    address: 'Zuo Town, Lower Margibi County, Liberia, West Africa.',
    /** Liberia phone, also on WhatsApp. International format; links are built from the digits. */
    phone: '+231 555 608 623',
    whatsapp: '+231 555 608 623',
  },
  /** Details published as supplied but still needing the church's confirmation (never rendered). */
  unconfirmed: {
    mobile: { supplied: '508-873-571', reason: 'Only 9 digits — confirm the full 10-digit cell number.' },
  },
  /**
   * time: '' = "Time TBA" on the site. The approved design shows MA 9:30 AM and
   * Liberia 10:00 AM, but the church has not confirmed them — fill in `time` only
   * once confirmed (church decision, 24 Nov 2026).
   */
  serviceTimes: [
    { label: 'Sunday Worship · Massachusetts', region: 'massachusetts', day: 'Sunday', time: '', location: 'Cherry Valley, MA' },
    { label: 'Sunday Worship · Liberia', region: 'liberia', day: 'Sunday', time: '', location: 'Liberia, West Africa' },
    { label: 'Bible Study', region: '', day: '', time: '' },
    { label: 'Praise Dance practice', region: '', day: 'Saturday', time: '11:00 am – 2:00 pm', location: '231 Main Street, Cherry Valley, MA' },
  ],
  /** Live worship = BoxCast. Recorded sermons = YouTube. */
  liveStream: { provider: 'boxcast', url: 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy', embedUrl: '' },
  /** Leave '' to hide a link. Facebook/Instagram stay hidden until the church supplies them. */
  social: {
    youtube: 'https://www.youtube.com/channel/UC6OaHTpnRcTDO1P36ujRUSQ',
    boxcast: 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy',
    facebook: '',
    instagram: '',
    tiktok: '',
    x: '',
  },
};

export const fullAddress = (c = SITE.contact) => [c.addressLine, [c.city, `${c.region || ''} ${c.postalCode || ''}`.trim()].filter(Boolean).join(', ')].filter(Boolean).join(', ');
const digits = (n = '') => n.replace(/\D/g, '');
/** tel: link. Numbers written with a leading "+" are international; others are US (+1). */
export const telHref = (n = '') => (n.trim().startsWith('+') ? `tel:+${digits(n)}` : `tel:+1${digits(n).replace(/^1/, '')}`);
/** WhatsApp chat link (wa.me wants the full international number, digits only). */
export const whatsappHref = (n = '') => `https://wa.me/${digits(n)}`;

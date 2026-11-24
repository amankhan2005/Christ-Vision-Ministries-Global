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
    phone: '774-420-7610',
    mobile: '508-873-5711',
    email: 'info@christvisionministries.org',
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
export const telHref = (n = '') => `tel:+1${n.replace(/\D/g, '').replace(/^1/, '')}`;

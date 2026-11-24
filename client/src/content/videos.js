/**
 * Media page videos (YouTube). The YouTube video ID is the unique key.
 *
 * Provenance — nothing here is invented:
 *  - FEATURED_VIDEOS: the six videos chosen by the church (24 Nov 2026). Titles are YouTube's
 *    own (verified with YouTube oEmbed; all six are on the official CVM channel). Publication
 *    dates could not be verified without scraping YouTube, so none are shown. Video 4's
 *    YouTube title is the placeholder "My Video", so the neutral label "Watch Video 4" is used.
 *  - CHANNEL_VIDEOS: the 15 most recent uploads from the channel's public feed (fetched
 *    24 Nov 2026), with YouTube's titles and publication dates exactly as published.
 *  - category: assigned from the title (edit freely). '' = uncategorised.
 *
 * Thumbnails are YouTube's own (https://i.ytimg.com/vi/<id>/…). Live services stay on BoxCast.
 */
export const VIDEO_CATEGORIES = [
  { key: 'sunday-services', label: 'Sunday Services' },
  { key: 'special-services', label: 'Special Services' },
  { key: 'sermons', label: 'Sermons & Preaching' },
  { key: 'worship', label: 'Worship & Praise' },
  { key: 'ministry-highlights', label: 'Ministry Highlights' },
  { key: 'events', label: 'Events' },
];

export const FEATURED_VIDEOS = [
  {id: "E2INfjQpjn0", title: "YEAR-END THANKSGIVING AT CVM-GLOBAL.", category: "special-services",publishedAt: null},
  {id: "le1kixcFv4A", title: "Jesusstillheals@christvisionministries.org", category: "sermons",publishedAt: null},
  {id: "WCX9Xtrs_Xw", title: "Prophetic Encouragement for 2026. Be Strong & Embrace God.", category: "sermons",publishedAt: null},
  {id: "hNixLXm9EH0", title: "Watch Video 4", category: "",publishedAt: null, note: "YouTube title is the placeholder \"My Video\" — neutral label used"},
  {id: "-1126JHhzLA", title: "Empowering individuals@Vision Empowerment Foundation. LIB.", category: "ministry-highlights",publishedAt: null},
  {id: "7-705NdkbzE", title: "January 2025...Commitment and Higher Dimensions. Exodus 19:1-6. (@worshipandtheword)", category: "sermons",publishedAt: null},
];

export const CHANNEL_VIDEOS = [
  {id: "sX_0fu3cBEg", title: "Sunday Worship Service | April 26, 2026", category: "sunday-services",publishedAt: "2026-04-26"},
  {id: "1Pw-wWBF3LA", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-04-26"},
  {id: "Ql8wnrJ2Rxk", title: "Sunday Worship Service @ CVM | April 19, 2026", category: "sunday-services",publishedAt: "2026-04-20"},
  {id: "MfoOrIYaLEo", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-04-19"},
  {id: "Bu1_LLo1gr0", title: "Sunday Worship Service @ CVM | April 12, 2026", category: "sunday-services",publishedAt: "2026-04-13"},
  {id: "Cuos_TZ9ZQw", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-04-12"},
  {id: "ovyf-oOkt4g", title: "Easter Sunday Service @ CVM | April 5, 2026", category: "special-services",publishedAt: "2026-04-06"},
  {id: "glR-A4DPwEk", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-04-05"},
  {id: "ZjWhGfvmKsM", title: "Good Friday Service @ CVM | April 3, 2026", category: "special-services",publishedAt: "2026-04-04"},
  {id: "H7umTHAkXoU", title: "Good Friday Service @ CVM | April 3, 2026", category: "special-services",publishedAt: "2026-04-04"},
  {id: "fhQNY10zEmY", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-03-30"},
  {id: "77dOn7ZgMD0", title: "Sunday Worship Service @ CVM | March 15, 2026", category: "sunday-services",publishedAt: "2026-03-23"},
  {id: "jjaixtOqrNs", title: "Sunday Worship Service @ CVM | December 14, 2025", category: "sunday-services",publishedAt: "2026-03-16"},
  {id: "gn5LcRQccoQ", title: "Sunday Worship Service @ CVM | December 14, 2025", category: "sunday-services",publishedAt: "2026-03-09"},
  {id: "XrVbcvY0T08", title: "Sunday Worship Service @ CVM | December 14, 2025", category: "sunday-services",publishedAt: "2026-03-02"},
];

/** All videos: the church's six first (in their order), then the channel feed, newest first. */
export const VIDEOS = [...FEATURED_VIDEOS, ...CHANNEL_VIDEOS];
export const youtubeUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const thumbUrl = (id, size = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${size}.jpg`;

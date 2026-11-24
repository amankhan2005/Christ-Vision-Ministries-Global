/**
 * The approved design's fixed image spaces. Labels/ratios come from the design's
 * placeholders and image plan. Ministry and leader photos live on those records
 * (Ministry.heroImage, Leader.photo); everything else is a site-level slot
 * (SiteSettings.imageSlots[id]) managed under Admin → Image slots.
 */
export const IMAGE_SLOTS = [
  { id: 'hero-cathedral', section: 'Home · Hero', label: 'Worship gathering, hands raised in warm stage light', ratio: '16:9 landscape, 2560px+' },
  { id: 'about-main', section: 'Home · About', label: 'Sunday service, congregation in prayer', ratio: '4:5 portrait' },
  { id: 'about-detail', section: 'Home · About', label: 'Open Bible / hands, close detail', ratio: '1:1' },
  { id: 'place-ma', section: 'Home · Global Presence', label: 'CVM Massachusetts sanctuary or congregation', ratio: '3:2' },
  { id: 'place-lr', section: 'Home · Global Presence', label: 'CVM Global Liberia chapter gathering', ratio: '3:2' },
  { id: 'lead-makor', section: 'Home · Leadership', label: 'Pastor Moses Z. Makor — portrait', ratio: '3:4' },
  { id: 'vem-hero', section: 'Home · Vision Education Mission', label: 'Children in a classroom in Liberia, natural light', ratio: '16:9, 2560px+' },
  { id: 'vem-1', section: 'Home · VEM strip', label: 'Child reading or writing, close', ratio: '4:5' },
  { id: 'vem-2', section: 'Home · VEM strip', label: 'Teacher with students', ratio: '1:1' },
  { id: 'vem-3', section: 'Home · VEM strip', label: 'Community outreach / supplies distribution', ratio: '4:5' },
  { id: 'watch-online', section: 'Home · Worship & Events', label: 'Pastor preaching, sermon still', ratio: '4:5' },
];
export const slotLabel = (id) => IMAGE_SLOTS.find((s) => s.id === id)?.label || 'Photograph';

/** Per-ministry placeholder subjects from the design (by slug). */
export const MINISTRY_PHOTO_HINTS = {
  evangelism: 'Street or open-air evangelism, people in conversation',
  'music-ministry': 'Choir or worship band mid-song, stage light',
  'praise-dance-ministry': 'Praise dancers in motion, flowing garments',
  'childrens-ministry': 'VisionKids class, children engaged with teacher',
  'women-ministry': 'Women in fellowship or prayer circle',
  'men-ministry': 'Men’s fellowship gathering',
  'media-ministry': 'Camera / livestream desk during service',
  'usher-ministry': 'Ushers welcoming at the church door',
};

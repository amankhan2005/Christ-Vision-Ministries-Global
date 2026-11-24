import { GalleryItem, SiteSettings } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * YouTube integration without scraping:
 *  - Channel feed (public RSS, no key): the 15 most recent uploads.
 *  - YouTube Data API v3 (optional YOUTUBE_API_KEY): every public upload.
 *  - oEmbed (no key): title/thumbnail for a single video URL.
 * Titles, dates, descriptions and thumbnails always come from YouTube — nothing is invented.
 */
let fetchImpl = (...a) => fetch(...a);
export const setFetch = (fn) => { fetchImpl = fn || ((...a) => fetch(...a)); };

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
export function parseYouTubeId(input = '') {
  const s = String(input).trim();
  if (ID_RE.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
export const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const thumbUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

async function get(url, type = 'text') {
  let res;
  try {
    res = await fetchImpl(url, { headers: { 'User-Agent': 'cvm-website/1.0', Accept: type === 'json' ? 'application/json' : 'application/xml,text/xml,*/*' }, signal: AbortSignal.timeout(15000) });
  } catch (err) {
    throw new ApiError(502, `Could not reach YouTube: ${err.message}`);
  }
  if (res.status === 404 || res.status === 401 || res.status === 403) throw new ApiError(res.status === 404 ? 404 : 502, `YouTube returned ${res.status}`);
  if (!res.ok) throw new ApiError(502, `YouTube returned ${res.status}`);
  return type === 'json' ? res.json() : res.text();
}

const decode = (s = '') => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)); return m ? decode(m[1].trim()) : ''; };

/** Parse the public channel Atom feed. */
export function parseChannelFeed(xml) {
  const entries = xml.split('<entry>').slice(1).map((e) => e.split('</entry>')[0]);
  return {
    channelTitle: decode((xml.match(/<author>\s*<name>([\s\S]*?)<\/name>/) || [])[1] || ''),
    videos: entries.map((e) => ({
      youtubeId: tag(e, 'yt:videoId'),
      title: tag(e, 'title'),
      publishedAt: tag(e, 'published') || null,
      description: tag(e, 'media:description'),
    })).filter((v) => ID_RE.test(v.youtubeId)),
  };
}

export async function fetchChannelFeed(channelId) {
  return parseChannelFeed(await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`));
}

/** Every public upload via the Data API (uploads playlist). */
export async function fetchChannelViaApi(channelId, apiKey, max = 500) {
  const playlistId = `UU${channelId.slice(2)}`;
  const videos = [];
  let pageToken = '';
  let channelTitle = '';
  do {
    const u = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
    u.search = new URLSearchParams({ part: 'snippet,contentDetails', playlistId, maxResults: '50', key: apiKey, ...(pageToken ? { pageToken } : {}) });
    const data = await get(u.toString(), 'json');
    for (const it of data.items || []) {
      const sn = it.snippet || {};
      if (['Private video', 'Deleted video'].includes(sn.title)) continue;
      channelTitle ||= sn.channelTitle || '';
      videos.push({ youtubeId: it.contentDetails?.videoId || sn.resourceId?.videoId, title: sn.title || '', publishedAt: it.contentDetails?.videoPublishedAt || sn.publishedAt || null, description: sn.description || '' });
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken && videos.length < max);
  return { channelTitle, videos: videos.filter((v) => ID_RE.test(v.youtubeId || '')) };
}

export async function lookupVideo(input) {
  const id = parseYouTubeId(input);
  if (!id) throw ApiError.badRequest('That doesn’t look like a YouTube video link');
  const data = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`, 'json');
  return { youtubeId: id, url: watchUrl(id), title: data.title || '', channelTitle: data.author_name || '', thumbnail: thumbUrl(id) };
}

/**
 * Descriptions on the CVM channel are a template: "SERVICE DATE: / SCRIPTURE: /
 * SPEAKER:" (usually left empty) followed by a contact block (address, email,
 * web, text-to-give). The website shows contact details itself, so everything
 * from the contact block onward is dropped, as are empty template labels.
 * Filled-in lines (e.g. "SCRIPTURE: John 3:16") and any other text are kept.
 */
export function cleanDescription(text = '') {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim());
  const cut = lines.findIndex((l) => /^(OUR ADDRESS|ADDRESS|EMAIL|WEB|WEBSITE|GIVE|PHONE|TEL)\s*:/i.test(l));
  return (cut === -1 ? lines : lines.slice(0, cut))
    .filter((l) => l && !/^[A-Z][A-Z &/]{2,30}:\s*$/.test(l))
    .join('\n')
    .trim();
}

/** Suggested category from the title (admins can change it). */
export function suggestCategory(title = '') {
  const t = title.toLowerCase();
  if (/good friday|easter|christmas|anniversary|revival|crusade|convention|thanksgiving|watch ?night|new year|dedication|ordination|conference|retreat/.test(t)) return 'special-services';
  if (/sunday (worship )?service|worship service/.test(t)) return 'sunday-services';
  if (/sermon|message|preach|teaching|bible study/.test(t)) return 'sermons';
  if (/praise|worship|choir|music|song/.test(t)) return 'worship';
  if (/ministry|women|men|youth|children|kids|usher|evangel/.test(t)) return 'ministry-highlights';
  return '';
}

/**
 * Import channel videos as gallery items. New videos are added (published if
 * autoPublish); existing videos are never overwritten so admin edits survive.
 */
export async function syncChannel({ apiKey = process.env.YOUTUBE_API_KEY } = {}) {
  const settings = await SiteSettings.getSingleton();
  const channelId = settings.youtube?.channelId;
  if (!channelId) throw ApiError.badRequest('Set the YouTube channel ID in Settings first');
  const mode = apiKey ? 'api' : 'feed';
  const { channelTitle, videos } = apiKey ? await fetchChannelViaApi(channelId, apiKey) : await fetchChannelFeed(channelId);
  let added = 0;
  let existing = 0;
  for (const v of videos) {
    const r = await GalleryItem.updateOne(
      { 'video.youtubeId': v.youtubeId },
      {
        $setOnInsert: {
          type: 'video',
          title: v.title.slice(0, 160),
          description: cleanDescription(v.description).slice(0, 5000),
          publishedAt: v.publishedAt ? new Date(v.publishedAt) : undefined,
          category: suggestCategory(v.title),
          video: { provider: 'youtube', url: watchUrl(v.youtubeId), youtubeId: v.youtubeId, channelTitle },
          source: 'youtube-sync',
          status: settings.youtube?.autoPublish === false ? 'draft' : 'published',
          album: 'video',
        },
        $set: { syncedAt: new Date() },
      },
      { upsert: true },
    );
    if (r.upsertedCount) added += 1; else existing += 1;
  }
  const result = `${mode === 'api' ? 'Full channel (API)' : 'Latest uploads (feed)'}: ${videos.length} found, ${added} added, ${existing} already present`;
  await SiteSettings.updateOne({ key: 'site' }, { $set: { 'youtube.lastSyncAt': new Date(), 'youtube.lastSyncResult': result } });
  return { mode, found: videos.length, added, existing, channelTitle, message: result };
}

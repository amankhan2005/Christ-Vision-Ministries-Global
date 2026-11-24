import { adminApi } from './adminApi.js';
import { Badge, statusTone } from './ui.jsx';
import { fmtDate } from './util.js';
import { eventPath } from '../lib/paths.js';
import { Registrations } from './pages/Registrations.jsx';

const STATUS = { name: 'status', label: 'Status', type: 'select', options: [{ value: 'draft', label: 'Draft (hidden)' }, { value: 'published', label: 'Published' }] };
const STATUS_FILTER = { name: 'status', label: 'Status', options: ['draft', 'published'] };
const SEO = { name: 'seo', label: 'Search engine (SEO)', type: 'group', fields: [
  { name: 'title', label: 'SEO title', help: 'About 50–60 characters.' },
  { name: 'description', label: 'Meta description', type: 'textarea', rows: 2, help: 'About 150–160 characters.' },
] };
const statusCol = { label: 'Status', render: (i) => <Badge tone={statusTone(i.status)}>{i.status}</Badge> };
const BODY_HELP = 'Blank line = new paragraph. Start lines with "- " for a bulleted list. Wrap words in *asterisks* for the italic accent.';

export const RESOURCES = {
  events: {
    key: 'events', endpoint: 'events', title: 'Events', singular: 'Event',
    intro: 'Only published events appear on the site. Never publish an event without a confirmed date.',
    publicPath: (e) => eventPath(e.slug),
    filters: [STATUS_FILTER],
    columns: [
      { label: 'Title', path: 'title' },
      { label: 'Starts', render: (e) => fmtDate(e.startsAt) },
      { label: 'Registration', render: (e) => e.registration?.mode || 'none' },
      statusCol,
    ],
    defaults: { status: 'draft', timezone: 'America/New_York', registration: { mode: 'none' }, location: { name: '', address: '', online: false } },
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'slug', label: 'URL slug', help: 'Page address: /events/slug/. Leave blank to generate.' },
      { name: 'startsAt', label: 'Starts', type: 'datetime', required: true, help: 'In your computer’s time zone.' },
      { name: 'endsAt', label: 'Ends', type: 'datetime' },
      { name: 'allDay', label: 'All-day event', type: 'checkbox' },
      { name: 'timezone', label: 'Display time zone', type: 'select', options: [{ value: 'America/New_York', label: 'Massachusetts (ET)' }, { value: 'Africa/Monrovia', label: 'Liberia (GMT)' }] },
      { name: 'summary', label: 'Summary', type: 'textarea', rows: 2 },
      { name: 'description', label: 'Description', type: 'textarea', rows: 8, help: BODY_HELP },
      { name: 'location', label: 'Location', type: 'group', fields: [
        { name: 'name', label: 'Venue name' }, { name: 'address', label: 'Address' },
        { name: 'online', label: 'Online event', type: 'checkbox' }, { name: 'url', label: 'Online link' },
      ] },
      { name: 'registration', label: 'Registration', type: 'group', fields: [
        { name: 'mode', label: 'Mode', type: 'select', options: [{ value: 'none', label: 'No registration' }, { value: 'form', label: 'Registration form on this site' }, { value: 'link', label: 'External link' }] },
        { name: 'url', label: 'External registration link' },
        { name: 'capacity', label: 'Capacity (people incl. guests)', type: 'number' },
        { name: 'closesAt', label: 'Registration closes', type: 'datetime' },
      ] },
      { name: 'image', label: 'Event image', type: 'image' },
      { name: 'featured', label: 'Featured', type: 'checkbox' },
      SEO,
      STATUS,
    ],
    extra: (e, notify) => (e.registration?.mode === 'form' ? <Registrations event={e} notify={notify} /> : null),
  },
  announcements: {
    key: 'announcements', endpoint: 'announcements', title: 'Announcements', singular: 'Announcement',
    intro: 'Active announcements appear as a small dismissible notice at the bottom of every page.',
    filters: [{ name: 'active', label: 'Active', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }],
    columns: [
      { label: 'Title', path: 'title' },
      { label: 'Active', render: (a) => (a.active ? <Badge tone="ok">Active</Badge> : <Badge>Off</Badge>) },
      { label: 'Starts', render: (a) => fmtDate(a.startsAt) },
      { label: 'Ends', render: (a) => fmtDate(a.endsAt) },
      { label: 'Priority', path: 'priority' },
    ],
    titleField: 'title',
    defaults: { active: true, placement: 'banner', priority: 0 },
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'priority', label: 'Priority (higher shows first)', type: 'number' },
      { name: 'body', label: 'Text', type: 'textarea', rows: 2 },
      { name: 'link', label: 'Link', type: 'group', fields: [{ name: 'label', label: 'Link label' }, { name: 'href', label: 'Link URL or path (e.g. /events/)' }] },
      { name: 'startsAt', label: 'Show from', type: 'datetime' },
      { name: 'endsAt', label: 'Show until', type: 'datetime' },
      { name: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
};

export const formatMoney = (cents, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

export const formatDateTime = (d, tz = 'America/New_York') =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short', timeZone: tz }).format(new Date(d));

export const formatDate = (d, tz = 'America/New_York') =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: tz }).format(new Date(d));

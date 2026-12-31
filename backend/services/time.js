const DAY = 24 * 60 * 60 * 1000;
const IST_OFFSET = 330 * 60 * 1000;

const toIndia = (date) => new Date(date.getTime() + IST_OFFSET);

export const indiaHour = (date) => toIndia(date).getUTCHours();

export const indiaMinutes = (date) => indiaHour(date) * 60 + toIndia(date).getUTCMinutes();

export const daysApart = (from, to) =>
  Math.floor(toIndia(to).getTime() / DAY) - Math.floor(toIndia(from).getTime() / DAY);

export const daysAgo = (days) => new Date(Date.now() - days * DAY);

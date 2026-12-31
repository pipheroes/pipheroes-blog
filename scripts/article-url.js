const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getArticlePath(date, slug) {
  if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
    throw new Error("Article date must use YYYY-MM-DD format.");
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new Error("Article date must be a valid calendar date.");
  }

  if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) {
    throw new Error("Article slug must contain lowercase letters, numbers, and single hyphens.");
  }

  const year = date.slice(0, 4);
  const month = date.slice(5, 7);
  return `/${year}/${month}/${slug}.html`;
}

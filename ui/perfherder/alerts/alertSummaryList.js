export const ALERTS_PAGE_SIZE = 10;

// Replace the list when loading page 1, otherwise append the new page,
// skipping summaries that are already present (matched by id) so alerts
// that shifted between pages don't show up twice.
export const mergeAlertSummaries = (previous, incoming, pg) => {
  if (pg <= 1) {
    return incoming;
  }
  const seen = new Set(previous.map((summary) => summary.id));
  const fresh = [];
  incoming.forEach((summary) => {
    if (!seen.has(summary.id)) {
      seen.add(summary.id);
      fresh.push(summary);
    }
  });
  return fresh.length ? [...previous, ...fresh] : previous;
};

export const getTotalPages = (totalCount) =>
  Math.ceil(totalCount / ALERTS_PAGE_SIZE);

export const hasMoreAlertPages = (pg, totalCount) =>
  pg < getTotalPages(totalCount);

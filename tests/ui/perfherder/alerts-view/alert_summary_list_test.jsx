import {
  ALERTS_PAGE_SIZE,
  getTotalPages,
  hasMoreAlertPages,
  mergeAlertSummaries,
} from '../../../../ui/perfherder/alerts/alertSummaryList';

const summaries = (...ids) => ids.map((id) => ({ id }));

describe('mergeAlertSummaries', () => {
  test('replaces the list when loading page 1', () => {
    expect(mergeAlertSummaries(summaries(1, 2), summaries(3, 4), 1)).toEqual(
      summaries(3, 4),
    );
  });

  test('appends when loading a later page', () => {
    expect(mergeAlertSummaries(summaries(1, 2), summaries(3, 4), 2)).toEqual(
      summaries(1, 2, 3, 4),
    );
  });

  test('dedupes by id when appending', () => {
    expect(mergeAlertSummaries(summaries(1, 2), summaries(2, 3), 2)).toEqual(
      summaries(1, 2, 3),
    );
  });

  test('dedupes within the incoming page', () => {
    expect(mergeAlertSummaries(summaries(1), summaries(2, 2), 2)).toEqual(
      summaries(1, 2),
    );
  });

  test('returns the same array when nothing new arrives', () => {
    const previous = summaries(1, 2);
    expect(mergeAlertSummaries(previous, summaries(1, 2), 3)).toBe(previous);
  });

  test('does not mutate its inputs', () => {
    const previous = summaries(1);
    const incoming = summaries(2);
    mergeAlertSummaries(previous, incoming, 2);
    expect(previous).toEqual(summaries(1));
    expect(incoming).toEqual(summaries(2));
  });
});

describe('page counting', () => {
  test('uses a page size of 10', () => {
    expect(ALERTS_PAGE_SIZE).toBe(10);
    expect(getTotalPages(21)).toBe(3);
    expect(getTotalPages(0)).toBe(0);
  });

  test('hasMoreAlertPages is false on the last page', () => {
    expect(hasMoreAlertPages(1, 25)).toBe(true);
    expect(hasMoreAlertPages(2, 25)).toBe(true);
    expect(hasMoreAlertPages(3, 25)).toBe(false);
    expect(hasMoreAlertPages(1, 10)).toBe(false);
    expect(hasMoreAlertPages(1, 0)).toBe(false);
  });
});

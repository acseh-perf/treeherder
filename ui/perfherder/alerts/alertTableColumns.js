import { browsertimeId } from '../perf-helpers/constants';

// Columns of the alerts table that users can hide. The select, star/graph and
// Test columns are always shown.
export const hideableAlertColumns = [
  { key: 'Platform', label: 'Platform' },
  { key: 'DebuggingInformation', label: 'Debug Tools (browsertime)' },
  { key: 'NoiseProfile', label: 'Information' },
  { key: 'TagsOptions', label: 'Tags & Options' },
  { key: 'Magnitude', label: 'Magnitude of Change' },
  { key: 'Confidence', label: 'Confidence' },
];

export const HIDDEN_ALERT_COLUMNS_STORAGE_KEY = 'perfherder.alerts.hiddenColumns';

const knownKeys = new Set(hideableAlertColumns.map(({ key }) => key));

export const loadHiddenAlertColumns = () => {
  try {
    const stored = JSON.parse(
      localStorage.getItem(HIDDEN_ALERT_COLUMNS_STORAGE_KEY),
    );
    // ignore anything we don't recognise (old keys, hand-edited values)
    return Array.isArray(stored)
      ? stored.filter((key) => knownKeys.has(key))
      : [];
  } catch {
    // localStorage is disabled or the value isn't valid JSON
    return [];
  }
};

export const saveHiddenAlertColumns = (hiddenColumns) => {
  try {
    localStorage.setItem(
      HIDDEN_ALERT_COLUMNS_STORAGE_KEY,
      JSON.stringify(hiddenColumns),
    );
  } catch {
    // localStorage is disabled/full: the choice still applies to this visit
  }
};

export const isColumnVisible = (hiddenColumns, key) =>
  !hiddenColumns.includes(key);

// Number of <td>s in an alert row, used for colSpan on full-width rows.
export const visibleAlertColumnCount = (hiddenColumns, framework) => {
  const fixedColumns = 3; // select, star/graph, Test
  return (
    fixedColumns +
    hideableAlertColumns.filter(
      ({ key }) =>
        isColumnVisible(hiddenColumns, key) &&
        (key !== 'DebuggingInformation' || framework === browsertimeId),
    ).length
  );
};

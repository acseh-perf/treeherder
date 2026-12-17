import { fireEvent, render, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import AlertsViewControls from '../../../../ui/perfherder/alerts/AlertsViewControls';
import {
  HIDDEN_ALERT_COLUMNS_STORAGE_KEY,
  loadHiddenAlertColumns,
  saveHiddenAlertColumns,
  visibleAlertColumnCount,
} from '../../../../ui/perfherder/alerts/alertTableColumns';
import { browsertimeId } from '../../../../ui/perfherder/perf-helpers/constants';
import optionCollectionMap from '../../mock/optionCollectionMap';
import testAlertSummaries from '../../mock/alert_summaries';
import testPerformanceTags from '../../mock/performance_tags';
import repos from '../../mock/repositories';

const testUser = {
  username: 'mozilla-ldap/test_user@mozilla.com',
  isLoggedIn: true,
  isStaff: true,
  email: 'test_user@mozilla.com',
};

beforeEach(() => {
  localStorage.clear();
});

describe('hidden column storage', () => {
  test('nothing stored means every column is shown', () => {
    expect(loadHiddenAlertColumns()).toEqual([]);
  });

  test('round-trips through localStorage', () => {
    saveHiddenAlertColumns(['Confidence', 'NoiseProfile']);
    expect(loadHiddenAlertColumns()).toEqual(['Confidence', 'NoiseProfile']);
  });

  test('ignores unknown keys and invalid values', () => {
    localStorage.setItem(
      HIDDEN_ALERT_COLUMNS_STORAGE_KEY,
      JSON.stringify(['Confidence', 'Test', 'bogus']),
    );
    // the Test column can never be hidden
    expect(loadHiddenAlertColumns()).toEqual(['Confidence']);

    localStorage.setItem(HIDDEN_ALERT_COLUMNS_STORAGE_KEY, '{not json');
    expect(loadHiddenAlertColumns()).toEqual([]);

    localStorage.setItem(HIDDEN_ALERT_COLUMNS_STORAGE_KEY, '"Confidence"');
    expect(loadHiddenAlertColumns()).toEqual([]);
  });

  test('does not throw when localStorage is unavailable', () => {
    const getItem = jest
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('SecurityError');
      });
    const setItem = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

    expect(loadHiddenAlertColumns()).toEqual([]);
    expect(() => saveHiddenAlertColumns(['Confidence'])).not.toThrow();

    getItem.mockRestore();
    setItem.mockRestore();
  });

  test('counts visible columns, Debug Tools only for browsertime', () => {
    expect(visibleAlertColumnCount([], 1)).toBe(8);
    expect(visibleAlertColumnCount([], browsertimeId)).toBe(9);
    expect(
      visibleAlertColumnCount(['Confidence', 'NoiseProfile', 'TagsOptions'], 1),
    ).toBe(5);
    expect(visibleAlertColumnCount(['DebuggingInformation'], 1)).toBe(8);
    expect(
      visibleAlertColumnCount(['DebuggingInformation'], browsertimeId),
    ).toBe(8);
  });
});

const alertsViewControls = () =>
  render(
    <MemoryRouter initialEntries={['/alerts']}>
      <AlertsViewControls
        validated={{ updateParams: () => {} }}
        isListMode
        alertSummaries={testAlertSummaries}
        issueTrackers={[]}
        optionCollectionMap={optionCollectionMap}
        fetchAlertSummaries={() => {}}
        updateViewState={() => {}}
        user={testUser}
        projects={repos}
        filters={{
          filterText: '',
          hideDownstream: false,
          hideAssignedToOthers: false,
          framework: { name: 'talos', id: 1 },
          status: 'untriaged',
          bugResolution: 'all bug resolutions',
          changeType: 'all types',
          severity: [],
        }}
        frameworks={[{ id: 1, name: 'talos' }]}
        frameworkOptions={[
          { id: -1, name: 'all' },
          { id: 1, name: 'talos' },
        ]}
        setFiltersState={() => {}}
        performanceTags={testPerformanceTags}
        pageNums={[]}
      />
    </MemoryRouter>,
  );

const firstSummary = testAlertSummaries[0];
const firstAlertId = firstSummary.alerts[0].id;

// header row of the first summary's table
const headerTexts = (view) => {
  const table = view
    .getByTestId(firstAlertId.toString())
    .closest('table');
  return Array.from(table.querySelectorAll('th')).map((th) =>
    th.textContent.trim(),
  );
};

const cellCount = (view) =>
  view.getByTestId(firstAlertId.toString()).querySelectorAll('td').length;

const openPicker = (view) => {
  fireEvent.click(view.getByTestId('alert-columns-toggle'));
  return view.getByText('Show columns').closest('.dropdown-menu');
};

describe('column picker', () => {
  test('all columns are shown by default', () => {
    const view = alertsViewControls();

    expect(headerTexts(view)).toEqual(
      expect.arrayContaining([
        'Platform',
        'Information',
        'Tags & Options',
        'Magnitude of Change',
        'Confidence',
      ]),
    );
    expect(cellCount(view)).toBe(8);
    // a single picker in the filter row at the top, right after the
    // "Hide downstream" button, not one per summary table
    const toggle = view.getByTestId('alert-columns-toggle');
    expect(toggle.closest('table')).toBeNull();
    const row = view.getByTestId('filter-controls-row');
    expect(row.contains(toggle)).toBe(true);
    const buttons = Array.from(row.querySelectorAll('button'));
    const hideDownstream = view.getByText(
      'Hide downstream, reassigned, invalid & infra',
    );
    // last control of the row: after "Hide downstream" (and "My alerts"
    // when logged in, as here)
    expect(buttons.indexOf(toggle)).toBeGreaterThan(
      buttons.indexOf(hideDownstream),
    );
    expect(buttons[buttons.length - 1]).toBe(toggle);
    expect(toggle).toHaveAccessibleName('Columns');
    expect(view.queryByTestId('alert-columns-count')).toBeNull();
  });

  test('hiding columns removes their headers and cells in every summary and is remembered', () => {
    const view = alertsViewControls();
    const menu = openPicker(view);

    fireEvent.click(within(menu).getByLabelText('Information'));
    fireEvent.click(within(menu).getByLabelText('Tags & Options'));
    fireEvent.click(within(menu).getByLabelText('Confidence'));

    const headers = headerTexts(view);
    expect(headers).not.toContain('Information');
    expect(headers).not.toContain('Tags & Options');
    expect(headers).not.toContain('Confidence');
    expect(headers).toContain('Platform');
    expect(headers).toContain('Magnitude of Change');
    expect(cellCount(view)).toBe(5);

    // every summary follows the same choice (the browsertime one also
    // keeps its Debug Tools column)
    const hidden = ['NoiseProfile', 'TagsOptions', 'Confidence'];
    testAlertSummaries.forEach((summary) => {
      const row = view.getByTestId(summary.alerts[0].id.toString());
      expect(row.querySelectorAll('td')).toHaveLength(
        visibleAlertColumnCount(hidden, summary.framework),
      );
    });
    expect(
      testAlertSummaries.some((summary) => summary.framework === browsertimeId),
    ).toBe(true);

    expect(view.getByTestId('alert-columns-toggle')).toHaveAccessibleName(
      'Columns (3 hidden)',
    );
    expect(view.getByTestId('alert-columns-count')).toHaveTextContent('3');
    expect(
      JSON.parse(localStorage.getItem(HIDDEN_ALERT_COLUMNS_STORAGE_KEY)),
    ).toEqual(['NoiseProfile', 'TagsOptions', 'Confidence']);

    // a fresh visit picks the choice up again
    view.unmount();
    const nextVisit = alertsViewControls();
    expect(headerTexts(nextVisit)).not.toContain('Confidence');
    expect(cellCount(nextVisit)).toBe(5);
  });

  test('ticking a hidden column shows it again', () => {
    saveHiddenAlertColumns(['Confidence']);
    const view = alertsViewControls();
    const menu = openPicker(view);

    expect(within(menu).getByLabelText('Confidence')).not.toBeChecked();
    fireEvent.click(within(menu).getByLabelText('Confidence'));

    expect(headerTexts(view)).toContain('Confidence');
    expect(loadHiddenAlertColumns()).toEqual([]);
  });

  test('Show all columns resets the choice', () => {
    saveHiddenAlertColumns(['Confidence', 'Platform']);
    const view = alertsViewControls();
    const menu = openPicker(view);

    fireEvent.click(within(menu).getByText('Show all columns'));

    expect(cellCount(view)).toBe(8);
    expect(loadHiddenAlertColumns()).toEqual([]);
    // react-bootstrap marks disabled items with aria-disabled
    expect(within(menu).getByText('Show all columns')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

import { act, fireEvent, render, waitFor } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { MemoryRouter } from 'react-router';

import { endpoints } from '../../../../ui/perfherder/perf-helpers/constants';
import { getApiUrl } from '../../../../ui/helpers/url';
import AlertsView from '../../../../ui/perfherder/alerts/AlertsView';
import repos from '../../mock/repositories';
import testAlertSummaries from '../../mock/alert_summaries';
import testPerformanceTags from '../../mock/performance_tags';

// These tests cover INFINITE_SCROLL = true in AlertsView.jsx.

const testUser = {
  username: 'mozilla-ldap/test_user@mozilla.com',
  isLoggedIn: true,
  isStaff: true,
  email: 'test_user@mozilla.com',
};

const frameworks = [
  { id: 1, name: 'talos' },
  { id: 13, name: 'browsertime' },
];

// Page 1 is the fixture as-is; later pages are copies with shifted summary
// and alert ids so every page renders distinct test ids.
const ID_OFFSET = 1000000;
const pageOf = (pg) =>
  testAlertSummaries.map((summary) => {
    const offset = (pg - 1) * ID_OFFSET;
    return {
      ...summary,
      id: summary.id + offset,
      alerts: summary.alerts.map((alert) => ({
        ...alert,
        id: alert.id + offset,
        summary_id: alert.summary_id + offset,
      })),
      related_alerts: [],
    };
  });

const summaryTitle = (id) => `alert summary ${id} title`;
const firstSummaryOfPage = (pg) => pageOf(pg)[0].id;

// --- IntersectionObserver mock: tests decide when the sentinel is "visible"
let observers = [];
class MockIntersectionObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.targets = [];
    this.disconnected = false;
    observers.push(this);
  }

  observe(target) {
    this.targets.push(target);
  }

  unobserve() {}

  disconnect() {
    this.disconnected = true;
  }
}

const activeObservers = () => observers.filter((o) => !o.disconnected);

const scrollSentinelIntoView = () => {
  const [observer] = activeObservers();
  if (!observer) {
    throw new Error('no active IntersectionObserver');
  }
  act(() => {
    observer.callback(
      observer.targets.map((target) => ({ target, isIntersecting: true })),
    );
  });
};

// --- API mock: list pages, single-summary refreshes and gated responses
let totalCount;
let lastPageServed;
let gates;
let listRequests;

const gate = (pg) => {
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  gates[pg] = { promise, release };
  return gates[pg];
};

const alertSummaryResponse = async (url) => {
  const params = new URL(url, 'http://localhost').searchParams;
  const id = params.get('id');
  if (id) {
    const summary = [1, 2, 3, 4, 5]
      .flatMap(pageOf)
      .find((item) => item.id === Number(id));
    return { count: 1, next: null, previous: null, results: [summary] };
  }
  const pg = Number(params.get('page'));
  listRequests.push(url);
  if (gates[pg]) {
    await gates[pg].promise;
  }
  if (pg > lastPageServed) {
    return { status: 404, body: { detail: 'Invalid page.' } };
  }
  return {
    count: totalCount,
    next: null,
    previous: null,
    results: pageOf(pg),
  };
};

beforeAll(() => {
  global.IntersectionObserver = MockIntersectionObserver;
});

afterAll(() => {
  delete global.IntersectionObserver;
});

beforeEach(() => {
  observers = [];
  gates = {};
  listRequests = [];
  totalCount = 25; // 3 pages of 10
  lastPageServed = 3;

  fetchMock.mock(getApiUrl(endpoints.issueTrackers), []);
  fetchMock.mock(getApiUrl('/optioncollectionhash/'), []);
  fetchMock.mock(getApiUrl(endpoints.performanceTags), testPerformanceTags);
  fetchMock.mock(`begin:${getApiUrl(`${endpoints.alert}bulk-update/`)}`, {});
  fetchMock.mock(
    `begin:${getApiUrl(endpoints.alertSummary)}`,
    alertSummaryResponse,
  );
});

afterEach(() => {
  fetchMock.reset();
});

const alertsView = (search = '') =>
  render(
    <MemoryRouter initialEntries={[`/alerts${search}`]}>
      <AlertsView
        user={testUser}
        projects={repos}
        frameworks={frameworks}
        performanceTags={testPerformanceTags}
      />
    </MemoryRouter>,
  );

const renderFirstPage = async () => {
  const view = alertsView();
  await view.findByTestId(summaryTitle(firstSummaryOfPage(1)));
  await waitFor(() => expect(activeObservers()).toHaveLength(1));
  return view;
};

const loadPage = async (view, pg) => {
  scrollSentinelIntoView();
  await view.findByTestId(summaryTitle(firstSummaryOfPage(pg)));
};

describe('appending pages', () => {
  test('scrolling the sentinel into view appends the next page', async () => {
    const view = await renderFirstPage();
    const { getByTestId, queryByTestId } = view;

    expect(getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 1 of 3 · 3 summaries loaded',
    );
    expect(activeObservers()[0].options.rootMargin).toBe('400px 0px');

    await loadPage(view, 2);

    // page 1 is still there, page 2 follows it
    pageOf(1).forEach((summary) =>
      expect(getByTestId(summaryTitle(summary.id))).toBeInTheDocument(),
    );
    pageOf(2).forEach((summary) =>
      expect(getByTestId(summaryTitle(summary.id))).toBeInTheDocument(),
    );
    expect(getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 2 of 3 · 6 summaries loaded',
    );
    expect(listRequests[1]).toContain('page=2');
    expect(queryByTestId('alerts-load-more-sentinel')).toBeInTheDocument();
  });

  test('the Load more button appends the next page', async () => {
    const { getByText, findByTestId, getByTestId } = await renderFirstPage();

    fireEvent.click(getByText('Load more'));

    await findByTestId(summaryTitle(firstSummaryOfPage(2)));
    expect(getByTestId(summaryTitle(firstSummaryOfPage(1)))).toBeInTheDocument();
  });

  test('shows a spinner in the sentinel and does not double-load', async () => {
    const view = await renderFirstPage();
    const page2 = gate(2);

    scrollSentinelIntoView();
    // the observer is torn down while a page is loading
    await waitFor(() => expect(activeObservers()).toHaveLength(0));
    expect(view.queryByText('Load more')).not.toBeInTheDocument();
    expect(listRequests.filter((url) => url.includes('page=2'))).toHaveLength(
      1,
    );

    await act(async () => page2.release());
    await view.findByTestId(summaryTitle(firstSummaryOfPage(2)));
  });

  test('the sentinel goes away after the last page', async () => {
    const view = await renderFirstPage();

    await loadPage(view, 2);
    await waitFor(() => expect(activeObservers()).toHaveLength(1));
    await loadPage(view, 3);

    await waitFor(() =>
      expect(
        view.queryByTestId('alerts-load-more-sentinel'),
      ).not.toBeInTheDocument(),
    );
    expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 3 of 3 · 9 summaries loaded',
    );
  });

  test('a 404 past the end stops loading and keeps what was loaded', async () => {
    totalCount = 50; // claims 5 pages...
    lastPageServed = 2; // ...but page 3 is gone
    const view = await renderFirstPage();

    await loadPage(view, 2);
    await waitFor(() => expect(activeObservers()).toHaveLength(1));
    scrollSentinelIntoView();

    await waitFor(() =>
      expect(
        view.queryByTestId('alerts-load-more-sentinel'),
      ).not.toBeInTheDocument(),
    );
    expect(
      view.getByTestId(summaryTitle(firstSummaryOfPage(1))),
    ).toBeInTheDocument();
    expect(
      view.getByTestId(summaryTitle(firstSummaryOfPage(2))),
    ).toBeInTheDocument();
    expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 2 of 5',
    );
  });
});

describe('selection across pages', () => {
  test('alert and select-all checkboxes on earlier pages survive appending', async () => {
    const view = await renderFirstPage();
    const [first, second] = pageOf(1);

    // tick one alert in the first summary and "select all" in the second
    fireEvent.click(view.getByTestId(`alert ${first.alerts[0].id} checkbox`));
    fireEvent.click(view.getByTestId(`alert summary ${second.id} checkbox`));
    expect(view.getByTestId(`alert ${first.alerts[0].id} checkbox`)).toBeChecked();
    expect(view.getByTestId(`alert summary ${second.id} checkbox`)).toBeChecked();

    await loadPage(view, 2);
    await waitFor(() => expect(activeObservers()).toHaveLength(1));
    await loadPage(view, 3);

    expect(view.getByTestId(`alert ${first.alerts[0].id} checkbox`)).toBeChecked();
    expect(
      view.getByTestId(`alert ${first.alerts[1].id} checkbox`),
    ).not.toBeChecked();
    expect(view.getByTestId(`alert summary ${second.id} checkbox`)).toBeChecked();
    second.alerts.forEach((alert) =>
      expect(view.getByTestId(`alert ${alert.id} checkbox`)).toBeChecked(),
    );
    // newly loaded summaries start unselected
    expect(
      view.getByTestId(`alert summary ${firstSummaryOfPage(3)} checkbox`),
    ).not.toBeChecked();
  });
});

describe('triage after several pages', () => {
  test('an in-place triage action on a later page keeps all loaded pages', async () => {
    const view = await renderFirstPage();
    await loadPage(view, 2);
    await waitFor(() => expect(activeObservers()).toHaveLength(1));
    await loadPage(view, 3);

    const target = pageOf(2)[0];
    fireEvent.click(view.getByTestId(`alert ${target.alerts[0].id} checkbox`));
    fireEvent.click(await view.findByText('Acknowledge'));

    // the summary is refreshed by id...
    await waitFor(() =>
      expect(
        fetchMock
          .calls()
          .some(([url]) => url.includes(`id=${target.id}`)),
      ).toBe(true),
    );
    // ...without reloading the list
    expect(listRequests).toHaveLength(3);
    expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
      '9 summaries loaded',
    );
  });

  test('a triage action that refreshes the whole list starts over at page 1', async () => {
    const view = await renderFirstPage();
    await loadPage(view, 2);

    // 69530 is the triaged alert in the fixture, so the panel offers Reset,
    // which calls fetchAlertSummaries(undefined, false)
    fireEvent.click(view.getByTestId('alert 69530 checkbox'));
    fireEvent.click(await view.findByText('Reset'));

    await waitFor(() =>
      expect(
        view.queryByTestId(summaryTitle(firstSummaryOfPage(2))),
      ).not.toBeInTheDocument(),
    );
    expect(listRequests[listRequests.length - 1]).toContain('page=1');
    expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 1 of 3 · 3 summaries loaded',
    );
    expect(view.getByTestId('alerts-load-more-sentinel')).toBeInTheDocument();

    // and scrolling continues from page 2 again
    await waitFor(() => expect(activeObservers()).toHaveLength(1));
    await loadPage(view, 2);
    expect(listRequests[listRequests.length - 1]).toContain('page=2');
  });
});

describe('resetting', () => {
  test('a filter change resets to page 1 and drops an in-flight next page', async () => {
    const view = await renderFirstPage();
    const page2 = gate(2);

    scrollSentinelIntoView();
    await waitFor(() => expect(listRequests).toHaveLength(2));

    fireEvent.click(
      view.getByText('Hide downstream, reassigned, invalid & infra'),
    );
    await waitFor(() =>
      expect(listRequests[listRequests.length - 1]).toContain(
        'hide_related_and_invalid=true',
      ),
    );
    await waitFor(() =>
      expect(view.queryByTestId('alerts-page-counter')).toHaveTextContent(
        'Page 1 of 3',
      ),
    );

    // the stale page 2 response arrives after the reset and must be ignored
    await act(async () => page2.release());
    await act(async () => {});

    expect(
      view.queryByTestId(summaryTitle(firstSummaryOfPage(2))),
    ).not.toBeInTheDocument();
    expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
      'Page 1 of 3 · 3 summaries loaded',
    );
  });

  test('Load more cannot be clicked while a reset is loading', async () => {
    const view = await renderFirstPage();
    await loadPage(view, 2);

    const reset = gate(1);
    fireEvent.click(view.getByTestId('alert 69530 checkbox'));
    fireEvent.click(await view.findByText('Reset'));
    await waitFor(() =>
      expect(listRequests[listRequests.length - 1]).toContain('page=1'),
    );

    // clicking Load more now would append page 3 to the stale list and make
    // the reset response look superseded
    expect(view.queryByText('Load more')).not.toBeInTheDocument();

    await act(async () => reset.release());
    await waitFor(() =>
      expect(view.getByTestId('alerts-page-counter')).toHaveTextContent(
        'Page 1 of 3 · 3 summaries loaded',
      ),
    );
  });
});

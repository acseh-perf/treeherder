
import { fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import AlertHeaderTitle from '../../../../ui/perfherder/alerts/AlertHeaderTitle';
import { getTitle } from '../../../../ui/perfherder/perf-helpers/helpers';
import testAlertSummaries from '../../mock/alert_summaries_with_critical_tests.json';

const frameworks = [
  {
    id: 15,
    name: 'mozperftest',
  },
  {
    id: 13,
    name: 'browsertime',
  },
];

const alertHeaderTitleTest = (alertSummary) => {
  return render(
    <MemoryRouter initialEntries={['/alerts']}>
      <AlertHeaderTitle alertSummary={alertSummary} frameworks={frameworks} />
    </MemoryRouter>,
  );
};

test("Critical badge is displayed near alert summary for 'newssite-applink a55' test", async () => {
  const { findByText } = alertHeaderTitleTest(testAlertSummaries[0]);

  const criticalTag = await waitFor(() => findByText('Critical'));

  expect(criticalTag.textContent).toBe('Critical');
});

test("Critical badge is displayed near alert summary for 'speedometer3 score windows11 shippable' test", async () => {
  const { findByText } = alertHeaderTitleTest(testAlertSummaries[1]);

  const criticalTag = await waitFor(() => findByText('Critical'));

  expect(criticalTag.textContent).toBe('Critical');
});

test('Sub-critical badge is displayed for a sub-critical summary', async () => {
  const { findByText } = alertHeaderTitleTest({
    ...testAlertSummaries[0],
    severity: 'subcritical',
  });

  const severityTag = await waitFor(() => findByText('Subcritical'));

  expect(severityTag.textContent).toBe('Subcritical');
});

test('Critical badge is not displayed for a normal summary', async () => {
  const { queryByText, findByText } = alertHeaderTitleTest({
    ...testAlertSummaries[0],
    severity: 'normal',
  });

  await waitFor(() => findByText(/Alert #/));

  expect(queryByText('Critical')).toBeNull();
});

test('Regression badge is displayed for a summary with change_type regression', async () => {
  const { findByText } = alertHeaderTitleTest({
    ...testAlertSummaries[0],
    change_type: 'regression',
  });

  const changeTypeTag = await findByText('Regression');

  expect(changeTypeTag.textContent).toBe('Regression');
});

test('Improvement badge is displayed for a summary with change_type improvement', async () => {
  const { findByText } = alertHeaderTitleTest({
    ...testAlertSummaries[0],
    change_type: 'improvement',
  });

  const changeTypeTag = await findByText('Improvement');

  expect(changeTypeTag.textContent).toBe('Improvement');
});

test('No change type badge is displayed when change_type is missing', async () => {
  const { queryByText, findByText } = alertHeaderTitleTest({
    ...testAlertSummaries[0],
    change_type: undefined,
  });

  await findByText(/Alert #/);

  expect(queryByText('Regression')).toBeNull();
  expect(queryByText('Improvement')).toBeNull();
});

describe('collapsible summary title', () => {
  const summary = testAlertSummaries[0];
  const shortTitle = `Alert #${summary.id} - ${summary.repository}`;
  const fullTitle = getTitle(summary);

  test('shows only the alert id and repository by default', () => {
    const { getByTestId } = alertHeaderTitleTest(summary);
    const text = getByTestId(`alert summary ${summary.id} title text`);

    expect(text.textContent.trim()).toBe(shortTitle);
    expect(text).not.toHaveTextContent(fullTitle);
    // the full title is still available on hover
    expect(text).toHaveAttribute('title', fullTitle);
    expect(
      getByTestId(`alert summary ${summary.id} title toggle`),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  test('the toggle expands and collapses the full title', () => {
    const { getByTestId } = alertHeaderTitleTest(summary);
    const text = getByTestId(`alert summary ${summary.id} title text`);
    const toggle = getByTestId(`alert summary ${summary.id} title toggle`);

    fireEvent.click(toggle);
    expect(text.textContent.trim()).toBe(`${shortTitle} - ${fullTitle}`);
    expect(text).not.toHaveAttribute('title');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('Hide full summary title');

    fireEvent.click(toggle);
    expect(text.textContent.trim()).toBe(shortTitle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('the toggle is not inside the summary link', () => {
    const { getByTestId } = alertHeaderTitleTest(summary);

    expect(
      getByTestId(`alert summary ${summary.id} title toggle`).closest('a'),
    ).toBeNull();
  });
});

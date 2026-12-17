import { fireEvent, render } from '@testing-library/react';
import upperFirst from 'lodash/upperFirst';

import FilterControls from '../../../ui/shared/FilterControls';

const props = {
  dropdownOptions: [
    {
      options: ['untriaged', 'all statuses'],
      selectedItem: 'untriaged',
      updateData: () => {},
      namespace: 'status',
    },
  ],
  multiSelectDropdowns: [
    {
      options: ['critical'],
      selectedItems: [],
      updateData: () => {},
      namespace: 'severity',
      defaultLabel: 'all severities',
    },
  ],
  filterOptions: [
    {
      text: 'Hide downstream, reassigned, invalid & infra',
      state: false,
      stateName: 'hideDownstream',
      disable: false,
    },
  ],
  updateFilterText: () => {},
  updateFilter: () => {},
  filteredTextValue: '',
  dropdownCol: true,
};

const rowOf = (element) => element.closest('.row');

test('singleRow puts dropdowns, the text filter and toggle buttons in one row', () => {
  const { getByText, getByRole } = render(<FilterControls {...props} singleRow />);

  const row = rowOf(getByText('untriaged'));
  expect(row).toHaveAttribute('data-testid', 'filter-controls-row');
  expect(rowOf(getByText('all severities'))).toBe(row);
  expect(rowOf(getByRole('textbox'))).toBe(row);
  expect(
    rowOf(getByText('Hide downstream, reassigned, invalid & infra')),
  ).toBe(row);
});

test('without singleRow the text filter and buttons stay on their own row', () => {
  const { getByText, getByRole } = render(<FilterControls {...props} />);

  const dropdownRow = rowOf(getByText('untriaged'));
  const filterRow = rowOf(getByRole('textbox'));
  expect(filterRow).not.toBe(dropdownRow);
  expect(
    rowOf(getByText('Hide downstream, reassigned, invalid & infra')),
  ).toBe(filterRow);
});

test('formatLabel changes only what is shown, not the value passed on', () => {
  const updateData = jest.fn();
  const updateSeverity = jest.fn();
  const { getByText } = render(
    <FilterControls
      {...props}
      singleRow
      dropdownOptions={[
        {
          options: ['all types', 'regression'],
          selectedItem: 'all types',
          updateData,
          namespace: 'changeType',
          formatLabel: upperFirst,
        },
      ]}
      multiSelectDropdowns={[
        { ...props.multiSelectDropdowns[0], updateData: updateSeverity, formatLabel: upperFirst },
      ]}
    />,
  );

  fireEvent.click(getByText('All types'));
  fireEvent.click(getByText('Regression'));
  expect(updateData).toHaveBeenCalledWith('regression');

  fireEvent.click(getByText('All severities'));
  fireEvent.click(getByText('Critical'));
  expect(updateSeverity).toHaveBeenCalledWith('critical');
});

test('extraControls are shown at the end of the single row', () => {
  const { getByText, getByTestId } = render(
    <FilterControls
      {...props}
      singleRow
      extraControls={<button type="button">Extra</button>}
    />,
  );

  const row = getByTestId('filter-controls-row');
  expect(row.lastElementChild).toContainElement(getByText('Extra'));
});

test('captions are shown above the controls and name them for screen readers', () => {
  const { getByText, getByRole, getByLabelText } = render(
    <FilterControls
      {...props}
      singleRow
      dropdownOptions={[{ ...props.dropdownOptions[0], label: 'Status' }]}
      multiSelectDropdowns={[
        { ...props.multiSelectDropdowns[0], label: 'Severities' },
      ]}
      filterInputLabel="Filter"
      filterOptionsLabel="Options"
      extraControlsLabel="Columns"
      extraControls={<button type="button">Pick</button>}
    />,
  );

  // each caption sits in the same column as its control
  expect(getByText('Status').parentElement).toContainElement(
    getByText('untriaged'),
  );
  expect(getByRole('button', { name: 'Status untriaged' })).toBeInTheDocument();
  expect(
    getByRole('button', { name: 'Severities all severities' }),
  ).toBeInTheDocument();
  expect(getByLabelText('Filter')).toHaveRole('textbox');
  expect(getByRole('group', { name: 'Options' })).toContainElement(
    getByLabelText('Hide downstream, reassigned, invalid & infra'),
  );
  expect(getByText('Columns').parentElement).toContainElement(
    getByText('Pick'),
  );
});

test('single-row options are switches that call updateFilter', () => {
  const updateFilter = jest.fn();
  const { getByRole } = render(
    <FilterControls {...props} singleRow updateFilter={updateFilter} />,
  );

  const toggle = getByRole('switch', {
    name: 'Hide downstream, reassigned, invalid & infra',
  });
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  expect(updateFilter).toHaveBeenCalledWith('hideDownstream');
});

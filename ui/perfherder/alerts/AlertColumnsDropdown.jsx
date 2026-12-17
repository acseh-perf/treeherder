import PropTypes from 'prop-types';
import { Badge, Dropdown, Form } from 'react-bootstrap';
import { faTableColumns } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { hideableAlertColumns, isColumnVisible } from './alertTableColumns';

export default function AlertColumnsDropdown({
  hiddenColumns,
  setHiddenColumns,
}) {
  const toggleColumn = (key) =>
    setHiddenColumns(
      isColumnVisible(hiddenColumns, key)
        ? [...hiddenColumns, key]
        : hiddenColumns.filter((hidden) => hidden !== key),
    );

  const hiddenCount = hiddenColumns.length;
  const toggleLabel =
    hiddenCount > 0 ? `Columns (${hiddenCount} hidden)` : 'Columns';

  return (
    // sits in the filter row at the top of the page; stays open while
    // ticking several columns
    <Dropdown autoClose="outside" align="end" className="text-nowrap">
      {/* icon-only so it fits on the filter row next to "Hide downstream";
          the label is in the tooltip and for screen readers */}
      <Dropdown.Toggle
        variant="secondary"
        aria-label={toggleLabel}
        title={toggleLabel}
        data-testid="alert-columns-toggle"
      >
        <FontAwesomeIcon icon={faTableColumns} />
        {hiddenCount > 0 && (
          <Badge
            bg="light"
            text="dark"
            className="ms-1"
            data-testid="alert-columns-count"
          >
            {hiddenCount}
          </Badge>
        )}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <Dropdown.Header>Show columns</Dropdown.Header>
        {hideableAlertColumns.map(({ key, label }) => (
          <Dropdown.ItemText key={key} className="text-nowrap">
            <Form.Check
              type="checkbox"
              id={`alert-column-${key}`}
              label={label}
              checked={isColumnVisible(hiddenColumns, key)}
              onChange={() => toggleColumn(key)}
            />
          </Dropdown.ItemText>
        ))}
        <Dropdown.Divider />
        <Dropdown.Item
          as="button"
          type="button"
          disabled={hiddenCount === 0}
          onClick={() => setHiddenColumns([])}
        >
          Show all columns
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
}

AlertColumnsDropdown.propTypes = {
  hiddenColumns: PropTypes.arrayOf(PropTypes.string).isRequired,
  setHiddenColumns: PropTypes.func.isRequired,
};

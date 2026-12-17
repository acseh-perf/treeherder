import React from 'react';
import PropTypes from 'prop-types';
import { Col, Row, Container, Button, Dropdown, Form } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck } from '@fortawesome/free-solid-svg-icons';

import SimpleTooltip from './SimpleTooltip';
import DropdownMenuItems from './DropdownMenuItems';
import InputFilter from './InputFilter';

// optional caption shown above a control (single-row layout); the toggle is
// labelled by "<caption> <current value>" for screen readers
const controlLabel = (label, namespace) =>
  label ? (
    <div className="filter-control-label" id={`filter-label-${namespace}`}>
      {label}
    </div>
  ) : null;

const toggleA11yProps = (label, namespace) =>
  label
    ? {
        id: `filter-toggle-${namespace}`,
        'aria-labelledby': `filter-label-${namespace} filter-toggle-${namespace}`,
      }
    : {};

export const createMultiSelectDropdowns = (multiSelectDropdowns, colClass = 'py-2 ps-0 pe-3') => (
  <React.Fragment>
    {multiSelectDropdowns.map((dropdown) => {
      const {
        options,
        selectedItems,
        updateData,
        namespace,
        defaultLabel,
        // display-only formatting, values passed to updateData are unchanged
        formatLabel = (label) => label,
        label,
      } = dropdown;
      const toggleLabel =
        selectedItems.length === 0
          ? formatLabel(defaultLabel)
          : selectedItems.map(formatLabel).join(', ');
      return (
        <Col sm="auto" className={colClass} key={`multiselect-${namespace}`}>
          {controlLabel(label, namespace)}
          <Dropdown autoClose="outside" className="me-0 text-nowrap">
            <Dropdown.Toggle
              variant="secondary"
              {...toggleA11yProps(label, namespace)}
            >
              {toggleLabel}
            </Dropdown.Toggle>
            <Dropdown.Menu className="overflow-auto dropdown-menu-height">
              {options.map((option) => (
                <Dropdown.Item
                  as="a"
                  key={`${namespace}${option}`}
                  onClick={() => updateData(option)}
                >
                  <FontAwesomeIcon
                    icon={faCheck}
                    className={`me-1 ${selectedItems.includes(option) ? '' : 'hide'}`}
                    title={selectedItems.includes(option) ? 'Selected' : ''}
                  />
                  {formatLabel(option)}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown>
        </Col>
      );
    })}
  </React.Fragment>
);

export const createDropdowns = (dropdownOptions, colClass) => (
  <React.Fragment>
    {dropdownOptions.map((dropdown) => (
      <Col
        sm="auto"
        className={colClass}
        key={`dropdown ${dropdown.namespace || ''}${dropdown.selectedItem}`}
      >
        {controlLabel(dropdown.label, dropdown.namespace)}
        <Dropdown
          className="me-0 text-nowrap"
          title={dropdown.title}
          aria-label={dropdown.title}
        >
          <Dropdown.Toggle
            variant="secondary"
            {...toggleA11yProps(dropdown.label, dropdown.namespace)}
          >
            {dropdown.formatLabel
              ? dropdown.formatLabel(dropdown.selectedItem)
              : dropdown.selectedItem}
          </Dropdown.Toggle>
          <Dropdown.Menu className="overflow-auto dropdown-menu-height">
            <DropdownMenuItems
              pinned={dropdown.pinnedProjects || dropdown.pinned}
              otherPinned={dropdown.otherPinned}
              options={dropdown.options}
              selectedItem={dropdown.selectedItem}
              updateData={dropdown.updateData}
              namespace={dropdown.namespace}
              formatLabel={dropdown.formatLabel}
            />
          </Dropdown.Menu>
        </Dropdown>
      </Col>
    ))}
  </React.Fragment>
);

const FilterControls = ({
  dropdownOptions = [],
  multiSelectDropdowns = [],
  filterOptions = [],
  updateFilterText,
  updateFilter = null,
  updateOnEnter = false,
  dropdownCol = false,
  singleRow = false,
  // extra controls (e.g. a menu) shown at the end of the single row
  extraControls = null,
  // captions for the single-row layout
  extraControlsLabel = null,
  filterInputLabel = null,
  filterOptionsLabel = null,
  filteredTextValue,
}) => {
  const createButton = (filter) => (
    <Button
      variant="outline-secondary"
      onClick={() => updateFilter(filter.stateName)}
      active={filter.state}
      disabled={filter.disable}
    >
      {filter.text}
    </Button>
  );

  const filterInput = (colProps, label = null) => (
    <Col {...colProps}>
      {label && (
        <label className="filter-control-label" htmlFor="filter-controls-text">
          {label}
        </label>
      )}
      <InputFilter
        id={label ? 'filter-controls-text' : undefined}
        filteredTextValue={filteredTextValue}
        updateFilterText={updateFilterText}
        updateOnEnter={updateOnEnter}
      />
    </Col>
  );

  const filterButtons = (colClass) => filterOptions.map((filter) => (
    <Col sm="auto" className={colClass} key={filter.stateName}>
      {filter.tooltipText ? (
        <SimpleTooltip
          text={createButton(filter)}
          tooltipText={filter.tooltipText}
        />
      ) : (
        createButton(filter)
      )}
    </Col>
  ));

  const filterSwitch = (filter) => (
    <Form.Check
      type="switch"
      // announced as an on/off switch rather than a plain checkbox
      role="switch"
      id={`filter-switch-${filter.stateName}`}
      label={filter.text}
      checked={filter.state}
      disabled={filter.disable}
      onChange={() => updateFilter(filter.stateName)}
    />
  );

  if (singleRow) {
    // dropdowns, text filter and toggle buttons on one line, wrapping onto
    // the next one only when the window is too narrow
    return (
      <Container fluid className="my-3 px-0">
        <Row
          className="ps-3 justify-content-left align-items-end"
          data-testid="filter-controls-row"
        >
          {createDropdowns(dropdownOptions, 'py-2 ps-0 pe-2')}
          {createMultiSelectDropdowns(multiSelectDropdowns, 'py-2 ps-0 pe-2')}
          {filterInput(
            {
              xs: 'auto',
              className: 'py-2 ps-0 pe-2 filter-controls-input',
            },
            filterInputLabel,
          )}
          {filterOptions.length > 0 && (
            // on/off options as switches, grouped under one caption
            <Col xs="auto" className="py-2 ps-0 pe-2">
              {controlLabel(filterOptionsLabel, 'options')}
              <div
                role="group"
                aria-labelledby={
                  filterOptionsLabel ? 'filter-label-options' : undefined
                }
                className="filter-control-switches"
              >
                {filterOptions.map((filter) => (
                  <div key={filter.stateName}>
                    {filter.tooltipText ? (
                      <SimpleTooltip
                        text={filterSwitch(filter)}
                        tooltipText={filter.tooltipText}
                      />
                    ) : (
                      filterSwitch(filter)
                    )}
                  </div>
                ))}
              </div>
            </Col>
          )}
          {extraControls && (
            <Col xs="auto" className="py-2 ps-0 pe-2">
              {controlLabel(extraControlsLabel, 'extra')}
              {extraControls}
            </Col>
          )}
        </Row>
      </Container>
    );
  }

  return (
    <Container fluid className="my-3 px-0">
      {!dropdownCol && (dropdownOptions.length > 0 || multiSelectDropdowns.length > 0) && (
        <Row className="p-3 justify-content-left">
          {createDropdowns(dropdownOptions, 'py-0 ps-0 pe-3')}
          {createMultiSelectDropdowns(multiSelectDropdowns, 'py-0 ps-0 pe-3')}
        </Row>
      )}
      {dropdownCol && (dropdownOptions.length > 0 || multiSelectDropdowns.length > 0) && (
        <Row className="ps-3 justify-content-left">
          {createDropdowns(dropdownOptions, 'py-2 ps-0 pe-3')}
          {createMultiSelectDropdowns(multiSelectDropdowns, 'py-2 ps-0 pe-3')}
        </Row>
      )}
      <Row className="ps-3 justify-content-left">
        {filterInput({ className: 'col-2 py-2 ps-0 pe-2' })}
        {filterButtons('p-2')}
      </Row>
    </Container>
  );
};

FilterControls.propTypes = {
  dropdownOptions: PropTypes.arrayOf(PropTypes.shape({})),
  multiSelectDropdowns: PropTypes.arrayOf(PropTypes.shape({})),
  filterOptions: PropTypes.arrayOf(PropTypes.shape({})),
  updateFilter: PropTypes.func,
  updateFilterText: PropTypes.func.isRequired,
  updateOnEnter: PropTypes.bool,
  dropdownCol: PropTypes.bool,
  singleRow: PropTypes.bool,
  extraControls: PropTypes.node,
  extraControlsLabel: PropTypes.string,
  filterInputLabel: PropTypes.string,
  filterOptionsLabel: PropTypes.string,
};

export default FilterControls;

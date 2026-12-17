import React from 'react';
import PropTypes from 'prop-types';
import upperFirst from 'lodash/upperFirst';

import FilterControls from '../../shared/FilterControls';
import {
  bugResolutionMap,
  changeTypeOptions,
  severityOptions,
  summaryStatusMap,
} from '../perf-helpers/constants';
import PaginationGroup from '../shared/Pagination';
import { sortData } from '../perf-helpers/sort';

import AlertTable from './AlertTable';
import AlertColumnsDropdown from './AlertColumnsDropdown';
import {
  loadHiddenAlertColumns,
  saveHiddenAlertColumns,
} from './alertTableColumns';

export default class AlertsViewControls extends React.Component {
  constructor(props) {
    super(props);
    this.graphHighlightTimer = null;
    const { filters } = this.props;

    this.state = {
      disableHideDownstream: ['invalid', 'reassigned', 'downstream', 'infra'].includes(
        filters.status,
      ),
      lastClickedGraphAlertId: null,
      // remembered across visits in localStorage
      hiddenColumns: loadHiddenAlertColumns(),
    };
  }

  componentDidMount() {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  componentWillUnmount() {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    clearTimeout(this.graphHighlightTimer);
  }

  updateFilterText = (filterText) => {
    this.props.setFiltersState({ filterText });
  };

  updateFilter = (filter) => {
    const { setFiltersState, filters } = this.props;
    const prevValue = filters[filter];
    setFiltersState({ [filter]: !prevValue });
  };

  updateStatus = (status) => {
    const { setFiltersState } = this.props;

    const isInvalidStatus = [
      'invalid',
      'reassigned',
      'downstream',
      'infra',
      'all statuses',
    ].includes(status);

    this.setState({
      disableHideDownstream:
        status === 'all statuses' ? false : isInvalidStatus,
    });
    setFiltersState({ status, hideDownstream: !isInvalidStatus });
  };

  updateBugResolution = (bugResolution) => {
    this.props.setFiltersState({ bugResolution });
  };

  updateChangeType = (changeType) => {
    this.props.setFiltersState({ changeType });
  };

  updateSeverity = (option) => {
    const { filters } = this.props;
    const current = filters.severity;
    const newSeverity = current.includes(option)
      ? current.filter((s) => s !== option)
      : [...current, option];
    this.props.setFiltersState({ severity: newSeverity });
  };

  updateFramework = (selectedFramework) => {
    const { frameworkOptions, setFiltersState } = this.props;
    const framework = frameworkOptions.find(
      (item) => item.name === selectedFramework,
    );
    setFiltersState({ framework });
  };

  setHiddenColumns = (hiddenColumns) => {
    saveHiddenAlertColumns(hiddenColumns);
    this.setState({ hiddenColumns });
  };

  setLastClickedGraphAlertId = (alertId) => {
    this.setState({ lastClickedGraphAlertId: alertId });
  };

  // highlighted ID is set immediately, but the timer only starts
  // clearing it on tab return, as long as it remains in focus
  handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      clearTimeout(this.graphHighlightTimer);
    } else if (this.state.lastClickedGraphAlertId != null) {
      clearTimeout(this.graphHighlightTimer);
      this.graphHighlightTimer = setTimeout(
        () => this.setState({ lastClickedGraphAlertId: null }), 3000,
      );
    }
  };

  render() {
    const {
      alertSummaries = [],
      fetchAlertSummaries,
      pageNums,
      validated,
      page = 1,
      count = 1,
      isListMode,
      user,
      frameworkOptions = [],
      filters,
    } = this.props;
    const {
      filterText,
      hideDownstream,
      hideAssignedToOthers,
      framework,
      status,
      bugResolution,
      changeType,
      severity,
    } = filters;

    let sortedFrameworks = sortData(frameworkOptions, 'name', false);
    const allFrameworks = 'all frameworks';
    const allSheriffedFrameworks = 'all sheriffed frameworks';
    const platformMicrobench = 'platform_microbench';
    const telemetry = 'telemetry';

    sortedFrameworks = sortedFrameworks.filter(
      (framework) =>
        framework.name !== platformMicrobench &&
        framework.name !== telemetry &&
        framework.name !== allFrameworks &&
        framework.name !== allSheriffedFrameworks,
    );

    const frameworkNames =
      sortedFrameworks?.length
        ? sortedFrameworks.map((item) => item.name)
        : [];

    const alertDropdowns = [
      {
        options: Object.keys(summaryStatusMap),
        selectedItem: status,
        updateData: this.updateStatus,
        namespace: 'status',
        label: 'Status',
        formatLabel: upperFirst,
      },
      {
        options: frameworkNames,
        selectedItem: framework.name,
        updateData: this.updateFramework,
        namespace: 'framework',
        label: 'Framework',
        pinned: [allFrameworks, allSheriffedFrameworks],
        // framework names are identifiers (talos, build_metrics...), only the
        // "all ..." choices are labels
        formatLabel: (name) => (name.startsWith('all ') ? upperFirst(name) : name),
        otherPinned: [platformMicrobench, telemetry],
      },
      {
        options: Object.keys(bugResolutionMap),
        selectedItem: bugResolution,
        updateData: this.updateBugResolution,
        namespace: 'bugResolution',
        label: 'Bug resolution',
        formatLabel: upperFirst,
      },
      {
        options: changeTypeOptions,
        selectedItem: changeType,
        updateData: this.updateChangeType,
        namespace: 'changeType',
        label: 'Types',
        formatLabel: upperFirst,
      },
    ];

    const alertMultiSelectDropdowns = [
      {
        options: severityOptions,
        selectedItems: severity,
        updateData: this.updateSeverity,
        namespace: 'severity',
        label: 'Severities',
        defaultLabel: 'all severities',
        formatLabel: upperFirst,
      },
    ];

    const alertCheckboxes = [
      {
        text: 'Hide downstream, reassigned, invalid & infra',
        state: hideDownstream,
        stateName: 'hideDownstream',
        disable: this.state.disableHideDownstream,
      },
    ];

    if (user.isLoggedIn && isListMode) {
      alertCheckboxes.push({
        text: 'My alerts',
        state: hideAssignedToOthers,
        stateName: 'hideAssignedToOthers',
        disable: false,
      });
    }

    const hasMorePages = () => pageNums.length > 0 && count !== 1;

    return (
      <React.Fragment>
        <FilterControls
          filteredTextValue={filterText}
          dropdownOptions={isListMode ? alertDropdowns : []}
          multiSelectDropdowns={isListMode ? alertMultiSelectDropdowns : []}
          filterOptions={alertCheckboxes}
          updateFilter={this.updateFilter}
          updateFilterText={this.updateFilterText}
          updateOnEnter={isListMode}
          dropdownCol
          singleRow
          filterInputLabel="Filter"
          filterOptionsLabel="Options"
          extraControlsLabel="Columns"
          extraControls={
            alertSummaries.length > 0 && (
              <AlertColumnsDropdown
                hiddenColumns={this.state.hiddenColumns}
                setHiddenColumns={this.setHiddenColumns}
              />
            )
          }
        />
        {pageNums
          ? hasMorePages() && (
              <div className="d-flex justify-content-center my-3">
                <PaginationGroup
                  viewablePageNums={pageNums}
                  updateParams={validated.updateParams}
                  currentPage={page}
                  count={count}
                />
              </div>
            )
          : null}
        {alertSummaries.length > 0 &&
          alertSummaries.map((alertSummary) => (
            <div key={alertSummary.id} >
              <AlertTable
                filters={{
                  filterText,
                  hideDownstream,
                  hideAssignedToOthers,
                }}
                alertSummary={alertSummary}
                fetchAlertSummaries={fetchAlertSummaries}
                lastClickedGraphAlertId={this.state.lastClickedGraphAlertId}
                setLastClickedGraphAlertId={this.setLastClickedGraphAlertId}
                user={user}
                {...this.props}
                hiddenColumns={this.state.hiddenColumns}
              />
            </div>
          ))}
        {pageNums
          ? hasMorePages() && (
              <div className="d-flex justify-content-center my-3">
                <PaginationGroup
                  viewablePageNums={pageNums}
                  updateParams={validated.updateParams}
                  currentPage={page}
                  count={count}
                />
              </div>
            )
          : null}
      </React.Fragment>
    );
  }
}

AlertsViewControls.propTypes = {
  validated: PropTypes.shape({
    updateParams: PropTypes.func,
  }).isRequired,
  isListMode: PropTypes.bool.isRequired,
  filters: PropTypes.shape({
    filterText: PropTypes.string.isRequired,
    hideDownstream: PropTypes.bool.isRequired,
    hideAssignedToOthers: PropTypes.bool.isRequired,
    framework: PropTypes.shape({}).isRequired,
    status: PropTypes.string.isRequired,
    bugResolution: PropTypes.string.isRequired,
    changeType: PropTypes.string.isRequired,
    severity: PropTypes.arrayOf(PropTypes.string).isRequired,
  }).isRequired,
  setFiltersState: PropTypes.func.isRequired,
  fetchAlertSummaries: PropTypes.func.isRequired,
  page: PropTypes.number,
  count: PropTypes.number,
  alertSummaries: PropTypes.arrayOf(PropTypes.shape({})),
  frameworkOptions: PropTypes.arrayOf(PropTypes.shape({})),
  user: PropTypes.shape({}).isRequired,
  performanceTags: PropTypes.arrayOf(PropTypes.shape({})).isRequired,
};

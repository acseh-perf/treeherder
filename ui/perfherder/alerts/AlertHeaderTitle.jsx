import React from 'react';
import PropTypes from 'prop-types';
import upperFirst from 'lodash/upperFirst';
import {
  faChevronDown,
  faChevronUp,
  faExternalLinkAlt,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link } from 'react-router';
import { Row, Col, Badge, Button } from 'react-bootstrap';

import Clipboard from '../../shared/Clipboard';
import { getFrameworkName, getTitle } from '../perf-helpers/helpers';
import { severeAlertSeverities } from '../perf-helpers/constants';

const changeTypeBadges = {
  regression: 'danger',
  improvement: 'success',
};

export default class AlertHeaderTitle extends React.Component {
  constructor(props) {
    super(props);
    // long summaries list every test name, so only "Alert #id - repo" is
    // shown until the user expands it
    this.state = { expanded: false };
  }

  toggleExpanded = () => {
    this.setState((prevState) => ({ expanded: !prevState.expanded }));
  };

  render() {
    const { alertSummary, frameworks } = this.props;
    const { expanded } = this.state;
    const fullTitle = getTitle(alertSummary);

    const { severity, change_type: changeType } = alertSummary;
    const showSeverity = severeAlertSeverities.includes(severity);
    const changeTypeBadge = changeTypeBadges[changeType];

    return (
      <Row>
        <Col className="d-flex align-items-start p-0">
          <Link
            className="text-dark me-1"
            target="_blank"
            to={`/perfherder/alerts?id=${alertSummary.id}&hideDwnToInv=0`}
            id={`alert summary ${alertSummary.id.toString()} title`}
            data-testid={`alert summary ${alertSummary.id.toString()} title`}
          >
            <h6 className="font-weight-bold d-flex align-items-start gap-2">
              <span
                title={expanded ? undefined : fullTitle}
                data-testid={`alert summary ${alertSummary.id} title text`}
              >
                Alert #{alertSummary.id} - {alertSummary.repository}
                {expanded ? ` - ${fullTitle}` : ''}{' '}
                <FontAwesomeIcon
                  icon={faExternalLinkAlt}
                  className="icon-superscript"
                />
              </span>
            </h6>
            <Col>
              <Badge
                bg="secondary"
                text="white"
                className="me-2 mb-2 flex-shrink-0"
              >
                {getFrameworkName(frameworks, alertSummary.framework)}
              </Badge>
              {showSeverity ? (
                <Badge bg="danger" className="flex-shrink-0 me-2">
                  {upperFirst(severity)}
                </Badge>
              ) : null}
              {changeTypeBadge ? (
                <Badge
                  bg="light"
                  text={changeTypeBadge}
                  className={`flex-shrink-0 me-2 border border-${changeTypeBadge}`}
                >
                  {upperFirst(changeType)}
                </Badge>
              ) : null}
            </Col>
          </Link>
          <Button
            variant="link"
            size="sm"
            className="text-dark p-0 me-1"
            onClick={this.toggleExpanded}
            aria-expanded={expanded}
            aria-label={expanded ? 'Hide full summary title' : 'Show full summary title'}
            title={expanded ? 'Hide full summary title' : 'Show full summary title'}
            data-testid={`alert summary ${alertSummary.id} title toggle`}
          >
            <FontAwesomeIcon icon={expanded ? faChevronUp : faChevronDown} />
          </Button>
          <Clipboard
            text={`${alertSummary.id}`}
            description="Alert ID"
            variant="transparent"
          />
        </Col>
      </Row>
    );
  }
}

AlertHeaderTitle.propTypes = {
  alertSummary: PropTypes.shape({}).isRequired,
};

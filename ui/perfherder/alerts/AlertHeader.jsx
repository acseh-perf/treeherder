import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router';
import {
  Container,
  Row,
  Col,
  Button,
  Form,
  InputGroup,
} from 'react-bootstrap';

import { getJobsUrl, getPerfCompareBaseURL } from '../../helpers/url';
import { toMercurialShortDateStr } from '../../helpers/display';
import SimpleTooltip from '../../shared/SimpleTooltip';

import TagsList from './TagsList';
import AlertHeaderTitle from './AlertHeaderTitle';
import { getStatus } from '../perf-helpers/helpers';
import { bugResolutionMap } from '../perf-helpers/constants';

const AlertHeader = ({
  frameworks,
  alertSummary,
  repoModel,
  issueTrackers = [],
  user,
  changeRevision,
  updateViewState,
}) => {
  const [inEditMode, setInEditMode] = useState(false);
  const [newRevisionTo, setnewRevisionTo] = useState(alertSummary.revision);
  const [newRevisionFrom, setnewRevisionFrom] = useState(
    alertSummary.prev_push_revision,
  );
  const revisionToType = 'to';

  const handleEditMode = () => {
    setnewRevisionTo('');
    setnewRevisionFrom('');
    setInEditMode(true);
  };
  const handleRevisionChange = (revisionType) => (event) => {
    // revisionType can only be "to" or "from"
    if (revisionType === revisionToType) setnewRevisionTo(event.target.value);
    else setnewRevisionFrom(event.target.value);
  };
  const saveRevision = async () => {
    // only the filled in revisions are sent, an empty From is set by the
    // backend to the push preceding the To revision
    const trimmedRevisionTo = newRevisionTo.trim();
    const trimmedRevisionFrom = newRevisionFrom.trim();

    const longHashMatch = /\b[a-f0-9]{40}\b/;
    const isInvalidRevision = (revision) =>
      revision !== '' && !longHashMatch.test(revision);
    if (
      isInvalidRevision(trimmedRevisionTo) ||
      isInvalidRevision(trimmedRevisionFrom)
    ) {
      updateViewState({
        errorMessages: [
          `Invalid Revision format, expected a 40 character hash.`,
        ],
      });
      return;
    }
    const response = await changeRevision(
      trimmedRevisionTo,
      trimmedRevisionFrom,
    );
    if (!response.failureStatus) {
      setInEditMode(false);
    }
  };
  const cancelEditMode = () => {
    setInEditMode(false);
  };
  const getIssueTrackerUrl = () => {
    const { issue_tracker_url: issueTrackerUrl } = issueTrackers.find(
      (tracker) => tracker.id === alertSummary.issue_tracker,
    );
    return issueTrackerUrl + alertSummary.bug_number;
  };
  const handleRevertRevision = (revisionType) => () => {
    // revisionType can only be "to" or "from"
    if (revisionType === revisionToType)
      setnewRevisionTo(alertSummary.original_revision);
    else setnewRevisionFrom(alertSummary.original_prev_push_revision);
  };
  const bugNumber = alertSummary.bug_number
    ? `Bug ${alertSummary.bug_number}`
    : '';
  const bugResolution = (alertSummary.bug_resolution != null && alertSummary.issue_tracker === 1)
    ? `(${getStatus(alertSummary.bug_resolution, bugResolutionMap)})`
    : '';

  const performanceTags = alertSummary.performance_tags || [];
  const alertSummaryDatetime = new Date(alertSummary.push_timestamp * 1000);
  const formattedSummaryRevision = alertSummary.revision.slice(0, 12);
  const formattedPrevRevision = alertSummary.prev_push_revision.slice(0, 12);
  const created = new Date(alertSummary.created.slice(0, 19));

  // hovering (or focusing) the To revision shows the whole range
  const revisionChip = (
    <SimpleTooltip
      text={
        <span
          className="revision-chip"
          // focusable so keyboard users can see the tooltip too
          // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip trigger
          tabIndex={0}
          aria-label={`Revision ${formattedSummaryRevision}, from ${formattedPrevRevision}`}
          data-testid="push-revision"
        >
          {formattedSummaryRevision}
        </span>
      }
      tooltipText={
        <div className="text-start" data-testid="push-revision-range">
          <div data-testid="prev-push-revision">
            From: {formattedPrevRevision}
          </div>
          <div data-testid="to-push-revision">
            To: {formattedSummaryRevision}
          </div>
        </div>
      }
    />
  );

  return (
    <Container fluid className="flex-grow-1">
      <AlertHeaderTitle alertSummary={alertSummary} frameworks={frameworks} />
      <Row className="font-weight-normal gap-2">
        {/* fixed width so the revision after it is in the same spot in
            every summary */}
        <Col className="p-0 pe-1 alert-header-dates" xs="auto">
          <Row>
            <SimpleTooltip
              text={toMercurialShortDateStr(alertSummaryDatetime)}
              tooltipText="Push date"
            />
          </Row>
          <Row>
            <SimpleTooltip
              text={toMercurialShortDateStr(created)}
              tooltipText="Alert Summary created"
            />
          </Row>
        </Col>
        <Col className="p-0 align-self-center" xs="auto">
          {revisionChip}
        </Col>
        <Col className="p-0" xs="auto">
          <a
            className="btn btn-secondary btn-xs"
            href={getJobsUrl({
              repo: alertSummary.repository,
              fromchange: alertSummary.prev_push_revision,
              tochange: alertSummary.revision,
            })}
            target="_blank"
            rel="noopener noreferrer"
            title="Jobs for this revision range"
            data-testid="push-jobs-link"
          >
            Jobs
          </a>
        </Col>
        <Col className="p-0" xs="auto">
          <a
            className="btn btn-secondary btn-xs"
            href={repoModel.getPushLogRangeHref({
              fromchange: alertSummary.prev_push_revision,
              tochange: alertSummary.revision,
            })}
            target="_blank"
            rel="noopener noreferrer"
            title="Pushlog for this revision range"
            data-testid="push-pushlog-link"
          >
            Pushlog
          </a>
        </Col>
        {bugNumber && (
          <Col className="p-0" xs="auto">
            {alertSummary.issue_tracker && issueTrackers.length > 0 ? (
              <a
                className="btn btn-secondary btn-xs text-white"
                href={getIssueTrackerUrl(alertSummary)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {bugNumber}{' '}
                <span style={{ fontSize: '0.9em' }}>{bugResolution}</span>
              </a>
            ) : (
              { bugNumber }
            )}
          </Col>
        )}
        {user.isStaff && (
          <Col className="p-0" xs="auto">
            <Button
              variant="darker-secondary"
              size="xs"
              onClick={handleEditMode}
              title="Click to edit revision"
            >
              Edit Revisions
            </Button>
          </Col>
        )}
      </Row>
      <Row className="px-0 py-2">
        <a
          className="btn btn-secondary btn-xs w-auto"
          href={getPerfCompareBaseURL(
            alertSummary.repository,
            alertSummary.prev_push_revision,
            alertSummary.repository,
            alertSummary.revision,
            alertSummary.framework,
          )}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="perfcompare-link"
        >
          PerfCompare comparison
        </a>
        {(alertSummary.original_revision !== alertSummary.revision ||
          alertSummary.original_prev_push_revision !==
            alertSummary.prev_push_revision) && (
          <span className="px-2 w-auto align-self-center">
            Revisions have been modified.
          </span>
        )}
      </Row>
      {alertSummary.duplicated_summaries.length > 0 && (
        <Row>
          Duplicated summaries:
          {alertSummary.duplicated_summaries.map((summary, index) => (
            <Link
              key={summary.id}
              className="text-dark me-1"
              target="_blank"
              to={`/perfherder/alerts?id=${summary.id}&hideDwnToInv=0`}
              id={`duplicated alert summary ${summary.id.toString()} `}
              style={{ marginLeft: '5px' }}
            >
              Alert #{summary.id} - {getStatus(summary.status)}
              {alertSummary.duplicated_summaries.length - 1 !== index && ', '}
            </Link>
          ))}
        </Row>
      )}
      <Row>
        {performanceTags.length > 0 && (
          <Col className="p-0" xs="auto">
            <TagsList tags={alertSummary.performance_tags} />
          </Col>
        )}
      </Row>
      {inEditMode && (
        <div>
          <Row className="mb-2">
            <Col xs="2" className="p-0 align-content-center">
              <span className="align-middle">Current From: </span>
            </Col>
            <Col xs="2" className="p-0 align-content-center">
              <span className="align-middle">
                {`${alertSummary.prev_push_revision.slice(0, 12)}`}{' '}
              </span>
            </Col>

            <Col xs="5" className="p-0">
              <InputGroup size="sm">
                <Form.Control
                  value={newRevisionFrom}
                  placeholder="Leave empty to use the push before To"
                  onChange={handleRevisionChange('from')}
                  autoFocus
                />
              </InputGroup>
            </Col>
            <Col xs="3" className="p-0">
              <Button
                className="ms-1"
                size="sm"
                disabled={
                  alertSummary.original_prev_push_revision ===
                  alertSummary.prev_push_revision
                }
                onClick={handleRevertRevision('from')}
              >
                Reset Revision
              </Button>
            </Col>
          </Row>
          <Row className="mb-2">
            <Col xs="2" className="p-0 align-content-center">
              <span className="align-middle">Current To: </span>
            </Col>
            <Col xs="2" className="p-0 align-content-center">
              <span className="align-middle">{formattedSummaryRevision} </span>
            </Col>
            <Col xs="5" className="p-0">
              <InputGroup size="sm">
                <Form.Control
                  value={newRevisionTo}
                  placeholder="Enter desired revision"
                  onChange={handleRevisionChange('to')}
                  autoFocus
                />
              </InputGroup>
            </Col>
            <Col xs="3" className="p-0">
              <Button
                className="ms-1"
                size="sm"
                disabled={
                  alertSummary.original_revision === alertSummary.revision
                }
                onClick={handleRevertRevision('to')}
              >
                Reset Revision
              </Button>
            </Col>
          </Row>
          <Row>
            <Col className="p-0">
              <Button
                variant="primary"
                className="ms-1"
                size="xs"
                disabled={
                  newRevisionTo.trim() === '' && newRevisionFrom.trim() === ''
                }
                onClick={saveRevision}
              >
                Save
              </Button>
              <Button
                variant="secondary"
                className="ms-1"
                size="xs"
                onClick={cancelEditMode}
              >
                Cancel
              </Button>
            </Col>
          </Row>
        </div>
      )}
    </Container>
  );
};

AlertHeader.propTypes = {
  alertSummary: PropTypes.shape({}).isRequired,
  repoModel: PropTypes.shape({}).isRequired,
  user: PropTypes.shape({}).isRequired,
  issueTrackers: PropTypes.arrayOf(PropTypes.shape({})),
};

export default AlertHeader;

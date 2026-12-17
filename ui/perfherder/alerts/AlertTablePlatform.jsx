import React from 'react';
import PropTypes from 'prop-types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { thPlatformMap } from '../../helpers/constants';
import { phPlatformsIconsMap } from '../perf-helpers/constants';

export default class AlertTablePlatform extends React.PureComponent {
  getOSClassIcon(platform) {
    if (platform.includes('linux')) {
      return phPlatformsIconsMap.linux;
    }
    if (platform.includes('mac') || platform.includes('osx')) {
      return phPlatformsIconsMap.macos;
    }
    if (platform.includes('win')) {
      return phPlatformsIconsMap.windows;
    }
    if (platform.includes('android')) {
      return phPlatformsIconsMap.android;
    }
    return phPlatformsIconsMap.other;
  }

  render() {
    const { platform } = this.props;
    // fall back to the raw machine platform for names we don't map yet
    const platformName = thPlatformMap[platform] || platform;

    return (
      <div className="alert-platform">
        <FontAwesomeIcon
          icon={this.getOSClassIcon(platform)}
          className="fa-lg detail-hint"
          title={platform}
          data-testid="alert-platform-icon"
        />
        <span className="alert-platform-name" data-testid="alert-platform-name">
          {platformName}
        </span>
      </div>
    );
  }
}

AlertTablePlatform.propTypes = {
  platform: PropTypes.string.isRequired,
};

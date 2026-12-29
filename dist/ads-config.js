// Publisher configuration. Google ads are disabled until you supply approved inventory
// and wire a consent management platform with an appropriate consent signal.
// Set enabled to true only after approval and privacy/consent review.
window.TRAILCUT_ADS = {
  enabled: false,
  displayUnits: {leader:"",west:"",east:"",sidebar:"",inline:""}, // Google Ad Manager ad unit paths, e.g. /NETWORK/trailcut-display
  consentAllowed: () => false // replace with your CMP's approved signal
};

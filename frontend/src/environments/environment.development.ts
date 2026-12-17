// Development build (ng serve): the API runs on the developer's machine.
export const environment = {
  apiUrl: 'http://localhost:5038',
  siteUrl: 'http://localhost:4200',
  // Sign-in through Amazon Cognito. The two values are public (they are sent by the browser to Cognito).
  auth: {
    authority: 'https://cognito-idp.eu-north-1.amazonaws.com/eu-north-1_avIs2rwwN',
    clientId: '6ggca4527v72f6rmm34tpo1b7e',
  },
};

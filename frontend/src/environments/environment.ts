// Production build. Set apiUrl to the public address of the API before deploying.
export const environment = {
  apiUrl: 'https://CHANGE-ME.example',
  // Public address of the website, used inside printed QR codes.
  siteUrl: 'https://aldhafra-connect.pages.dev',
  // Sign-in through Amazon Cognito. The two values are public (they are sent by the browser to Cognito).
  auth: {
    authority: 'https://cognito-idp.eu-north-1.amazonaws.com/eu-north-1_avIs2rwwN',
    clientId: '6ggca4527v72f6rmm34tpo1b7e',
  },
};

// Page object for the top navigation present on every page
export const navBar = {
  selectors: {
    logo: "nav a.logo",
    feed: "nav a[href='/feed/']",
    search: "nav a[href='/search/']",
    login: "nav a[href='/login/']",
    register: "nav a[href='/register/']",
    logout: "nav button.nav-logout-btn",
    profileLink: (username) => `nav a[href='/profile/${username}/']`,
  },
};

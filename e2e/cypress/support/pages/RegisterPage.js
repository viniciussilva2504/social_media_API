// Page object for /register/
export class RegisterPage {
  static path = "/register/";

  selectors = {
    heading: "h2",
    username: "#username",
    email: "#email",
    password: "#password",
    passwordConfirm: "#password_confirm",
    submit: "form button[type=submit]",
    loginLink: "a[href='/login/']",
    flash: ".messages li",
  };

  visit() {
    cy.visit(RegisterPage.path);
    return this;
  }

  fill({ username, email, password, passwordConfirm }) {
    if (username) cy.get(this.selectors.username).type(username);
    if (email) cy.get(this.selectors.email).type(email);
    if (password) cy.get(this.selectors.password).type(password, { log: false });
    const confirm = passwordConfirm === undefined ? password : passwordConfirm;
    if (confirm) cy.get(this.selectors.passwordConfirm).type(confirm, { log: false });
    return this;
  }

  submit() {
    cy.get(this.selectors.submit).click();
    return this;
  }
}

export const registerPage = new RegisterPage();

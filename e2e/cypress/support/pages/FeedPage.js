// Page object for /feed/ (chronological list of all active posts + compose box)
export class FeedPage {
  static path = "/feed/";

  selectors = {
    composeBox: "#compose-textarea",
    charCounter: "#char-counter",
    postButton: ".compose-box button[type=submit]",
    postCard: ".post-card",
    postContent: ".post-content",
    postAuthor: ".post-meta .username",
    likeButton: "[data-like-post]",
    likeCount: ".like-count",
    emptyState: ".empty-state",
    flash: ".messages li",
  };

  visit() {
    cy.visit(FeedPage.path);
    return this;
  }

  posts() {
    return cy.get(this.selectors.postCard);
  }

  // Yields the texts of the posts on the page, newest first (page order).
  postTexts() {
    return cy.get(this.selectors.postContent).then(($els) => [...$els].map((el) => el.innerText.trim()));
  }

  compose(text) {
    cy.get(this.selectors.composeBox).type(text);
    cy.get(this.selectors.postButton).click();
    return this;
  }
}

export const feedPage = new FeedPage();

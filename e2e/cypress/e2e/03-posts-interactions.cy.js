// WEEK 4 — posts, interactions and negative cases  (TODO: write these specs)
//
// Real behaviour:
//   * post: textarea max 280 chars, counter `#char-counter`, empty post -> "Post cannot be empty."
//   * post detail: /post/<id>/ ; owner sees edit + delete (delete uses window.confirm)
//   * comments: textarea limited to 50 chars in the UI/view ("Comment must be at most 50 characters.")
//     NOTE: the model allows 280 — check whether 50 is intended (see PLAN.md, open questions)
//   * like: heart button `[data-like-post]`, toggles via AJAX, `.liked` class + `.like-count`
//   * search: /search/?q=<text> lists users by username (icontains)
//
// Helpers ready for you: cy.createUser(), cy.login(), cy.createPostViaApi(), feedPage.
import { buildUser, textOfLength } from "../support/data";
import { feedPage } from "../support/pages/FeedPage";
import posts from "../fixtures/posts.json";

describe("Posts", () => {
  it.skip("TODO creates a post from the feed compose box", () => {});
  it.skip("TODO accepts exactly 280 characters and the counter reaches 0", () => {});
  it.skip("TODO the UI blocks the 281st character (maxlength)", () => {});
  it.skip("TODO empty / whitespace-only post shows 'Post cannot be empty.'", () => {});
  it.skip("TODO HTML/script in a post is rendered as text, not executed (XSS)", () => {});
  it.skip("TODO owner edits a post; non-owner is redirected away from /post/<id>/edit/", () => {});
  it.skip("TODO owner deletes a post (confirm dialog) and it disappears from the feed", () => {});
  it.skip("TODO deleted post URL returns 404", () => {});
});

describe("Likes and comments", () => {
  it.skip("TODO like increments the counter, unlike decrements it, state survives reload", () => {});
  it.skip("TODO the same user cannot like twice (counter never exceeds 1 per user)", () => {});
  it.skip("TODO adds a comment and it shows on the post detail with the author", () => {});
  it.skip("TODO comment of 50 chars is accepted; 51 is blocked/rejected", () => {});
  it.skip("TODO empty comment shows 'Comment cannot be empty.'", () => {});
});

describe("Search", () => {
  it.skip("TODO finds a user by partial username, case-insensitive", () => {});
  it.skip("TODO shows an empty result for an unknown query", () => {});
});

// WEEK 3 — chronological feed, no algorithm  (TODO: write these specs)
//
// Real behaviour (verified in posts/views.py -> feed_view):
//   * /feed/ lists ALL active posts of ALL users, newest first
//     (order_by("-created_at")), 20 per page. It is NOT filtered by follows.
//   * That is the documented defect DEF-002 (README + PAC test suite).
//     Decide with the product owner (yourself) whether the follow-filtered
//     feed is a bug to report or a wanted behaviour, then assert accordingly.
//   * Likes and comments never change the order — that IS the "no algorithm"
//     promise worth proving.
//   * Follow/unfollow is a button on /profile/<username>/ (`[data-follow-user]`)
//     that calls POST /antisocial/v1/follow/toggle/<username>/.
//
// Helpers ready for you: cy.createUser(), cy.login(), cy.createPostViaApi(),
// cy.toggleFollowViaApi(), feedPage.postTexts().
import { buildUser } from "../support/data";
import { feedPage } from "../support/pages/FeedPage";

describe("Feed — ordering", () => {
  it.skip("TODO shows posts newest first (create A, B, C -> C, B, A)", () => {});
  it.skip("TODO a new post appears at the top right after posting", () => {});
  it.skip("TODO liking an old post does NOT move it up (no engagement ranking)", () => {});
  it.skip("TODO commenting on an old post does NOT move it up", () => {});
  it.skip("TODO paginates at 20 posts per page, keeping the newest on page 1", () => {});
});

describe("Feed — follow / unfollow", () => {
  it.skip("TODO follow button on a profile toggles follow <-> unfollow and updates followers count", () => {});
  it.skip("TODO followed user appears in 'following' list; follower appears in 'followers' list", () => {});
  it.skip("TODO DEF-002: feed also shows posts from users I do NOT follow (document expected vs actual)", () => {});
  it.skip("TODO following/unfollowing does not reorder the feed", () => {});
  it.skip("TODO a user cannot follow themselves (no follow button on own profile)", () => {});
});

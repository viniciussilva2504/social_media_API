from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class PasswordResetTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="reader",
            email="reader@example.com",
            password="oldpass123!",
        )

    def test_login_links_to_the_reset_form(self):
        resp = self.client.get("/login/")
        self.assertContains(resp, reverse("password_reset"))

    def test_known_email_sends_a_link_with_the_logo(self):
        resp = self.client.post("/password-reset/", {"email": "Reader@Example.com"})
        self.assertRedirects(resp, "/password-reset/sent/")
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["reader@example.com"])
        self.assertIn("ant.social", message.subject)
        self.assertIn("/password-reset/", message.body)
        html = message.alternatives[0][0]
        self.assertIn("cid:ant-social-logo", html)
        self.assertTrue(message.attachments)

    def test_unknown_email_does_not_send_and_shows_the_same_page(self):
        resp = self.client.post("/password-reset/", {"email": "missing@example.com"})
        self.assertRedirects(resp, "/password-reset/sent/")
        self.assertEqual(len(mail.outbox), 0)
        done = self.client.get("/password-reset/sent/")
        self.assertContains(done, "If an account uses that email")

    def test_link_sets_a_new_password(self):
        self.client.post("/password-reset/", {"email": "reader@example.com"})
        link = _open_reset_form(self.client, mail.outbox[0].body)
        resp = self.client.post(link, {
            "new_password1": "newpass123!",
            "new_password2": "newpass123!",
        })
        self.assertRedirects(resp, "/password-reset/complete/")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("newpass123!"))
        self.assertFalse(self.user.check_password("oldpass123!"))

    def test_reset_rejects_a_password_longer_than_50(self):
        self.client.post("/password-reset/", {"email": "reader@example.com"})
        link = _open_reset_form(self.client, mail.outbox[0].body)
        too_long = "a" * 51
        resp = self.client.post(link, {"new_password1": too_long, "new_password2": too_long})
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Password must be at most 50 characters.")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("oldpass123!"))


def _open_reset_form(client, body):
    """Follow Django's one-time token redirect and return the form path."""
    for line in body.splitlines():
        if line.startswith("http://") and "/password-reset/" in line:
            page = client.get(line.strip().replace("http://testserver", ""), follow=True)
            return page.request["PATH_INFO"]
    raise AssertionError(body)

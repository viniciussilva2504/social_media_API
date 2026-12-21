from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth.models import User
from django.core.cache import cache
from accounts.models.profile import Profile


class RegisterViewSetTest(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_register_success(self):
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("token", resp.data)
        self.assertTrue(User.objects.filter(username="newuser").exists())

    def test_register_password_mismatch(self):
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "strongpass123!",
            "password_confirm": "wrongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_weak_password(self):
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "12345678",
            "password_confirm": "12345678",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_duplicate_username(self):
        User.objects.create_user(username="existing", password="testpass123!")
        data = {
            "username": "existing",
            "email": "existing@example.com",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_allows_email_longer_than_50(self):
        long_email = f"{'a' * 51}@example.com"
        data = {
            "username": "emailok",
            "email": long_email,
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="emailok", email=long_email).exists())

    def test_register_rejects_username_longer_than_50(self):
        data = {
            "username": "u" * 51,
            "email": "longname@example.com",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", resp.data)

    def test_register_requires_email(self):
        data = {
            "username": "newuser",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", resp.data)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_register_treats_a_padded_email_as_the_same_account(self):
        User.objects.create_user(username="first", email="same@example.com", password="strongpass123!")
        mail.outbox = []
        data = {
            "username": "second",
            "email": "  Same@Example.com  ",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(resp.data["email"][0], "An account with this email already exists.")
        self.assertFalse(User.objects.filter(username="second").exists())
        self.assertEqual(User.objects.filter(email__iexact="same@example.com").count(), 1)
        self.assertEqual(mail.outbox, [])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_register_rejects_text_that_is_not_an_email(self):
        mail.outbox = []
        data = {
            "username": "newuser",
            "email": "vinicius",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(resp.data["email"][0], "Enter a valid email address.")
        self.assertFalse(User.objects.filter(username="newuser").exists())
        self.assertEqual(mail.outbox, [])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_register_treats_spaces_as_a_missing_email(self):
        # A página corta os espaços e responde "Email is required." A API
        # corta e responde "This field may not be blank." Nas duas, a conta não nasce.
        mail.outbox = []
        data = {
            "username": "newuser",
            "email": "   ",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(resp.data["email"][0], "This field may not be blank.")
        self.assertFalse(User.objects.filter(username="newuser").exists())
        self.assertEqual(mail.outbox, [])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_register_sends_confirmation_with_the_logo(self):
        data = {
            "username": "newuser",
            "email": "new@example.com",
            "password": "strongpass123!",
            "password_confirm": "strongpass123!",
        }
        resp = self.client.post("/antisocial/v1/register/", data)
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["new@example.com"])
        self.assertIn("cid:ant-social-logo", message.alternatives[0][0])
        self.assertTrue(message.attachments)


class LoginViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="testuser", password="testpass123!"
        )

    def test_login_success(self):
        data = {"username": "testuser", "password": "testpass123!"}
        resp = self.client.post("/antisocial/v1/login/", data)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("token", resp.data)

    def test_login_invalid_credentials(self):
        data = {"username": "testuser", "password": "wrongpass"}
        resp = self.client.post("/antisocial/v1/login/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_accepts_username_up_to_150(self):
        # 150 is auth.User.username's own max_length; accounts created outside
        # the public register flow (e.g. createsuperuser) can use it.
        long_username = "u" * 150
        user = User.objects.create_user(username=long_username, password="testpass123!")
        # The post_save signal must still create a profile for long usernames.
        self.assertTrue(Profile.objects.filter(user=user).exists())
        data = {"username": long_username, "password": "testpass123!"}
        resp = self.client.post("/antisocial/v1/login/", data)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_login_rejects_username_longer_than_150(self):
        data = {"username": "u" * 151, "password": "testpass123!"}
        resp = self.client.post("/antisocial/v1/login/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", resp.data)

    def test_login_rejects_password_longer_than_50(self):
        data = {"username": "testuser", "password": "p" * 51}
        resp = self.client.post("/antisocial/v1/login/", data)
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", resp.data)


class HealthcheckViewTest(TestCase):
    def test_healthcheck(self):
        resp = self.client.get("/health/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.json().get("status"), "ok")
        self.assertEqual(resp.json().get("database"), "ok")
        self.assertIn("X-Request-ID", resp)


class ProfileViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="testuser", password="testpass123!"
        )
        self.client.force_authenticate(user=self.user)

    def test_list_profiles(self):
        resp = self.client.get("/antisocial/v1/profile/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_retrieve_profile(self):
        resp = self.client.get(f"/antisocial/v1/profile/{self.user.username}/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["username"], "testuser")

    def test_retrieve_own_profile_via_me(self):
        resp = self.client.get("/antisocial/v1/profile/me/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["username"], "testuser")

    def test_me_endpoint_returns_correct_counts(self):
        other = User.objects.create_user(username="other", password="testpass123!")
        from accounts.models import Follow
        Follow.objects.create(follower=other, following=self.user)
        Follow.objects.create(follower=self.user, following=other)
        resp = self.client.get("/antisocial/v1/profile/me/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["followers_count"], 1)
        self.assertEqual(resp.data["following_count"], 1)

    def test_update_own_profile(self):
        resp = self.client.patch(
            "/antisocial/v1/profile/me/",
            {"display_name": "New Name", "bio": "New bio"},
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.display_name, "New Name")

    def test_cannot_update_other_profile(self):
        other = User.objects.create_user(username="other", password="testpass123!")
        resp = self.client.patch(
            f"/antisocial/v1/profile/{other.username}/",
            {"display_name": "Hacked"},
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)


class FollowViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user1 = User.objects.create_user(
            username="user1", password="testpass123!"
        )
        self.user2 = User.objects.create_user(
            username="user2", password="testpass123!"
        )
        self.client.force_authenticate(user=self.user1)

    def test_follow_toggle(self):
        resp = self.client.post("/antisocial/v1/follow/toggle/user2/")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data["status"], "followed")

    def test_unfollow_toggle(self):
        self.client.post("/antisocial/v1/follow/toggle/user2/")
        resp = self.client.post("/antisocial/v1/follow/toggle/user2/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["status"], "unfollowed")

    def test_cannot_follow_self(self):
        resp = self.client.post("/antisocial/v1/follow/toggle/user1/")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_followers_list(self):
        self.client.post("/antisocial/v1/follow/toggle/user2/")
        resp = self.client.get("/antisocial/v1/follow/followers/user2/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data["results"]), 1)

    def test_following_list(self):
        self.client.post("/antisocial/v1/follow/toggle/user2/")
        resp = self.client.get("/antisocial/v1/follow/following/user1/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data["results"]), 1)


class UserSearchViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="searchme", password="testpass123!"
        )
        self.client.force_authenticate(user=self.user)

    def test_search_users(self):
        resp = self.client.get("/antisocial/v1/users/?q=search")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(resp.data["results"]), 1)

    def test_search_unauthenticated(self):
        self.client.force_authenticate(user=None)
        resp = self.client.get("/antisocial/v1/users/?q=search")
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

from django.contrib.auth import views as auth_views
from django.urls import path, re_path, reverse_lazy

from accounts.password_reset import BoundedSetPasswordForm, LogoPasswordResetForm
from accounts.views import (
    login_view,
    register_view,
    logout_view,
    profile_view,
    edit_profile_view,
    followers_view,
    following_view,
)

urlpatterns = [
    path("login/", login_view, name="login"),
    path("register/", register_view, name="register"),
    path("logout/", logout_view, name="logout"),
    path(
        "password-reset/",
        auth_views.PasswordResetView.as_view(
            form_class=LogoPasswordResetForm,
            template_name="password_reset_form.html",
            email_template_name="email/password_reset.txt",
            html_email_template_name="email/password_reset.html",
            subject_template_name="email/password_reset_subject.txt",
            success_url=reverse_lazy("password_reset_done"),
        ),
        name="password_reset",
    ),
    path(
        "password-reset/sent/",
        auth_views.PasswordResetDoneView.as_view(
            template_name="password_reset_done.html",
        ),
        name="password_reset_done",
    ),
    path(
        "password-reset/<uidb64>/<token>/",
        auth_views.PasswordResetConfirmView.as_view(
            form_class=BoundedSetPasswordForm,
            template_name="password_reset_confirm.html",
            success_url=reverse_lazy("password_reset_complete"),
        ),
        name="password_reset_confirm",
    ),
    path(
        "password-reset/complete/",
        auth_views.PasswordResetCompleteView.as_view(
            template_name="password_reset_complete.html",
        ),
        name="password_reset_complete",
    ),
    re_path(r"^profile/(?P<username>[\w.@+-]+)/$", profile_view, name="profile"),
    re_path(r"^profile/(?P<username>[\w.@+-]+)/edit/$", edit_profile_view, name="edit_profile"),
    re_path(r"^profile/(?P<username>[\w.@+-]+)/followers/$", followers_view, name="followers"),
    re_path(r"^profile/(?P<username>[\w.@+-]+)/following/$", following_view, name="following"),
]

import logging

from django.contrib.auth.forms import PasswordResetForm, SetPasswordForm
from django.core.exceptions import ValidationError
from django.core.mail import EmailMultiAlternatives
from django.template import loader

from accounts.registration_email import attach_logo

logger = logging.getLogger(__name__)


class LogoPasswordResetForm(PasswordResetForm):
    """Send the reset link as HTML with the same inlined mark as the welcome mail."""

    def send_mail(
        self,
        subject_template_name,
        email_template_name,
        context,
        from_email,
        to_email,
        html_email_template_name=None,
    ):
        subject = "".join(loader.render_to_string(subject_template_name, context).splitlines())
        body = loader.render_to_string(email_template_name, context)
        message = EmailMultiAlternatives(subject, body, from_email, [to_email])
        if html_email_template_name is not None:
            message.attach_alternative(
                loader.render_to_string(html_email_template_name, context),
                "text/html",
            )
        attach_logo(message)
        try:
            message.send()
        except Exception:
            logger.exception("Could not send the password reset to user %s", context["user"].pk)


class BoundedSetPasswordForm(SetPasswordForm):
    """Keep the new password inside the same 50-character limit as login."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for name in ("new_password1", "new_password2"):
            self.fields[name].widget.attrs.update({
                "minlength": "8",
                "maxlength": "50",
                "autocomplete": "new-password",
            })

    def clean_new_password1(self):
        password = self.cleaned_data.get("new_password1") or ""
        if len(password) > 50:
            raise ValidationError("Password must be at most 50 characters.")
        return password

import logging
from email.mime.image import MIMEImage
from pathlib import Path

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)

LOGO_CID = "ant-social-logo"


def attach_logo(message):
    """Inline the ant.social mark so the message does not depend on a public URL."""
    logo_path = Path(settings.BASE_DIR) / "static" / "og-image.png"
    if not logo_path.exists():
        return
    image = MIMEImage(logo_path.read_bytes(), _subtype="png")
    image.add_header("Content-ID", f"<{LOGO_CID}>")
    image.add_header("Content-Disposition", "inline", filename="ant-social.png")
    message.attach(image)


def send_account_created_email(user, *, site_url):
    """Tell the new account, in HTML, that it exists. The logo is inlined."""
    context = {
        "username": user.username,
        "site_url": site_url.rstrip("/"),
        "logo_cid": LOGO_CID,
    }
    message = EmailMultiAlternatives(
        subject="Your ant.social account is ready",
        body=render_to_string("email/account_created.txt", context),
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[user.email],
    )
    message.attach_alternative(
        render_to_string("email/account_created.html", context),
        "text/html",
    )
    attach_logo(message)
    try:
        message.send(fail_silently=False)
    except Exception:
        logger.exception("Could not send the account confirmation to %s", user.email)

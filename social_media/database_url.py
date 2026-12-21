"""Turn a DATABASE_URL into Django's PostgreSQL connection dict.

Neon and other hosted Postgres servers put sslmode in the query string.
urlparse() leaves that query behind, so the connection must copy it into OPTIONS.
"""

from urllib.parse import parse_qs, unquote, urlparse

_OPTION_KEYS = ("sslmode", "channel_binding", "sslrootcert")


def config_from_database_url(url, conn_max_age=600):
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    options = {}
    for key in _OPTION_KEYS:
        values = query.get(key)
        if values and values[-1]:
            options[key] = values[-1]

    config = {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(parsed.path.lstrip("/")),
        "USER": unquote(parsed.username or ""),
        "PASSWORD": unquote(parsed.password or ""),
        "HOST": parsed.hostname,
        "PORT": parsed.port or 5432,
        "CONN_MAX_AGE": conn_max_age,
    }
    if options:
        config["OPTIONS"] = options
    return config

from social_media.database_url import config_from_database_url


def test_neon_url_keeps_ssl_options_and_decodes_password():
    url = (
        "postgresql://neondb_owner:p%40ss@ep-cool.us-east-2.aws.neon.tech"
        "/neondb?sslmode=require&channel_binding=require"
    )

    config = config_from_database_url(url, conn_max_age=0)

    assert config["ENGINE"] == "django.db.backends.postgresql"
    assert config["NAME"] == "neondb"
    assert config["USER"] == "neondb_owner"
    assert config["PASSWORD"] == "p@ss"
    assert config["HOST"] == "ep-cool.us-east-2.aws.neon.tech"
    assert config["PORT"] == 5432
    assert config["CONN_MAX_AGE"] == 0
    assert config["OPTIONS"] == {
        "sslmode": "require",
        "channel_binding": "require",
    }


def test_url_without_ssl_query_omits_options():
    config = config_from_database_url(
        "postgres://antisocial:secret@dpg-internal/antisocial_db"
    )

    assert config["NAME"] == "antisocial_db"
    assert config["HOST"] == "dpg-internal"
    assert "OPTIONS" not in config

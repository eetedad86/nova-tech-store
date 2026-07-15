import os
from pathlib import Path

import dj_database_url


BASE_DIR = Path(__file__).resolve().parent.parent


def get_boolean_environment_variable(
    name,
    default=False,
):
    value = os.environ.get(name)

    if value is None:
        return default

    return value.strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }


def get_list_environment_variable(
    name,
    default="",
):
    value = os.environ.get(
        name,
        default,
    )

    return [
        item.strip()
        for item in value.split(",")
        if item.strip()
    ]


DEBUG = get_boolean_environment_variable(
    "DJANGO_DEBUG",
    default=True,
)

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY"
)

if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = (
            "development-only-secret-key-"
            "do-not-use-in-production"
        )
    else:
        raise RuntimeError(
            "DJANGO_SECRET_KEY is required "
            "when DJANGO_DEBUG is false."
        )


ALLOWED_HOSTS = (
    get_list_environment_variable(
        "DJANGO_ALLOWED_HOSTS",
        default="127.0.0.1,localhost",
    )
)

render_hostname = os.environ.get(
    "RENDER_EXTERNAL_HOSTNAME"
)

if (
    render_hostname
    and render_hostname not in ALLOWED_HOSTS
):
    ALLOWED_HOSTS.append(
        render_hostname
    )


INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "rest_framework",
    "corsheaders",

    "core",
]


MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",

    (
        "whitenoise.middleware."
        "WhiteNoiseMiddleware"
    ),

    (
        "corsheaders.middleware."
        "CorsMiddleware"
    ),

    (
        "django.contrib.sessions.middleware."
        "SessionMiddleware"
    ),

    "django.middleware.common.CommonMiddleware",

    (
        "django.middleware.csrf."
        "CsrfViewMiddleware"
    ),

    (
        "django.contrib.auth.middleware."
        "AuthenticationMiddleware"
    ),

    (
        "django.contrib.messages.middleware."
        "MessageMiddleware"
    ),

    (
        "django.middleware.clickjacking."
        "XFrameOptionsMiddleware"
    ),
]


ROOT_URLCONF = "config.urls"


TEMPLATES = [
    {
        "BACKEND": (
            "django.template.backends.django."
            "DjangoTemplates"
        ),

        "DIRS": [],

        "APP_DIRS": True,

        "OPTIONS": {
            "context_processors": [
                (
                    "django.template.context_processors."
                    "request"
                ),

                (
                    "django.contrib.auth."
                    "context_processors.auth"
                ),

                (
                    "django.contrib.messages."
                    "context_processors.messages"
                ),
            ],
        },
    },
]


WSGI_APPLICATION = (
    "config.wsgi.application"
)


database_url = os.environ.get(
    "DATABASE_URL"
)

if database_url:
    DATABASES = {
        "default": dj_database_url.parse(
            database_url,
            conn_max_age=600,
            ssl_require=not DEBUG,
        )
    }

    DATABASES["default"][
        "CONN_HEALTH_CHECKS"
    ] = True
else:
    DATABASES = {
        "default": {
            "ENGINE": (
                "django.db.backends.sqlite3"
            ),

            "NAME": (
                BASE_DIR
                / "db.sqlite3"
            ),
        }
    }


AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": (
            "django.contrib.auth."
            "password_validation."
            "UserAttributeSimilarityValidator"
        ),
    },

    {
        "NAME": (
            "django.contrib.auth."
            "password_validation."
            "MinimumLengthValidator"
        ),
    },

    {
        "NAME": (
            "django.contrib.auth."
            "password_validation."
            "CommonPasswordValidator"
        ),
    },

    {
        "NAME": (
            "django.contrib.auth."
            "password_validation."
            "NumericPasswordValidator"
        ),
    },
]


LANGUAGE_CODE = "en-us"

TIME_ZONE = os.environ.get(
    "DJANGO_TIME_ZONE",
    "Asia/Tehran",
)

USE_I18N = True

USE_TZ = True


STATIC_URL = "/static/"

STATIC_ROOT = (
    BASE_DIR
    / "staticfiles"
)


MEDIA_URL = "/media/"

MEDIA_ROOT = (
    BASE_DIR
    / "media"
)


STORAGES = {
    "default": {
        "BACKEND": (
            "django.core.files.storage."
            "FileSystemStorage"
        ),
    },

    "staticfiles": {
        "BACKEND": (
            "whitenoise.storage."
            "CompressedManifestStaticFilesStorage"
        ),
    },
}


if os.environ.get(
    "CLOUDINARY_URL"
):
    STORAGES["default"] = {
        "BACKEND": (
            "config.storage_backends."
            "CloudinaryMediaStorage"
        ),
    }


WHITENOISE_MAX_AGE = (
    0
    if DEBUG
    else 31536000
)


CORS_ALLOWED_ORIGINS = (
    get_list_environment_variable(
        "CORS_ALLOWED_ORIGINS",
        default="http://localhost:3000",
    )
)


CSRF_TRUSTED_ORIGINS = (
    get_list_environment_variable(
        "CSRF_TRUSTED_ORIGINS",
        default="http://localhost:3000",
    )
)


CORS_URLS_REGEX = (
    r"^/api/.*$"
)


FRONTEND_URL = os.environ.get(
    "FRONTEND_URL",
    "http://localhost:3000",
).rstrip("/")


SECURE_PROXY_SSL_HEADER = (
    "HTTP_X_FORWARDED_PROTO",
    "https",
)


SECURE_SSL_REDIRECT = (
    get_boolean_environment_variable(
        "DJANGO_SECURE_SSL_REDIRECT",
        default=not DEBUG,
    )
)


SESSION_COOKIE_SECURE = not DEBUG

CSRF_COOKIE_SECURE = not DEBUG

SECURE_CONTENT_TYPE_NOSNIFF = True

X_FRAME_OPTIONS = "DENY"


SECURE_HSTS_SECONDS = int(
    os.environ.get(
        "DJANGO_SECURE_HSTS_SECONDS",
        "0",
    )
)

SECURE_HSTS_INCLUDE_SUBDOMAINS = (
    SECURE_HSTS_SECONDS > 0
)

SECURE_HSTS_PRELOAD = False


DEFAULT_AUTO_FIELD = (
    "django.db.models.BigAutoField"
)
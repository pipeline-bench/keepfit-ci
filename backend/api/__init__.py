"""FastAPI layer for Keep Fit. Boots Django so the ORM can be used."""
import os

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "keepfit.settings")
django.setup()

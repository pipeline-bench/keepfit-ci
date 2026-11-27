from django.contrib import admin
from django.urls import path

admin.site.site_header = "Keep Fit Administration"
admin.site.site_title = "Keep Fit Admin"
admin.site.index_title = "Manage users, steps and diet plans"

urlpatterns = [
    path("admin/", admin.site.urls),
]

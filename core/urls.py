from django.urls import path

from .views import (
    CategoryListAPIView,
    MockPaymentVerifyAPIView,
    OrderCreateAPIView,
    OrderTrackingAPIView,
    PaymentStartAPIView,
    ProductDetailAPIView,
    ProductListAPIView,
    StoreSettingsAPIView,
    health_check,
)


urlpatterns = [
    path(
        "health/",
        health_check,
        name="health-check",
    ),

    path(
        "store-settings/",
        StoreSettingsAPIView.as_view(),
        name="store-settings",
    ),

    path(
        "categories/",
        CategoryListAPIView.as_view(),
        name="category-list",
    ),

    path(
        "products/",
        ProductListAPIView.as_view(),
        name="product-list",
    ),

    path(
        "products/<int:pk>/",
        ProductDetailAPIView.as_view(),
        name="product-detail",
    ),

    path(
        "orders/track/",
        OrderTrackingAPIView.as_view(),
        name="order-tracking",
    ),

    path(
        "orders/",
        OrderCreateAPIView.as_view(),
        name="order-create",
    ),

    path(
        "payments/start/",
        PaymentStartAPIView.as_view(),
        name="payment-start",
    ),

    path(
        (
            "payments/mock/"
            "<uuid:token>/verify/"
        ),
        MockPaymentVerifyAPIView.as_view(),
        name="mock-payment-verify",
    ),
]
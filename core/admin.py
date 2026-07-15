from django.contrib import admin

from .models import (
    Category,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    ProductImage,
    StoreSettings,
)


@admin.register(StoreSettings)
class StoreSettingsAdmin(
    admin.ModelAdmin
):
    list_display = [
        "free_shipping_threshold",
        "post_shipping_cost",
        "tipax_shipping_cost",
        "express_shipping_cost",
        "updated_at",
    ]

    readonly_fields = [
        "updated_at",
    ]

    fieldsets = [
        (
            "ارسال رایگان",
            {
                "fields": [
                    (
                        "free_shipping_threshold"
                    ),
                ]
            },
        ),
        (
            "هزینه روش‌های ارسال",
            {
                "fields": [
                    "post_shipping_cost",
                    "tipax_shipping_cost",
                    (
                        "express_shipping_cost"
                    ),
                ]
            },
        ),
        (
            "اطلاعات سیستمی",
            {
                "fields": [
                    "updated_at",
                ]
            },
        ),
    ]

    def has_add_permission(
        self,
        request,
    ):
        return not (
            StoreSettings.objects.exists()
        )

    def has_delete_permission(
        self,
        request,
        obj=None,
    ):
        return False


@admin.register(Category)
class CategoryAdmin(
    admin.ModelAdmin
):
    list_display = [
        "name",
        "sort_order",
        "is_active",
        "created_at",
    ]

    list_filter = [
        "is_active",
    ]

    search_fields = [
        "name",
        "description",
    ]

    list_editable = [
        "sort_order",
        "is_active",
    ]


class ProductImageInline(
    admin.TabularInline
):
    model = ProductImage
    extra = 1

    fields = [
        "image",
        "alt_text",
        "sort_order",
    ]


@admin.register(Product)
class ProductAdmin(
    admin.ModelAdmin
):
    list_display = [
        "name",
        "category",
        "price",
        "old_price",
        "stock",
        "is_featured",
        "is_active",
        "created_at",
    ]

    list_filter = [
        "category",
        "is_featured",
        "is_active",
        "created_at",
    ]

    search_fields = [
        "name",
        "short_description",
        "description",
    ]

    list_editable = [
        "price",
        "old_price",
        "stock",
        "is_featured",
        "is_active",
    ]

    inlines = [
        ProductImageInline,
    ]


class OrderItemInline(
    admin.TabularInline
):
    model = OrderItem
    extra = 0
    can_delete = False

    fields = [
        "product",
        "product_name",
        "unit_price",
        "quantity",
        "line_total_display",
    ]

    readonly_fields = fields

    @admin.display(
        description="جمع ردیف"
    )
    def line_total_display(
        self,
        obj,
    ):
        return obj.line_total

    def has_add_permission(
        self,
        request,
        obj=None,
    ):
        return False


@admin.register(Order)
class OrderAdmin(
    admin.ModelAdmin
):
    list_display = [
        "id",
        "full_name",
        "phone",
        "status",
        "shipping_method",
        "shipment_tracking_code",
        "total_amount",
        "is_paid",
        "shipped_at",
        "created_at",
    ]

    list_filter = [
        "status",
        "shipping_method",
        "is_paid",
        "created_at",
        "paid_at",
        "shipped_at",
    ]

    search_fields = [
        "tracking_code",
        "shipment_tracking_code",
        "payment_reference",
        "full_name",
        "phone",
        "postal_code",
    ]

    readonly_fields = [
        "tracking_code",
        "checkout_token",
        "full_name",
        "phone",
        "province",
        "city",
        "address",
        "postal_code",
        "notes",
        "shipping_method",
        "subtotal_amount",
        "shipping_cost",
        "total_amount",
        "is_paid",
        "paid_at",
        "stock_deducted",
        "payment_reference",
        "shipped_at",
        "created_at",
        "updated_at",
    ]

    fieldsets = [
        (
            "اطلاعات سفارش",
            {
                "fields": [
                    "tracking_code",
                    "checkout_token",
                    "status",
                    "shipping_method",
                    "subtotal_amount",
                    "shipping_cost",
                    "total_amount",
                    "created_at",
                    "updated_at",
                ]
            },
        ),
        (
            "اطلاعات خریدار",
            {
                "fields": [
                    "full_name",
                    "phone",
                    "province",
                    "city",
                    "address",
                    "postal_code",
                    "notes",
                ]
            },
        ),
        (
            "مدیریت ارسال",
            {
                "fields": [
                    (
                        "shipment_tracking_code"
                    ),
                    "shipped_at",
                ]
            },
        ),
        (
            "اطلاعات پرداخت",
            {
                "fields": [
                    "is_paid",
                    "paid_at",
                    "payment_reference",
                    "stock_deducted",
                ]
            },
        ),
        (
            "یادداشت مدیر",
            {
                "fields": [
                    "admin_note",
                ]
            },
        ),
    ]

    inlines = [
        OrderItemInline,
    ]

    def has_add_permission(
        self,
        request,
    ):
        return False


@admin.register(
    PaymentTransaction
)
class PaymentTransactionAdmin(
    admin.ModelAdmin
):
    list_display = [
        "id",
        "order",
        "amount",
        "status",
        "reference_id",
        "created_at",
        "updated_at",
    ]

    list_filter = [
        "status",
        "created_at",
        "updated_at",
    ]

    search_fields = [
        "order__tracking_code",
        "order__full_name",
        "order__phone",
        "token",
        "reference_id",
    ]

    readonly_fields = [
        "order",
        "token",
        "amount",
        "status",
        "reference_id",
        "gateway_message",
        "created_at",
        "updated_at",
    ]

    def has_add_permission(
        self,
        request,
    ):
        return False

    def has_delete_permission(
        self,
        request,
        obj=None,
    ):
        return False
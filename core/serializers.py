import re
from decimal import Decimal

from django.db import (
    IntegrityError,
    transaction,
)
from rest_framework import serializers

from .models import (
    Category,
    Order,
    OrderItem,
    Product,
    ProductImage,
    StoreSettings,
)


DIGIT_TRANSLATION_TABLE = (
    str.maketrans(
        {
            "۰": "0",
            "۱": "1",
            "۲": "2",
            "۳": "3",
            "۴": "4",
            "۵": "5",
            "۶": "6",
            "۷": "7",
            "۸": "8",
            "۹": "9",
            "٠": "0",
            "١": "1",
            "٢": "2",
            "٣": "3",
            "٤": "4",
            "٥": "5",
            "٦": "6",
            "٧": "7",
            "٨": "8",
            "٩": "9",
        }
    )
)

NUMERIC_SEPARATOR_PATTERN = (
    re.compile(
        r"[\s\-\u200c\u200d"
        r"\u2010-\u2015]+"
    )
)


def normalize_numeric_identifier(
    value,
):
    normalized_value = str(
        value
    ).translate(
        DIGIT_TRANSLATION_TABLE
    )

    return (
        NUMERIC_SEPARATOR_PATTERN
        .sub(
            "",
            normalized_value,
        )
        .strip()
    )


def validate_iranian_mobile_number(
    value,
):
    normalized_value = (
        normalize_numeric_identifier(
            value
        )
    )

    if not re.fullmatch(
        r"09\d{9}",
        normalized_value,
    ):
        raise (
            serializers
            .ValidationError(
                "شماره موبایل باید "
                "دقیقاً ۱۱ رقم باشد "
                "و با 09 شروع شود."
            )
        )

    return normalized_value


def validate_iranian_postal_code(
    value,
):
    normalized_value = (
        normalize_numeric_identifier(
            value
        )
    )

    if not normalized_value:
        raise (
            serializers
            .ValidationError(
                "واردکردن کد پستی "
                "الزامی است."
            )
        )

    if not re.fullmatch(
        r"\d{10}",
        normalized_value,
    ):
        raise (
            serializers
            .ValidationError(
                "کد پستی باید دقیقاً "
                "۱۰ رقم باشد."
            )
        )

    return normalized_value


class CategorySerializer(
    serializers.ModelSerializer
):
    image_url = (
        serializers
        .SerializerMethodField()
    )

    product_count = (
        serializers
        .SerializerMethodField()
    )

    class Meta:
        model = Category

        fields = [
            "id",
            "name",
            "description",
            "image_url",
            "sort_order",
            "product_count",
        ]

    def get_image_url(
        self,
        category,
    ):
        if not category.image:
            return None

        request = self.context.get(
            "request"
        )

        if request:
            return (
                request
                .build_absolute_uri(
                    category.image.url
                )
            )

        return category.image.url

    def get_product_count(
        self,
        category,
    ):
        annotated_count = getattr(
            category,
            "product_count",
            None,
        )

        if annotated_count is not None:
            return annotated_count

        return (
            category.products
            .filter(
                is_active=True
            )
            .count()
        )


class ProductImageSerializer(
    serializers.ModelSerializer
):
    image_url = (
        serializers
        .SerializerMethodField()
    )

    class Meta:
        model = ProductImage

        fields = [
            "id",
            "image_url",
            "alt_text",
            "sort_order",
        ]

    def get_image_url(
        self,
        product_image,
    ):
        if not product_image.image:
            return None

        request = self.context.get(
            "request"
        )

        if request:
            return (
                request
                .build_absolute_uri(
                    product_image
                    .image
                    .url
                )
            )

        return (
            product_image
            .image
            .url
        )


class ProductSerializer(
    serializers.ModelSerializer
):
    category_name = (
        serializers.CharField(
            source="category.name",
            read_only=True,
        )
    )

    discount_percent = (
        serializers.IntegerField(
            read_only=True,
        )
    )

    image_url = (
        serializers
        .SerializerMethodField()
    )

    images = (
        ProductImageSerializer(
            source="gallery_images",
            many=True,
            read_only=True,
        )
    )

    class Meta:
        model = Product

        fields = [
            "id",
            "name",
            "category_name",
            "short_description",
            "description",
            "price",
            "old_price",
            "stock",
            "discount_percent",
            "image_url",
            "images",
            "is_featured",
        ]

    def get_image_url(
        self,
        product,
    ):
        if not product.image:
            return None

        request = self.context.get(
            "request"
        )

        if request:
            return (
                request
                .build_absolute_uri(
                    product.image.url
                )
            )

        return product.image.url


class StoreSettingsSerializer(
    serializers.ModelSerializer
):
    shipping_options = (
        serializers
        .SerializerMethodField()
    )

    class Meta:
        model = StoreSettings

        fields = [
            "free_shipping_threshold",
            "shipping_options",
            "updated_at",
        ]

    def get_shipping_options(
        self,
        store_settings,
    ):
        descriptions = {
            Order.ShippingMethod.POST: (
                "ارسال اقتصادی "
                "به سراسر کشور"
            ),
            Order.ShippingMethod.TIPAX: (
                "ارسال سریع‌تر به "
                "شهرهای تحت پوشش"
            ),
            Order.ShippingMethod.EXPRESS: (
                "تحویل سریع برای "
                "سفارش‌های داخل شهر"
            ),
        }

        costs = {
            Order.ShippingMethod.POST: (
                store_settings
                .post_shipping_cost
            ),
            Order.ShippingMethod.TIPAX: (
                store_settings
                .tipax_shipping_cost
            ),
            Order.ShippingMethod.EXPRESS: (
                store_settings
                .express_shipping_cost
            ),
        }

        return [
            {
                "value": value,
                "title": label,
                "description": (
                    descriptions[value]
                ),
                "cost": str(
                    costs[value]
                ),
            }
            for value, label
            in (
                Order
                .ShippingMethod
                .choices
            )
        ]


class OrderItemInputSerializer(
    serializers.Serializer
):
    product_id = (
        serializers.IntegerField(
            min_value=1,
        )
    )

    quantity = (
        serializers.IntegerField(
            min_value=1,
        )
    )


class OrderCreateSerializer(
    serializers.ModelSerializer
):
    checkout_token = (
        serializers.UUIDField(
            write_only=True,
            required=True,
        )
    )

    phone = serializers.CharField(
        max_length=20,
        trim_whitespace=True,
    )

    postal_code = (
        serializers.CharField(
            max_length=20,
            required=True,
            allow_blank=False,
            trim_whitespace=True,
        )
    )

    items = (
        OrderItemInputSerializer(
            many=True,
            write_only=True,
        )
    )

    shipping_method = (
        serializers.ChoiceField(
            choices=(
                Order
                .ShippingMethod
                .choices
            ),
            required=False,
        )
    )

    shipping_method_label = (
        serializers.CharField(
            source=(
                "get_shipping_method_display"
            ),
            read_only=True,
        )
    )

    class Meta:
        model = Order

        fields = [
            "id",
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
            "shipping_method_label",
            "subtotal_amount",
            "shipping_cost",
            "items",
            "status",
            "total_amount",
            "is_paid",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "tracking_code",
            "shipping_method_label",
            "subtotal_amount",
            "shipping_cost",
            "status",
            "total_amount",
            "is_paid",
            "created_at",
        ]

    def validate_phone(
        self,
        value,
    ):
        return (
            validate_iranian_mobile_number(
                value
            )
        )

    def validate_postal_code(
        self,
        value,
    ):
        return (
            validate_iranian_postal_code(
                value
            )
        )

    def validate_items(
        self,
        items,
    ):
        if not items:
            raise (
                serializers
                .ValidationError(
                    "سبد خرید نمی‌تواند "
                    "خالی باشد."
                )
            )

        product_ids = [
            item["product_id"]
            for item in items
        ]

        if (
            len(product_ids)
            != len(set(product_ids))
        ):
            raise (
                serializers
                .ValidationError(
                    "هر محصول فقط یک‌بار "
                    "باید در سبد ارسال شود."
                )
            )

        return items

    def _get_existing_order(
        self,
        checkout_token,
    ):
        return (
            Order.objects
            .prefetch_related("items")
            .filter(
                checkout_token=(
                    checkout_token
                )
            )
            .first()
        )

    def _validate_existing_order(
        self,
        order,
        validated_data,
        items_data,
        shipping_method,
    ):
        comparable_fields = [
            "full_name",
            "phone",
            "province",
            "city",
            "address",
            "postal_code",
            "notes",
        ]

        for field_name in comparable_fields:
            existing_value = (
                getattr(
                    order,
                    field_name,
                )
                or ""
            )

            requested_value = (
                validated_data.get(
                    field_name,
                    "",
                )
                or ""
            )

            if (
                str(existing_value)
                .strip()
                != str(requested_value)
                .strip()
            ):
                raise (
                    serializers
                    .ValidationError(
                        {
                            "checkout_token": (
                                "این شناسه خرید "
                                "قبلاً برای اطلاعات "
                                "دیگری استفاده شده است. "
                                "صفحه را تازه‌سازی کنید "
                                "و دوباره تلاش کنید."
                            )
                        }
                    )
                )

        if (
            shipping_method
            and order.shipping_method
            != shipping_method
        ):
            raise (
                serializers
                .ValidationError(
                    {
                        "checkout_token": (
                            "این شناسه خرید "
                            "قبلاً با روش ارسال "
                            "دیگری ثبت شده است."
                        )
                    }
                )
            )

        existing_items = sorted(
            (
                item.product_id,
                item.quantity,
            )
            for item in (
                order.items.all()
            )
        )

        requested_items = sorted(
            (
                item["product_id"],
                item["quantity"],
            )
            for item in items_data
        )

        if (
            existing_items
            != requested_items
        ):
            raise (
                serializers
                .ValidationError(
                    {
                        "checkout_token": (
                            "این شناسه خرید "
                            "قبلاً برای سبد دیگری "
                            "استفاده شده است. "
                            "صفحه را تازه‌سازی کنید."
                        )
                    }
                )
            )

    @transaction.atomic
    def create(
        self,
        validated_data,
    ):
        self.reused_order = False

        items_data = (
            validated_data.pop(
                "items"
            )
        )

        checkout_token = (
            validated_data.pop(
                "checkout_token"
            )
        )

        shipping_method = (
            validated_data.pop(
                "shipping_method",
                None,
            )
        )

        existing_order = (
            self._get_existing_order(
                checkout_token
            )
        )

        if existing_order:
            self._validate_existing_order(
                existing_order,
                validated_data,
                items_data,
                shipping_method,
            )

            self.reused_order = True
            return existing_order

        product_ids = [
            item["product_id"]
            for item in items_data
        ]

        products = (
            Product.objects
            .select_for_update()
            .filter(
                id__in=product_ids,
                is_active=True,
            )
        )

        product_map = {
            product.id: product
            for product in products
        }

        if (
            len(product_map)
            != len(product_ids)
        ):
            raise (
                serializers
                .ValidationError(
                    {
                        "items": (
                            "یک یا چند محصول "
                            "دیگر در دسترس نیست."
                        )
                    }
                )
            )

        subtotal_amount = Decimal(
            "0"
        )

        for item in items_data:
            product = product_map[
                item["product_id"]
            ]

            quantity = item[
                "quantity"
            ]

            if (
                quantity
                > product.stock
            ):
                raise (
                    serializers
                    .ValidationError(
                        {
                            "items": (
                                f"موجودی محصول "
                                f"«{product.name}» "
                                f"کافی نیست."
                            )
                        }
                    )
                )

            subtotal_amount += (
                product.price
                * quantity
            )

        store_settings = (
            StoreSettings.get_solo()
        )

        if (
            subtotal_amount
            < store_settings
            .free_shipping_threshold
            and not shipping_method
        ):
            raise (
                serializers
                .ValidationError(
                    {
                        "shipping_method": (
                            "برای ادامه خرید، "
                            "انتخاب روش ارسال "
                            "الزامی است."
                        )
                    }
                )
            )

        if not shipping_method:
            shipping_method = (
                Order
                .ShippingMethod
                .POST
            )

        shipping_cost = (
            Order
            .calculate_shipping_cost(
                shipping_method,
                subtotal_amount,
                store_settings=(
                    store_settings
                ),
            )
        )

        total_amount = (
            subtotal_amount
            + shipping_cost
        )

        try:
            with transaction.atomic():
                order = (
                    Order.objects.create(
                        checkout_token=(
                            checkout_token
                        ),
                        shipping_method=(
                            shipping_method
                        ),
                        subtotal_amount=(
                            subtotal_amount
                        ),
                        shipping_cost=(
                            shipping_cost
                        ),
                        total_amount=(
                            total_amount
                        ),
                        **validated_data,
                    )
                )

                order_items = []

                for item in items_data:
                    product = (
                        product_map[
                            item[
                                "product_id"
                            ]
                        ]
                    )

                    order_items.append(
                        OrderItem(
                            order=order,
                            product=product,
                            product_name=(
                                product.name
                            ),
                            unit_price=(
                                product.price
                            ),
                            quantity=(
                                item[
                                    "quantity"
                                ]
                            ),
                        )
                    )

                (
                    OrderItem.objects
                    .bulk_create(
                        order_items
                    )
                )

        except IntegrityError:
            existing_order = (
                self._get_existing_order(
                    checkout_token
                )
            )

            if existing_order is None:
                raise

            self._validate_existing_order(
                existing_order,
                validated_data,
                items_data,
                shipping_method,
            )

            self.reused_order = True
            return existing_order

        return order


class PaymentStartSerializer(
    serializers.Serializer
):
    order_id = (
        serializers.IntegerField(
            min_value=1,
        )
    )


class MockPaymentResultSerializer(
    serializers.Serializer
):
    result = (
        serializers.ChoiceField(
            choices=[
                "success",
                "failed",
            ]
        )
    )


class OrderTrackingRequestSerializer(
    serializers.Serializer
):
    tracking_code = (
        serializers.UUIDField()
    )

    phone = serializers.CharField(
        max_length=20,
        trim_whitespace=True,
    )

    def validate_phone(
        self,
        value,
    ):
        return (
            validate_iranian_mobile_number(
                value
            )
        )


class OrderTrackingItemSerializer(
    serializers.ModelSerializer
):
    line_total = (
        serializers
        .SerializerMethodField()
    )

    class Meta:
        model = OrderItem

        fields = [
            "product_name",
            "quantity",
            "unit_price",
            "line_total",
        ]

    def get_line_total(
        self,
        item,
    ):
        return item.line_total


class OrderTrackingSerializer(
    serializers.ModelSerializer
):
    status_label = (
        serializers.CharField(
            source=(
                "get_status_display"
            ),
            read_only=True,
        )
    )

    shipping_method_label = (
        serializers.CharField(
            source=(
                "get_shipping_method_display"
            ),
            read_only=True,
        )
    )

    items = (
        OrderTrackingItemSerializer(
            many=True,
            read_only=True,
        )
    )

    class Meta:
        model = Order

        fields = [
            "id",
            "tracking_code",
            "full_name",
            "province",
            "city",
            "status",
            "status_label",
            "shipping_method",
            "shipping_method_label",
            "shipment_tracking_code",
            "shipped_at",
            "subtotal_amount",
            "shipping_cost",
            "total_amount",
            "is_paid",
            "payment_reference",
            "paid_at",
            "created_at",
            "updated_at",
            "items",
        ]
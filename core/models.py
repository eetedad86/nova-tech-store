import uuid
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models, transaction
from django.utils import timezone


class Category(models.Model):
    name = models.CharField(
        "نام دسته‌بندی",
        max_length=120,
    )

    description = models.TextField(
        "توضیحات",
        blank=True,
    )

    image = models.ImageField(
        "تصویر دسته‌بندی",
        upload_to="categories/",
        blank=True,
        null=True,
    )

    sort_order = models.PositiveIntegerField(
        "ترتیب نمایش",
        default=0,
    )

    is_active = models.BooleanField(
        "فعال باشد",
        default=True,
    )

    created_at = models.DateTimeField(
        "تاریخ ایجاد",
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        "آخرین ویرایش",
        auto_now=True,
    )

    class Meta:
        verbose_name = "دسته‌بندی"
        verbose_name_plural = "دسته‌بندی‌ها"
        ordering = [
            "sort_order",
            "name",
        ]

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(
        Category,
        verbose_name="دسته‌بندی",
        on_delete=models.PROTECT,
        related_name="products",
    )

    name = models.CharField(
        "نام محصول",
        max_length=200,
    )

    short_description = models.CharField(
        "توضیح کوتاه",
        max_length=300,
        blank=True,
    )

    description = models.TextField(
        "توضیحات کامل",
        blank=True,
    )

    price = models.DecimalField(
        "قیمت",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
    )

    old_price = models.DecimalField(
        "قیمت قبلی",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        blank=True,
        null=True,
    )

    stock = models.PositiveIntegerField(
        "موجودی",
        default=0,
    )

    image = models.ImageField(
        "تصویر اصلی محصول",
        upload_to="products/",
        blank=True,
        null=True,
    )

    is_active = models.BooleanField(
        "فعال باشد",
        default=True,
    )

    is_featured = models.BooleanField(
        "محصول ویژه",
        default=False,
    )

    created_at = models.DateTimeField(
        "تاریخ ایجاد",
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        "آخرین ویرایش",
        auto_now=True,
    )

    class Meta:
        verbose_name = "محصول"
        verbose_name_plural = "محصولات"
        ordering = [
            "-created_at",
        ]

    @property
    def discount_percent(self):
        if (
            not self.old_price
            or self.old_price <= self.price
            or self.old_price <= 0
        ):
            return 0

        discount = (
            (self.old_price - self.price)
            / self.old_price
        ) * 100

        return int(discount)

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        verbose_name="محصول",
        on_delete=models.CASCADE,
        related_name="gallery_images",
    )

    image = models.ImageField(
        "تصویر",
        upload_to="products/gallery/",
    )

    alt_text = models.CharField(
        "متن جایگزین تصویر",
        max_length=200,
        blank=True,
    )

    sort_order = models.PositiveIntegerField(
        "ترتیب نمایش",
        default=0,
    )

    created_at = models.DateTimeField(
        "تاریخ ایجاد",
        auto_now_add=True,
    )

    class Meta:
        verbose_name = "تصویر محصول"
        verbose_name_plural = "تصاویر محصول"
        ordering = [
            "sort_order",
            "id",
        ]

    def __str__(self):
        return f"تصویر {self.product.name}"


class StoreSettings(models.Model):
    free_shipping_threshold = models.DecimalField(
        "حداقل مبلغ ارسال رایگان",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=Decimal("3000000"),
    )

    post_shipping_cost = models.DecimalField(
        "هزینه پست پیشتاز",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=Decimal("120000"),
    )

    tipax_shipping_cost = models.DecimalField(
        "هزینه تیپاکس",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=Decimal("180000"),
    )

    express_shipping_cost = models.DecimalField(
        "هزینه ارسال سریع شهری",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=Decimal("250000"),
    )

    updated_at = models.DateTimeField(
        "آخرین تغییر",
        auto_now=True,
    )

    class Meta:
        verbose_name = "تنظیمات فروشگاه"
        verbose_name_plural = "تنظیمات فروشگاه"

    @classmethod
    def get_solo(cls):
        settings_object, _ = (
            cls.objects.get_or_create(
                pk=1,
            )
        )

        return settings_object

    def get_shipping_cost(
        self,
        shipping_method,
    ):
        costs = {
            "post": self.post_shipping_cost,
            "tipax": self.tipax_shipping_cost,
            "express": self.express_shipping_cost,
        }

        try:
            return costs[shipping_method]
        except KeyError as error:
            raise ValidationError(
                "روش ارسال انتخاب‌شده معتبر نیست."
            ) from error

    def save(
        self,
        *args,
        **kwargs,
    ):
        self.pk = 1
        super().save(
            *args,
            **kwargs,
        )

    def delete(
        self,
        *args,
        **kwargs,
    ):
        raise ValidationError(
            "تنظیمات اصلی فروشگاه قابل حذف نیست."
        )

    def __str__(self):
        return "تنظیمات اصلی فروشگاه"


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = (
            "pending",
            "در انتظار بررسی",
        )

        PROCESSING = (
            "processing",
            "در حال آماده‌سازی",
        )

        SHIPPED = (
            "shipped",
            "ارسال‌شده",
        )

        DELIVERED = (
            "delivered",
            "تحویل‌شده",
        )

        CANCELED = (
            "canceled",
            "لغوشده",
        )

    class ShippingMethod(
        models.TextChoices
    ):
        POST = (
            "post",
            "پست پیشتاز",
        )

        TIPAX = (
            "tipax",
            "تیپاکس",
        )

        EXPRESS = (
            "express",
            "ارسال سریع شهری",
        )

    tracking_code = models.UUIDField(
        "کد پیگیری سفارش",
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )

    checkout_token = models.UUIDField(
        "شناسه یکتای فرایند خرید",
        unique=True,
        null=True,
        blank=True,
        editable=False,
        db_index=True,
    )

    full_name = models.CharField(
        "نام و نام خانوادگی",
        max_length=150,
    )

    phone = models.CharField(
        "شماره تماس",
        max_length=20,
    )

    province = models.CharField(
        "استان",
        max_length=100,
    )

    city = models.CharField(
        "شهر",
        max_length=100,
    )

    address = models.TextField(
        "آدرس کامل",
    )

    postal_code = models.CharField(
        "کد پستی",
        max_length=20,
    )

    notes = models.TextField(
        "توضیحات خریدار",
        blank=True,
    )

    admin_note = models.TextField(
        "یادداشت داخلی مدیر",
        blank=True,
    )

    shipping_method = models.CharField(
        "روش ارسال",
        max_length=20,
        choices=ShippingMethod.choices,
        default=ShippingMethod.POST,
    )

    subtotal_amount = models.DecimalField(
        "جمع مبلغ محصولات",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=0,
        editable=False,
    )

    shipping_cost = models.DecimalField(
        "هزینه ارسال",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=0,
        editable=False,
    )

    status = models.CharField(
        "وضعیت سفارش",
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    shipment_tracking_code = (
        models.CharField(
            "کد مرسوله",
            max_length=150,
            blank=True,
            db_index=True,
            help_text=(
                "کد رهگیری پست، تیپاکس "
                "یا کد ارسال شهری را وارد کنید."
            ),
        )
    )

    shipped_at = models.DateTimeField(
        "زمان ارسال",
        blank=True,
        null=True,
        editable=False,
    )

    total_amount = models.DecimalField(
        "مبلغ کل",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
        default=0,
    )

    is_paid = models.BooleanField(
        "پرداخت‌شده",
        default=False,
    )

    paid_at = models.DateTimeField(
        "زمان پرداخت",
        blank=True,
        null=True,
        editable=False,
    )

    stock_deducted = (
        models.BooleanField(
            "موجودی کسر شده",
            default=False,
            editable=False,
        )
    )

    payment_reference = (
        models.CharField(
            "شماره پیگیری پرداخت",
            max_length=150,
            blank=True,
        )
    )

    created_at = models.DateTimeField(
        "تاریخ ثبت",
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        "آخرین تغییر",
        auto_now=True,
    )

    class Meta:
        verbose_name = "سفارش"
        verbose_name_plural = "سفارش‌ها"
        ordering = [
            "-created_at",
        ]

    def clean(self):
        super().clean()

        errors = {}

        shipment_code = (
            self.shipment_tracking_code
            or ""
        ).strip()

        shipping_statuses = {
            self.Status.SHIPPED,
            self.Status.DELIVERED,
        }

        if self.status in shipping_statuses:
            if not self.is_paid:
                errors["status"] = (
                    "سفارش پرداخت‌نشده را "
                    "نمی‌توان ارسال یا "
                    "تحویل‌شده ثبت کرد."
                )

            if not shipment_code:
                errors[
                    "shipment_tracking_code"
                ] = (
                    "برای ثبت سفارش به‌عنوان "
                    "ارسال‌شده، واردکردن کد "
                    "مرسوله الزامی است."
                )

        if (
            self.status
            == self.Status.CANCELED
        ):
            if self.is_paid:
                errors["status"] = (
                    "سفارش پرداخت‌شده را "
                    "نمی‌توان مستقیماً لغو کرد. "
                    "ابتدا باید فرایند بازگشت "
                    "وجه انجام شود."
                )

            if (
                shipment_code
                or self.shipped_at
            ):
                errors["status"] = (
                    "سفارشی که اطلاعات ارسال "
                    "دارد، قابل لغو نیست."
                )

        if errors:
            raise ValidationError(
                errors
            )

    def save(
        self,
        *args,
        **kwargs,
    ):
        if self.shipment_tracking_code:
            self.shipment_tracking_code = (
                self.shipment_tracking_code
                .strip()
            )

        self.clean()

        should_set_shipped_at = (
            self.status
            in {
                self.Status.SHIPPED,
                self.Status.DELIVERED,
            }
            and self.shipped_at is None
        )

        if should_set_shipped_at:
            self.shipped_at = (
                timezone.now()
            )

            update_fields = kwargs.get(
                "update_fields"
            )

            if update_fields is not None:
                kwargs["update_fields"] = (
                    set(update_fields)
                    | {
                        "shipped_at",
                    }
                )

        super().save(
            *args,
            **kwargs,
        )

    @classmethod
    def calculate_shipping_cost(
        cls,
        shipping_method,
        subtotal_amount,
        store_settings=None,
    ):
        subtotal_amount = Decimal(
            subtotal_amount
        )

        store_settings = (
            store_settings
            or StoreSettings.get_solo()
        )

        if (
            subtotal_amount
            >= store_settings
            .free_shipping_threshold
        ):
            return Decimal("0")

        return (
            store_settings
            .get_shipping_cost(
                shipping_method
            )
        )

    @transaction.atomic
    def confirm_payment(
        self,
        payment_reference,
    ):
        if not payment_reference:
            raise ValidationError(
                "شماره پیگیری پرداخت الزامی است."
            )

        order = (
            Order.objects
            .select_for_update()
            .get(pk=self.pk)
        )

        if order.is_paid:
            return order

        if (
            order.status
            == Order.Status.CANCELED
        ):
            raise ValidationError(
                "سفارش لغوشده قابل پرداخت نیست."
            )

        order_items = list(
            order.items
            .select_related("product")
            .all()
        )

        if not order_items:
            raise ValidationError(
                "این سفارش هیچ محصولی ندارد."
            )

        product_ids = [
            item.product_id
            for item in order_items
        ]

        products = (
            Product.objects
            .select_for_update()
            .filter(
                id__in=product_ids
            )
        )

        product_map = {
            product.id: product
            for product in products
        }

        for item in order_items:
            product = product_map.get(
                item.product_id
            )

            if (
                product is None
                or not product.is_active
            ):
                raise ValidationError(
                    f"محصول «{item.product_name}» "
                    "در دسترس نیست."
                )

            if (
                product.stock
                < item.quantity
            ):
                raise ValidationError(
                    f"موجودی محصول "
                    f"«{product.name}» کافی نیست."
                )

        for item in order_items:
            product = product_map[
                item.product_id
            ]

            product.stock -= (
                item.quantity
            )

            product.save(
                update_fields=[
                    "stock",
                ]
            )

        order.is_paid = True
        order.payment_reference = (
            payment_reference
        )
        order.paid_at = timezone.now()
        order.stock_deducted = True

        order.save(
            update_fields=[
                "is_paid",
                "payment_reference",
                "paid_at",
                "stock_deducted",
                "updated_at",
            ]
        )

        return order

    def __str__(self):
        return (
            f"سفارش {self.id} - "
            f"{self.full_name}"
        )


class OrderItem(models.Model):
    order = models.ForeignKey(
        Order,
        verbose_name="سفارش",
        on_delete=models.CASCADE,
        related_name="items",
    )

    product = models.ForeignKey(
        Product,
        verbose_name="محصول",
        on_delete=models.PROTECT,
        related_name="order_items",
    )

    product_name = models.CharField(
        "نام محصول هنگام خرید",
        max_length=200,
    )

    unit_price = models.DecimalField(
        "قیمت واحد",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
    )

    quantity = (
        models.PositiveIntegerField(
            "تعداد",
            validators=[
                MinValueValidator(1),
            ],
        )
    )

    class Meta:
        verbose_name = "قلم سفارش"
        verbose_name_plural = "اقلام سفارش"
        ordering = [
            "id",
        ]

    @property
    def line_total(self):
        if (
            self.unit_price is None
            or self.quantity is None
        ):
            return 0

        return (
            self.unit_price
            * self.quantity
        )

    def __str__(self):
        return (
            f"{self.product_name} "
            f"× {self.quantity}"
        )


class PaymentTransaction(
    models.Model
):
    class Status(models.TextChoices):
        PENDING = (
            "pending",
            "در انتظار پرداخت",
        )

        SUCCESS = (
            "success",
            "پرداخت موفق",
        )

        FAILED = (
            "failed",
            "پرداخت ناموفق",
        )

    order = models.ForeignKey(
        Order,
        verbose_name="سفارش",
        on_delete=models.CASCADE,
        related_name=(
            "payment_transactions"
        ),
    )

    token = models.UUIDField(
        "شناسه تراکنش",
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )

    amount = models.DecimalField(
        "مبلغ تراکنش",
        max_digits=14,
        decimal_places=0,
        validators=[
            MinValueValidator(0),
        ],
    )

    status = models.CharField(
        "وضعیت تراکنش",
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    reference_id = (
        models.CharField(
            "شماره پیگیری درگاه",
            max_length=150,
            blank=True,
        )
    )

    gateway_message = models.TextField(
        "پیام درگاه",
        blank=True,
    )

    created_at = models.DateTimeField(
        "تاریخ ایجاد",
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        "آخرین تغییر",
        auto_now=True,
    )

    class Meta:
        verbose_name = "تراکنش پرداخت"
        verbose_name_plural = (
            "تراکنش‌های پرداخت"
        )
        ordering = [
            "-created_at",
        ]

    def __str__(self):
        return (
            f"تراکنش سفارش "
            f"{self.order_id}"
        )
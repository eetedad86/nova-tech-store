from django.conf import settings
from django.core.exceptions import (
    ValidationError,
)
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from rest_framework import (
    generics,
    status,
)
from rest_framework.generics import (
    CreateAPIView,
    ListAPIView,
    RetrieveAPIView,
)
from rest_framework.response import (
    Response,
)
from rest_framework.views import (
    APIView,
)

from .models import (
    Category,
    Order,
    PaymentTransaction,
    Product,
    StoreSettings,
)
from .serializers import (
    CategorySerializer,
    MockPaymentResultSerializer,
    OrderCreateSerializer,
    OrderTrackingRequestSerializer,
    OrderTrackingSerializer,
    PaymentStartSerializer,
    ProductSerializer,
    StoreSettingsSerializer,
)


def health_check(request):
    return JsonResponse(
        {
            "status": "success",
            "message": (
                "ارتباط فرانت‌اند و "
                "بک‌اند برقرار شد."
            ),
        },
        json_dumps_params={
            "ensure_ascii": False,
        },
    )


PERSIAN_AND_ARABIC_DIGITS = (
    str.maketrans(
        "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩",
        "01234567890123456789",
    )
)


def normalize_phone(value):
    translated_value = str(
        value
    ).translate(
        PERSIAN_AND_ARABIC_DIGITS
    )

    return "".join(
        character
        for character
        in translated_value
        if character.isdigit()
    )


def build_payment_response(
    payment,
):
    payment_url = (
        f"{settings.FRONTEND_URL}"
        f"/payment/mock/"
        f"{payment.token}"
    )

    return {
        "transaction_id": (
            payment.id
        ),
        "token": str(
            payment.token
        ),
        "amount": str(
            payment.amount
        ),
        "payment_url": payment_url,
    }


class StoreSettingsAPIView(
    APIView
):
    def get(
        self,
        request,
    ):
        store_settings = (
            StoreSettings.get_solo()
        )

        serializer = (
            StoreSettingsSerializer(
                store_settings,
                context={
                    "request": request,
                },
            )
        )

        return Response(
            serializer.data,
            status=(
                status.HTTP_200_OK
            ),
        )


class CategoryListAPIView(
    generics.ListAPIView
):
    serializer_class = (
        CategorySerializer
    )

    queryset = (
        Category.objects
        .filter(
            is_active=True
        )
        .order_by(
            "sort_order",
            "name",
        )
    )


class ProductListAPIView(
    ListAPIView
):
    serializer_class = (
        ProductSerializer
    )

    queryset = (
        Product.objects
        .filter(
            is_active=True
        )
        .select_related(
            "category"
        )
        .prefetch_related(
            "gallery_images"
        )
        .order_by(
            "-created_at"
        )
    )


class ProductDetailAPIView(
    RetrieveAPIView
):
    serializer_class = (
        ProductSerializer
    )

    queryset = (
        Product.objects
        .filter(
            is_active=True
        )
        .select_related(
            "category"
        )
        .prefetch_related(
            "gallery_images"
        )
    )


class OrderTrackingAPIView(
    APIView
):
    def post(
        self,
        request,
    ):
        request_serializer = (
            OrderTrackingRequestSerializer(
                data=request.data
            )
        )

        request_serializer.is_valid(
            raise_exception=True
        )

        tracking_code = (
            request_serializer
            .validated_data[
                "tracking_code"
            ]
        )

        submitted_phone = (
            normalize_phone(
                request_serializer
                .validated_data[
                    "phone"
                ]
            )
        )

        try:
            order = (
                Order.objects
                .prefetch_related(
                    "items"
                )
                .get(
                    tracking_code=(
                        tracking_code
                    )
                )
            )

        except Order.DoesNotExist:
            return Response(
                {
                    "detail": (
                        "سفارشی با این "
                        "اطلاعات پیدا نشد."
                    )
                },
                status=(
                    status
                    .HTTP_404_NOT_FOUND
                ),
            )

        if (
            submitted_phone
            != normalize_phone(
                order.phone
            )
        ):
            return Response(
                {
                    "detail": (
                        "سفارشی با این "
                        "اطلاعات پیدا نشد."
                    )
                },
                status=(
                    status
                    .HTTP_404_NOT_FOUND
                ),
            )

        response_serializer = (
            OrderTrackingSerializer(
                order,
                context={
                    "request": request,
                },
            )
        )

        return Response(
            response_serializer.data,
            status=(
                status.HTTP_200_OK
            ),
        )


class OrderCreateAPIView(
    CreateAPIView
):
    serializer_class = (
        OrderCreateSerializer
    )

    queryset = (
        Order.objects.all()
    )

    def create(
        self,
        request,
        *args,
        **kwargs,
    ):
        serializer = (
            self.get_serializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        self.perform_create(
            serializer
        )

        was_reused = getattr(
            serializer,
            "reused_order",
            False,
        )

        response_status = (
            status.HTTP_200_OK
            if was_reused
            else status.HTTP_201_CREATED
        )

        headers = (
            self.get_success_headers(
                serializer.data
            )
        )

        return Response(
            serializer.data,
            status=response_status,
            headers=headers,
        )


class PaymentStartAPIView(
    APIView
):
    @transaction.atomic
    def post(
        self,
        request,
    ):
        serializer = (
            PaymentStartSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        order_id = (
            serializer
            .validated_data[
                "order_id"
            ]
        )

        try:
            order = (
                Order.objects
                .select_for_update()
                .prefetch_related(
                    "items"
                )
                .get(
                    pk=order_id
                )
            )

        except Order.DoesNotExist:
            return Response(
                {
                    "detail": (
                        "سفارش موردنظر "
                        "پیدا نشد."
                    )
                },
                status=(
                    status
                    .HTTP_404_NOT_FOUND
                ),
            )

        if order.is_paid:
            return Response(
                {
                    "detail": (
                        "این سفارش قبلاً "
                        "پرداخت شده است."
                    )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        if (
            order.status
            == Order.Status.CANCELED
        ):
            return Response(
                {
                    "detail": (
                        "سفارش لغوشده "
                        "قابل پرداخت نیست."
                    )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        if not order.items.exists():
            return Response(
                {
                    "detail": (
                        "این سفارش هیچ "
                        "محصولی ندارد."
                    )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        pending_payments = list(
            PaymentTransaction.objects
            .select_for_update()
            .filter(
                order=order,
                status=(
                    PaymentTransaction
                    .Status
                    .PENDING
                ),
            )
            .order_by(
                "-created_at"
            )
        )

        reusable_payment = None

        for (
            index,
            pending_payment,
        ) in enumerate(
            pending_payments
        ):
            if (
                index == 0
                and pending_payment.amount
                == order.total_amount
            ):
                reusable_payment = (
                    pending_payment
                )

                continue

            pending_payment.status = (
                PaymentTransaction
                .Status
                .FAILED
            )

            pending_payment.gateway_message = (
                "این تراکنش به دلیل "
                "ایجاد تراکنش جدیدتر "
                "یا تغییر مبلغ سفارش، "
                "منقضی شد."
            )

            pending_payment.updated_at = (
                timezone.now()
            )

            pending_payment.save(
                update_fields=[
                    "status",
                    "gateway_message",
                    "updated_at",
                ]
            )

        if reusable_payment:
            return Response(
                build_payment_response(
                    reusable_payment
                ),
                status=(
                    status.HTTP_200_OK
                ),
            )

        payment = (
            PaymentTransaction
            .objects
            .create(
                order=order,
                amount=(
                    order.total_amount
                ),
            )
        )

        return Response(
            build_payment_response(
                payment
            ),
            status=(
                status.HTTP_201_CREATED
            ),
        )


class MockPaymentVerifyAPIView(
    APIView
):
    @transaction.atomic
    def post(
        self,
        request,
        token,
    ):
        serializer = (
            MockPaymentResultSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        try:
            payment = (
                PaymentTransaction
                .objects
                .select_for_update()
                .select_related(
                    "order"
                )
                .get(
                    token=token
                )
            )

        except (
            PaymentTransaction
            .DoesNotExist
        ):
            return Response(
                {
                    "detail": (
                        "تراکنش پرداخت "
                        "پیدا نشد."
                    )
                },
                status=(
                    status
                    .HTTP_404_NOT_FOUND
                ),
            )

        if (
            payment.status
            == PaymentTransaction
            .Status
            .SUCCESS
        ):
            return Response(
                {
                    "status": "success",
                    "order_id": (
                        payment.order_id
                    ),
                    "tracking_code": str(
                        payment
                        .order
                        .tracking_code
                    ),
                    "total_amount": str(
                        payment
                        .order
                        .total_amount
                    ),
                    "reference_id": (
                        payment
                        .reference_id
                    ),
                },
                status=(
                    status.HTTP_200_OK
                ),
            )

        if (
            payment.status
            == PaymentTransaction
            .Status
            .FAILED
        ):
            return Response(
                {
                    "detail": (
                        "این تراکنش قبلاً "
                        "ناموفق ثبت شده است."
                    )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        result = (
            serializer
            .validated_data[
                "result"
            ]
        )

        if result == "failed":
            payment.status = (
                PaymentTransaction
                .Status
                .FAILED
            )

            payment.gateway_message = (
                "پرداخت آزمایشی توسط "
                "کاربر لغو شد."
            )

            payment.save(
                update_fields=[
                    "status",
                    "gateway_message",
                    "updated_at",
                ]
            )

            return Response(
                {
                    "status": "failed",
                    "detail": (
                        "پرداخت ناموفق بود."
                    ),
                },
                status=(
                    status.HTTP_200_OK
                ),
            )

        if payment.order.is_paid:
            payment.status = (
                PaymentTransaction
                .Status
                .FAILED
            )

            payment.gateway_message = (
                "سفارش قبلاً توسط "
                "تراکنش دیگری پرداخت "
                "شده است."
            )

            payment.save(
                update_fields=[
                    "status",
                    "gateway_message",
                    "updated_at",
                ]
            )

            return Response(
                {
                    "detail": (
                        "این سفارش قبلاً "
                        "پرداخت شده است."
                    )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        reference_id = (
            "TEST-"
            + str(
                payment.token
            )
            .replace(
                "-",
                "",
            )[:12]
            .upper()
        )

        try:
            confirmed_order = (
                payment
                .order
                .confirm_payment(
                    reference_id
                )
            )

        except ValidationError as error:
            message = " ".join(
                error.messages
            )

            payment.status = (
                PaymentTransaction
                .Status
                .FAILED
            )

            payment.gateway_message = (
                message
            )

            payment.save(
                update_fields=[
                    "status",
                    "gateway_message",
                    "updated_at",
                ]
            )

            return Response(
                {
                    "detail": message
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        payment.status = (
            PaymentTransaction
            .Status
            .SUCCESS
        )

        payment.reference_id = (
            reference_id
        )

        payment.gateway_message = (
            "پرداخت آزمایشی با "
            "موفقیت تأیید شد."
        )

        payment.save(
            update_fields=[
                "status",
                "reference_id",
                "gateway_message",
                "updated_at",
            ]
        )

        return Response(
            {
                "status": "success",
                "order_id": (
                    confirmed_order.id
                ),
                "tracking_code": str(
                    confirmed_order
                    .tracking_code
                ),
                "total_amount": str(
                    confirmed_order
                    .total_amount
                ),
                "reference_id": (
                    reference_id
                ),
            },
            status=(
                status.HTTP_200_OK
            ),
        )
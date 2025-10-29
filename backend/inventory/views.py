from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from .models import (
    CPU,
    Laptop,
    LCD,
    Keyboard,
    Mouse,
    OtherInventory,
    Cable,
    Headset,
    InventoryDistribution,
)
from .serializers import (
    CPUSerializer,
    LaptopSerializer,
    LCDSerializer,
    KeyboardSerializer,
    MouseSerializer,
    OtherInventorySerializer,
    CableSerializer,
    HeadsetSerializer,
    InventoryDistributionSerializer,
)


class InventoryPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class BaseInventoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = InventoryPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    ordering_fields = ["model", "serial_no", "quantity", "in_use", "remaining", "created_at"]
    ordering = ["model"]
    search_fields = ["model", "serial_no", "description"]


class CPUViewSet(BaseInventoryViewSet):
    queryset = CPU.objects.all()
    serializer_class = CPUSerializer


class LaptopViewSet(BaseInventoryViewSet):
    queryset = Laptop.objects.all()
    serializer_class = LaptopSerializer


class LCDViewSet(BaseInventoryViewSet):
    queryset = LCD.objects.all()
    serializer_class = LCDSerializer


class KeyboardViewSet(BaseInventoryViewSet):
    queryset = Keyboard.objects.all()
    serializer_class = KeyboardSerializer


class MouseViewSet(BaseInventoryViewSet):
    queryset = Mouse.objects.all()
    serializer_class = MouseSerializer


class OtherInventoryViewSet(BaseInventoryViewSet):
    queryset = OtherInventory.objects.all()
    serializer_class = OtherInventorySerializer
    ordering_fields = ["name", "serial_no", "quantity", "in_use", "remaining", "created_at"]
    ordering = ["name"]
    search_fields = ["name", "serial_no", "description"]


class CableViewSet(BaseInventoryViewSet):
    queryset = Cable.objects.all()
    serializer_class = CableSerializer


class HeadsetViewSet(BaseInventoryViewSet):
    queryset = Headset.objects.all()
    serializer_class = HeadsetSerializer


class InventoryDistributionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = InventoryDistribution.objects.select_related("employee", "employee__user").all()
    serializer_class = InventoryDistributionSerializer
    pagination_class = InventoryPagination
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    ordering_fields = [
        "inventory_date",
        "created_at",
        "employee__employee_code",
        "employee__full_name",
    ]
    ordering = ["-inventory_date", "-created_at"]
    search_fields = [
        "employee__employee_code",
        "employee__full_name",
        "employee__designation",
        "notes",
    ]

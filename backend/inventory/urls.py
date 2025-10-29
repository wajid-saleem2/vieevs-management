from rest_framework.routers import DefaultRouter

from .views import (
    CPUViewSet,
    LaptopViewSet,
    LCDViewSet,
    KeyboardViewSet,
    MouseViewSet,
    OtherInventoryViewSet,
    CableViewSet,
    HeadsetViewSet,
    InventoryDistributionViewSet,
)

router = DefaultRouter()
router.register(r'cpus', CPUViewSet, basename='inventory-cpu')
router.register(r'laptops', LaptopViewSet, basename='inventory-laptop')
router.register(r'lcds', LCDViewSet, basename='inventory-lcd')
router.register(r'keyboards', KeyboardViewSet, basename='inventory-keyboard')
router.register(r'mice', MouseViewSet, basename='inventory-mouse')
router.register(r'others', OtherInventoryViewSet, basename='inventory-other')
router.register(r'cables', CableViewSet, basename='inventory-cable')
router.register(r"headsets", HeadsetViewSet, basename="inventory-headset")
router.register(r"distributions", InventoryDistributionViewSet, basename="inventory-distribution")

urlpatterns = router.urls

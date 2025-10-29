from django.contrib import admin

from .models import (
    CPU,
    Laptop,
    LCD,
    Keyboard,
    Mouse,
    OtherInventory,
    Cable,
    Headset,
)


class BaseInventoryAdmin(admin.ModelAdmin):
    list_per_page = 25
    search_fields = ("model", "serial_no")
    list_filter = ("created_at",)
    readonly_fields = ("remaining", "created_at", "updated_at")

    fieldsets = (
        (None, {
            "fields": ("model", "serial_no", "description"),
        }),
        ("Inventory", {
            "fields": ("quantity", "in_use", "remaining"),
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at"),
        }),
    )


@admin.register(CPU)
class CPUAdmin(BaseInventoryAdmin):
    list_display = ("model", "ram", "rom", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(Laptop)
class LaptopAdmin(BaseInventoryAdmin):
    list_display = ("model", "ram", "rom", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(LCD)
class LCDAdmin(BaseInventoryAdmin):
    list_display = ("model", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(Keyboard)
class KeyboardAdmin(BaseInventoryAdmin):
    list_display = ("model", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(Mouse)
class MouseAdmin(BaseInventoryAdmin):
    list_display = ("model", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(OtherInventory)
class OtherInventoryAdmin(admin.ModelAdmin):
    list_display = ("name", "serial_no", "quantity", "in_use", "remaining", "created_at")
    search_fields = ("name", "serial_no")
    list_filter = ("created_at",)
    readonly_fields = ("remaining", "created_at", "updated_at")
    fieldsets = (
        (None, {
            "fields": ("name", "serial_no", "description"),
        }),
        ("Inventory", {
            "fields": ("quantity", "in_use", "remaining"),
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at"),
        }),
    )


@admin.register(Cable)
class CableAdmin(BaseInventoryAdmin):
    list_display = ("model", "serial_no", "quantity", "in_use", "remaining", "created_at")


@admin.register(Headset)
class HeadsetAdmin(BaseInventoryAdmin):
    list_display = ("model", "serial_no", "quantity", "in_use", "remaining", "created_at")

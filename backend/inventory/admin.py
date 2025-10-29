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
    InventoryDistribution,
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


@admin.register(InventoryDistribution)
class InventoryDistributionAdmin(admin.ModelAdmin):
    list_display = (
        "inventory_date",
        "employee_code",
        "employee_name",
        "employee_designation",
        "cpu_quantity",
        "laptop_quantity",
        "lcd_quantity",
        "keyboard_quantity",
        "mouse_quantity",
        "headset_quantity",
        "other_quantity",
        "cable_quantity",
    )
    search_fields = (
        "employee__employee_code",
        "employee__full_name",
        "employee__designation",
        "notes",
    )
    list_filter = (
        "inventory_date",
        "employee__designation",
        "cpu",
        "laptop",
        "lcd",
        "keyboard",
        "mouse",
        "headset",
        "other",
        "cable",
    )
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        ("Employee", {
            "fields": ("employee", "inventory_date", "notes"),
        }),
        ("Allocations", {
            "fields": (
                ("cpu", "cpu_quantity"),
                ("laptop", "laptop_quantity"),
                ("lcd", "lcd_quantity"),
                ("keyboard", "keyboard_quantity"),
                ("mouse", "mouse_quantity"),
                ("headset", "headset_quantity"),
                ("other", "other_quantity"),
                ("cable", "cable_quantity"),
            ),
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at"),
        }),
    )

    @admin.display(ordering="employee__employee_code", description="EMP ID")
    def employee_code(self, obj):
        return obj.employee.employee_code or obj.employee_id

    @admin.display(ordering="employee__full_name", description="Name")
    def employee_name(self, obj):
        return obj.employee.full_name or obj.employee.user.get_full_name()

    @admin.display(ordering="employee__designation", description="Designation")
    def employee_designation(self, obj):
        return obj.employee.designation or "—"

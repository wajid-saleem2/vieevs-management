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
        "total_items_display",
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
    )
    readonly_fields = ("created_at", "updated_at", "lines_summary")
    fieldsets = (
        ("Employee", {
            "fields": ("employee", "inventory_date", "notes"),
        }),
        ("Allocations", {
            "fields": ("lines_summary",),
            "classes": ("collapse",),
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

    @admin.display(description="Total Items")
    def total_items_display(self, obj):
        totals = obj.totals_by_category()
        parts = [
            f"{InventoryDistribution.CATEGORY_CONFIG[key]['label']}: {qty}"
            for key, qty in totals.items() if qty
        ]
        return ", ".join(parts) if parts else "—"

    def lines_summary(self, obj):
        lines = obj.lines.all().order_by("category", "id")
        if not lines:
            return "No allocations recorded."
        chunks = []
        label_map = InventoryDistribution.CATEGORY_CONFIG
        for line in lines:
            label = label_map[line.category]["label"]
            item = line.get_inventory_item()
            if item:
                item_label = getattr(item, "model", None) or getattr(item, "name", None) or f"Item #{item.pk}"
                extras = []
                if isinstance(item, CPU) or isinstance(item, Laptop):
                    specs = " / ".join(
                        part for part in [getattr(item, "ram", None), getattr(item, "rom", None)] if part
                    )
                    if specs:
                        extras.append(specs)
                serial = getattr(item, "serial_no", None)
                if serial:
                    extras.append(f"Serial: {serial}")
                if not extras and getattr(item, "name", None):
                    extras.append(item.name)
                detail = item_label
                if extras:
                    detail = f"{detail} ({'; '.join(extras)})"
            else:
                detail = f"Item #{line.inventory_item_id}"

            chunks.append(f"{label}: {detail} × {line.quantity}")
        return "\n".join(chunks)

    lines_summary.short_description = "Allocations"

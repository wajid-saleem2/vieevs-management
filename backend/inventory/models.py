from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.utils import timezone


class TimestampedModel(models.Model):
    """Abstract base model with created/updated timestamps."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class InventoryTrackedModel(TimestampedModel):
    quantity = models.PositiveIntegerField(default=1)
    in_use = models.PositiveIntegerField(default=0)
    remaining = models.PositiveIntegerField(default=1, editable=False)

    class Meta:
        abstract = True

    def clean(self):
        super().clean()
        serial = getattr(self, "serial_no", None)
        if serial:
            duplicate_exists = (
                self.__class__.objects
                .filter(serial_no__iexact=serial)
                .exclude(pk=self.pk)
                .exists()
            )
            if duplicate_exists:
                raise ValidationError({"serial_no": "An item with this serial number already exists."})

    def save(self, *args, **kwargs):
        # Normalize values and derive remaining stock
        self.quantity = max(self.quantity or 0, 0)
        self.in_use = max(min(self.in_use or 0, self.quantity), 0)
        self.remaining = max(self.quantity - self.in_use, 0)
        self.full_clean()
        super().save(*args, **kwargs)


class CPU(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    ram = models.CharField(max_length=50, help_text="Installed RAM configuration")
    rom = models.CharField(max_length=50, help_text="Storage/ROM configuration")
    serial_no = models.CharField(max_length=100, blank=True, null=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"CPU {self.model} ({identifier})"


class Laptop(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    ram = models.CharField(max_length=50)
    rom = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Laptop {self.model} ({identifier})"


class LCD(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"LCD {self.model} ({identifier})"


class Keyboard(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Keyboard {self.model} ({identifier})"


class Mouse(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Mouse {self.model} ({identifier})"


class OtherInventory(InventoryTrackedModel):
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        verbose_name = "Other Inventory Item"
        verbose_name_plural = "Other Inventory Items"
        ordering = ["name", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"{self.name} ({identifier})"


class Cable(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Cable {self.model} ({identifier})"


class Headset(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Headset {self.model} ({identifier})"


class InventoryDistribution(TimestampedModel):
    employee = models.ForeignKey(
        "accounts.Employee",
        on_delete=models.CASCADE,
        related_name="inventory_distributions",
    )
    inventory_date = models.DateField(default=timezone.now)

    cpu = models.ForeignKey(
        CPU,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="cpu_distributions",
    )
    cpu_quantity = models.PositiveIntegerField(default=0)

    laptop = models.ForeignKey(
        Laptop,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="laptop_distributions",
    )
    laptop_quantity = models.PositiveIntegerField(default=0)

    lcd = models.ForeignKey(
        LCD,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="lcd_distributions",
    )
    lcd_quantity = models.PositiveIntegerField(default=0)

    keyboard = models.ForeignKey(
        Keyboard,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="keyboard_distributions",
    )
    keyboard_quantity = models.PositiveIntegerField(default=0)

    mouse = models.ForeignKey(
        Mouse,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="mouse_distributions",
    )
    mouse_quantity = models.PositiveIntegerField(default=0)

    other = models.ForeignKey(
        OtherInventory,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="other_distributions",
    )
    other_quantity = models.PositiveIntegerField(default=0)

    cable = models.ForeignKey(
        Cable,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="cable_distributions",
    )
    cable_quantity = models.PositiveIntegerField(default=0)

    headset = models.ForeignKey(
        Headset,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="headset_distributions",
    )
    headset_quantity = models.PositiveIntegerField(default=0)

    notes = models.TextField(blank=True)

    CATEGORY_CONFIG = (
        ("cpu", "cpu_quantity", CPU),
        ("laptop", "laptop_quantity", Laptop),
        ("lcd", "lcd_quantity", LCD),
        ("keyboard", "keyboard_quantity", Keyboard),
        ("mouse", "mouse_quantity", Mouse),
        ("headset", "headset_quantity", Headset),
        ("other", "other_quantity", OtherInventory),
        ("cable", "cable_quantity", Cable),
    )

    class Meta:
        ordering = ["-inventory_date", "-created_at"]
        verbose_name = "Inventory Distribution"
        verbose_name_plural = "Inventory Distributions"

    def __str__(self):
        employee_code = self.employee.employee_code or self.employee_id
        return f"Distribution for {employee_code} on {self.inventory_date}"

    def clean(self):
        errors = {}
        previous_allocations = {}
        if self.pk:
            previous = InventoryDistribution.objects.get(pk=self.pk)
            previous_allocations = previous._collect_allocations()

        current_allocations = self._collect_allocations()
        for item_field, quantity_field, _ in self.CATEGORY_CONFIG:
            item = current_allocations[item_field]["item"]
            quantity = current_allocations[item_field]["quantity"]
            prev_item = previous_allocations.get(item_field, {}).get("item")
            prev_quantity = previous_allocations.get(item_field, {}).get("quantity", 0)

            if quantity < 0:
                errors[quantity_field] = "Quantity cannot be negative."
                continue

            if quantity > 0 and item is None:
                errors[item_field] = "Select an inventory item for the entered quantity."
                continue

            if item:
                available = item.quantity - item.in_use
                if self.pk and item == prev_item:
                    available += prev_quantity
                if quantity > available:
                    errors[quantity_field] = (
                        f"Only {available} unit(s) available for allocation."
                    )

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        previous_allocations = {}
        with transaction.atomic():
            self.full_clean()
            if self.pk:
                previous = (
                    InventoryDistribution.objects.select_for_update()
                    .get(pk=self.pk)
                )
                previous_allocations = previous._collect_allocations()
            super().save(*args, **kwargs)
            self._apply_allocation_changes(previous_allocations, self._collect_allocations())

    def delete(self, *args, **kwargs):
        with transaction.atomic():
            previous_allocations = self._collect_allocations()
            empty_allocations = {
                key: {"item": None, "quantity": 0}
                for key, _, _ in self.CATEGORY_CONFIG
            }
            self._apply_allocation_changes(previous_allocations, new_allocations=empty_allocations)
            super().delete(*args, **kwargs)

    def _collect_allocations(self):
        allocations = {}
        for item_field, quantity_field, _ in self.CATEGORY_CONFIG:
            allocations[item_field] = {
                "item": getattr(self, item_field),
                "quantity": getattr(self, quantity_field) or 0,
            }
        return allocations

    def _apply_allocation_changes(self, previous_allocations, new_allocations):
        current_allocations = new_allocations
        for item_field, quantity_field, _ in self.CATEGORY_CONFIG:
            prev_item = previous_allocations.get(item_field, {}).get("item")
            prev_quantity = previous_allocations.get(item_field, {}).get("quantity", 0)
            new_item = current_allocations.get(item_field, {}).get("item")
            new_quantity = current_allocations.get(item_field, {}).get("quantity", 0)

            if prev_item == new_item:
                delta = new_quantity - prev_quantity
                if delta:
                    self._update_inventory_usage(prev_item, delta)
            else:
                if prev_item and prev_quantity:
                    self._update_inventory_usage(prev_item, -prev_quantity)
                if new_item and new_quantity:
                    self._update_inventory_usage(new_item, new_quantity)

    def _update_inventory_usage(self, item, delta):
        if not item or delta == 0:
            return

        inventory = item.__class__.objects.select_for_update().get(pk=item.pk)
        proposed = (inventory.in_use or 0) + delta
        if proposed < 0:
            raise ValidationError("Allocated quantity cannot exceed items in use.")
        if proposed > inventory.quantity:
            raise ValidationError("Allocated quantity exceeds available stock.")

        inventory.in_use = proposed
        inventory.save()

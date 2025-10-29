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
    notes = models.TextField(blank=True)

    CATEGORY_CONFIG = {
        "cpu": {"label": "CPU", "model": CPU},
        "laptop": {"label": "Laptop", "model": Laptop},
        "lcd": {"label": "LCD", "model": LCD},
        "keyboard": {"label": "Keyboard", "model": Keyboard},
        "mouse": {"label": "Mouse", "model": Mouse},
        "headset": {"label": "Headset", "model": Headset},
        "other": {"label": "Other", "model": OtherInventory},
        "cable": {"label": "Cables", "model": Cable},
    }

    CATEGORY_CHOICES = [
        (key, config["label"])
        for key, config in CATEGORY_CONFIG.items()
    ]

    class Meta:
        ordering = ["-inventory_date", "-created_at"]
        verbose_name = "Inventory Distribution"
        verbose_name_plural = "Inventory Distributions"

    def __str__(self):
        employee_code = self.employee.employee_code or self.employee_id
        return f"Distribution for {employee_code} on {self.inventory_date}"

    @classmethod
    def get_category_model(cls, category):
        config = cls.CATEGORY_CONFIG.get(category)
        if not config:
            raise ValidationError({"category": "Invalid inventory category."})
        return config["model"]

    @classmethod
    def get_category_label(cls, category):
        config = cls.CATEGORY_CONFIG.get(category)
        return config["label"] if config else category

    @classmethod
    def _apply_item_delta(cls, category, item_id, delta):
        if delta == 0:
            return
        model = cls.get_category_model(category)
        with transaction.atomic():
            inventory = model.objects.select_for_update().get(pk=item_id)
            proposed = (inventory.in_use or 0) + delta
            if proposed < 0:
                raise ValidationError("Allocated quantity cannot exceed items in use.")
            if proposed > inventory.quantity:
                raise ValidationError("Allocated quantity exceeds available stock.")
            inventory.in_use = proposed
            inventory.save()

    def totals_by_category(self):
        totals = {key: 0 for key in self.CATEGORY_CONFIG.keys()}
        for line in self.lines.all():
            totals[line.category] = totals.get(line.category, 0) + (line.quantity or 0)
        return totals


class InventoryDistributionLine(models.Model):
    distribution = models.ForeignKey(
        InventoryDistribution,
        on_delete=models.CASCADE,
        related_name="lines",
    )
    category = models.CharField(max_length=32, choices=InventoryDistribution.CATEGORY_CHOICES)
    inventory_item_id = models.PositiveIntegerField()
    quantity = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["category", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["distribution", "category", "inventory_item_id"],
                name="unique_distribution_item_assignment",
            )
        ]

    def __str__(self):
        label = InventoryDistribution.get_category_label(self.category)
        return f"{label} allocation (qty {self.quantity})"

    def clean(self):
        super().clean()
        errors = {}
        if self.quantity < 0:
            errors["quantity"] = "Quantity cannot be negative."

        model = InventoryDistribution.get_category_model(self.category)

        try:
            item = model.objects.get(pk=self.inventory_item_id)
        except model.DoesNotExist:
            errors["inventory_item_id"] = "Selected inventory item does not exist."
            item = None

        if item:
            available = (item.quantity or 0) - (item.in_use or 0)
            if self.pk:
                previous = type(self).objects.get(pk=self.pk)
                if (
                    previous.category == self.category
                    and previous.inventory_item_id == self.inventory_item_id
                ):
                    available += previous.quantity

            if self.quantity > available:
                errors["quantity"] = (
                    f"Only {available} unit(s) available for allocation."
                )

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        with transaction.atomic():
            previous = None
            if self.pk:
                previous = (
                    type(self)
                    .objects.select_for_update()
                    .get(pk=self.pk)
                )
            self.full_clean()
            super().save(*args, **kwargs)
            self._apply_usage_changes(previous)

    def delete(self, *args, **kwargs):
        with transaction.atomic():
            quantity = self.quantity
            category = self.category
            item_id = self.inventory_item_id
            super().delete(*args, **kwargs)
            if quantity:
                InventoryDistribution._apply_item_delta(category, item_id, -quantity)

    def _apply_usage_changes(self, previous):
        if previous:
            InventoryDistribution._apply_item_delta(
                previous.category,
                previous.inventory_item_id,
                -previous.quantity,
            )
        if self.quantity:
            InventoryDistribution._apply_item_delta(
                self.category,
                self.inventory_item_id,
                self.quantity,
            )

    def get_inventory_item(self):
        model = InventoryDistribution.get_category_model(self.category)
        return model.objects.filter(pk=self.inventory_item_id).first()

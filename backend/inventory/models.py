from django.db import models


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

    def save(self, *args, **kwargs):
        # Normalize values and derive remaining stock
        self.quantity = max(self.quantity or 0, 0)
        self.in_use = max(min(self.in_use or 0, self.quantity), 0)
        self.remaining = max(self.quantity - self.in_use, 0)
        super().save(*args, **kwargs)


class CPU(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    ram = models.CharField(max_length=50, help_text="Installed RAM configuration")
    rom = models.CharField(max_length=50, help_text="Storage/ROM configuration")
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)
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
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Laptop {self.model} ({identifier})"


class LCD(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"LCD {self.model} ({identifier})"


class Keyboard(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Keyboard {self.model} ({identifier})"


class Mouse(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Mouse {self.model} ({identifier})"


class OtherInventory(InventoryTrackedModel):
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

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
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Cable {self.model} ({identifier})"


class Headset(InventoryTrackedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True, blank=True, null=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        identifier = self.serial_no or "N/A"
        return f"Headset {self.model} ({identifier})"

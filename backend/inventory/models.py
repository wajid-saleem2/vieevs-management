from django.db import models


class TimestampedModel(models.Model):
    """Abstract base model with created/updated timestamps."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class CPU(TimestampedModel):
    model = models.CharField(max_length=100)
    ram = models.CharField(max_length=50, help_text="Installed RAM configuration")
    rom = models.CharField(max_length=50, help_text="Storage/ROM configuration")
    serial_no = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"CPU {self.model} ({self.serial_no})"


class Laptop(TimestampedModel):
    model = models.CharField(max_length=100)
    ram = models.CharField(max_length=50)
    rom = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"Laptop {self.model} ({self.serial_no})"


class LCD(TimestampedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"LCD {self.model} ({self.serial_no})"


class Keyboard(TimestampedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"Keyboard {self.model} ({self.serial_no})"


class Mouse(TimestampedModel):
    model = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"Mouse {self.model} ({self.serial_no})"


class OtherInventory(TimestampedModel):
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        verbose_name = "Other Inventory Item"
        verbose_name_plural = "Other Inventory Items"
        ordering = ["name", "serial_no"]

    def __str__(self):
        return f"{self.name} ({self.serial_no})"


class Cable(TimestampedModel):
    model = models.CharField(max_length=100)
    quantity = models.PositiveIntegerField(default=1)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"Cable {self.model} ({self.serial_no})"


class Headset(TimestampedModel):
    model = models.CharField(max_length=100)
    quantity = models.PositiveIntegerField(default=1)
    description = models.TextField(blank=True)
    serial_no = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ["model", "serial_no"]

    def __str__(self):
        return f"Headset {self.model} ({self.serial_no})"

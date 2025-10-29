from rest_framework import serializers

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction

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
    InventoryDistributionLine,
)


class BaseInventorySerializer(serializers.ModelSerializer):
    created_at = serializers.DateTimeField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    remaining = serializers.IntegerField(read_only=True)

    class Meta:
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at", "remaining")

    def validate_serial_no(self, value):
        model = self.Meta.model
        if not value:
            return value
        queryset = model.objects.filter(serial_no__iexact=value)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("An item with this serial number already exists.")
        return value

    def validate(self, attrs):
        quantity = attrs.get("quantity", getattr(self.instance, "quantity", 0)) or 0
        in_use = attrs.get("in_use", getattr(self.instance, "in_use", 0)) or 0
        if in_use < 0:
            raise serializers.ValidationError({"in_use": "In use quantity cannot be negative."})
        if quantity < 0:
            raise serializers.ValidationError({"quantity": "Quantity cannot be negative."})
        if in_use > quantity:
            raise serializers.ValidationError({"in_use": "In use quantity cannot exceed total quantity."})
        return super().validate(attrs)

    def create(self, validated_data):
        try:
            return super().create(validated_data)
        except DjangoValidationError as exc:
            detail = exc.message_dict if hasattr(exc, "message_dict") else {"non_field_errors": exc.messages}
            raise serializers.ValidationError(detail)

    def update(self, instance, validated_data):
        try:
            return super().update(instance, validated_data)
        except DjangoValidationError as exc:
            detail = exc.message_dict if hasattr(exc, "message_dict") else {"non_field_errors": exc.messages}
            raise serializers.ValidationError(detail)


class CPUSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = CPU


class LaptopSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = Laptop


class LCDSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = LCD


class KeyboardSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = Keyboard


class MouseSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = Mouse


class OtherInventorySerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = OtherInventory


class CableSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = Cable


class HeadsetSerializer(BaseInventorySerializer):
    class Meta(BaseInventorySerializer.Meta):
        model = Headset


class InventoryDistributionLineSerializer(serializers.ModelSerializer):
    inventory_item = serializers.IntegerField(source="inventory_item_id")
    inventory_item_detail = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = InventoryDistributionLine
        fields = ("id", "category", "inventory_item", "quantity", "inventory_item_detail")

    def get_inventory_item_detail(self, obj):
        item = obj.get_inventory_item()
        if not item:
            return None
        label = getattr(item, "model", None) or getattr(item, "name", None) or str(item)
        spec_text = None

        if isinstance(item, CPU):
            specs = " / ".join(part for part in [getattr(item, "ram", None), getattr(item, "rom", None)] if part)
            if specs:
                spec_text = specs
                label = f"{item.model} ({specs})" if getattr(item, "model", None) else f"CPU ({specs})"
        elif isinstance(item, Laptop):
            specs = " / ".join(part for part in [getattr(item, "ram", None), getattr(item, "rom", None)] if part)
            if specs:
                spec_text = specs
                label = f"{item.model} ({specs})" if getattr(item, "model", None) else f"Laptop ({specs})"

        detail = {
            "id": item.id,
            "label": label,
            "serial_no": getattr(item, "serial_no", None),
            "quantity": item.quantity,
            "in_use": item.in_use,
            "remaining": item.remaining,
        }

        if spec_text:
            detail["spec_text"] = spec_text

        name = getattr(item, "name", None)
        if name and "name" not in detail:
            detail["name"] = name

        return detail

    def validate(self, attrs):
        category = attrs.get("category") or getattr(self.instance, "category", None)
        item_id = attrs.get("inventory_item_id") or getattr(self.instance, "inventory_item_id", None)
        quantity = attrs.get("quantity") if "quantity" in attrs else getattr(self.instance, "quantity", 0)

        if quantity is None or quantity < 0:
            raise serializers.ValidationError({"quantity": "Quantity must be zero or greater."})

        if not item_id:
            raise serializers.ValidationError({"inventory_item": "Inventory item is required."})

        model = InventoryDistribution.get_category_model(category)
        if not model.objects.filter(pk=item_id).exists():
            raise serializers.ValidationError({"inventory_item": "Selected inventory item does not exist."})

        return attrs


class InventoryDistributionSerializer(serializers.ModelSerializer):
    employee_code = serializers.SerializerMethodField()
    employee_name = serializers.SerializerMethodField()
    employee_designation = serializers.SerializerMethodField()
    lines = InventoryDistributionLineSerializer(many=True)

    class Meta:
        model = InventoryDistribution
        fields = [
            "id",
            "employee",
            "employee_code",
            "employee_name",
            "employee_designation",
            "inventory_date",
            "notes",
            "lines",
            "created_at",
            "updated_at",
        ]
        read_only_fields = (
            "id",
            "employee_code",
            "employee_name",
            "employee_designation",
            "created_at",
            "updated_at",
        )

    def get_employee_code(self, obj):
        return getattr(obj.employee, "employee_code", None) or obj.employee_id

    def get_employee_name(self, obj):
        employee = obj.employee
        return employee.full_name or employee.user.get_full_name()

    def get_employee_designation(self, obj):
        return obj.employee.designation or "—"

    def validate_lines(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Lines must be provided as a list.")
        if not value:
            raise serializers.ValidationError("At least one allocation line is required.")

        seen = set()
        cleaned = []
        for line in value:
            category = line.get("category")
            item_id = line.get("inventory_item_id")
            quantity = line.get("quantity", 0)
            if quantity <= 0:
                raise serializers.ValidationError("Quantities must be greater than zero for each line.")
            key = (category, item_id)
            if key in seen:
                raise serializers.ValidationError("Duplicate inventory item selected for the same category.")
            seen.add(key)
            cleaned.append(line)
        return cleaned

    def _replace_lines(self, distribution, lines_data):
        existing = list(distribution.lines.all())
        with transaction.atomic():
            for line in existing:
                line.delete()
            new_lines = []
            for line_data in lines_data:
                new_lines.append(
                    InventoryDistributionLine(
                        distribution=distribution,
                        category=line_data["category"],
                        inventory_item_id=line_data["inventory_item_id"],
                        quantity=line_data["quantity"],
                    )
                )
            for line in new_lines:
                line.save()

    def create(self, validated_data):
        lines_data = validated_data.pop("lines", [])
        with transaction.atomic():
            distribution = super().create(validated_data)
            self._replace_lines(distribution, lines_data)
        return distribution

    def update(self, instance, validated_data):
        lines_data = validated_data.pop("lines", None)
        with transaction.atomic():
            distribution = super().update(instance, validated_data)
            if lines_data is not None:
                self._replace_lines(distribution, lines_data)
        return distribution

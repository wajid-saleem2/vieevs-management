from rest_framework import serializers

from django.core.exceptions import ValidationError as DjangoValidationError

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


class InventoryDistributionSerializer(serializers.ModelSerializer):
    employee_code = serializers.SerializerMethodField()
    employee_name = serializers.SerializerMethodField()
    employee_designation = serializers.SerializerMethodField()
    cpu_item = serializers.SerializerMethodField()
    laptop_item = serializers.SerializerMethodField()
    lcd_item = serializers.SerializerMethodField()
    keyboard_item = serializers.SerializerMethodField()
    mouse_item = serializers.SerializerMethodField()
    headset_item = serializers.SerializerMethodField()
    other_item = serializers.SerializerMethodField()
    cable_item = serializers.SerializerMethodField()

    class Meta:
        model = InventoryDistribution
        fields = [
            "id",
            "employee",
            "employee_code",
            "employee_name",
            "employee_designation",
            "inventory_date",
            "cpu",
            "cpu_quantity",
            "cpu_item",
            "laptop",
            "laptop_quantity",
            "laptop_item",
            "lcd",
            "lcd_quantity",
            "lcd_item",
            "keyboard",
            "keyboard_quantity",
            "keyboard_item",
            "mouse",
            "mouse_quantity",
            "mouse_item",
            "headset",
            "headset_quantity",
            "headset_item",
            "other",
            "other_quantity",
            "other_item",
            "cable",
            "cable_quantity",
            "cable_item",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = (
            "id",
            "employee_code",
            "employee_name",
            "employee_designation",
            "cpu_item",
            "laptop_item",
            "lcd_item",
            "keyboard_item",
            "mouse_item",
            "headset_item",
            "other_item",
            "cable_item",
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

    def _item_representation(self, item):
        if not item:
            return None
        label = getattr(item, "model", None) or getattr(item, "name", None) or str(item)
        return {
            "id": item.id,
            "label": label,
            "serial_no": getattr(item, "serial_no", None),
            "quantity": item.quantity,
            "in_use": item.in_use,
            "remaining": item.remaining,
        }

    def get_cpu_item(self, obj):
        return self._item_representation(obj.cpu)

    def get_laptop_item(self, obj):
        return self._item_representation(obj.laptop)

    def get_lcd_item(self, obj):
        return self._item_representation(obj.lcd)

    def get_keyboard_item(self, obj):
        return self._item_representation(obj.keyboard)

    def get_mouse_item(self, obj):
        return self._item_representation(obj.mouse)

    def get_headset_item(self, obj):
        return self._item_representation(obj.headset)

    def get_other_item(self, obj):
        return self._item_representation(obj.other)

    def get_cable_item(self, obj):
        return self._item_representation(obj.cable)

    MODEL_ATTRS = (
        "employee",
        "inventory_date",
        "cpu",
        "cpu_quantity",
        "laptop",
        "laptop_quantity",
        "lcd",
        "lcd_quantity",
        "keyboard",
        "keyboard_quantity",
        "mouse",
        "mouse_quantity",
        "headset",
        "headset_quantity",
        "other",
        "other_quantity",
        "cable",
        "cable_quantity",
        "notes",
    )

    def validate(self, attrs):
        if self.instance is not None:
            base = InventoryDistribution.objects.get(pk=self.instance.pk)
        else:
            base = InventoryDistribution()

        values = {}
        for field in self.MODEL_ATTRS:
            if field in attrs:
                values[field] = attrs[field]
            else:
                values[field] = getattr(base, field, None)

        instance = InventoryDistribution(**values)
        if base.pk:
            instance.pk = base.pk
            instance._state.adding = False

        # Zero quantities should clear selections to avoid stale links
        for item_field, quantity_field, _ in InventoryDistribution.CATEGORY_CONFIG:
            quantity = getattr(instance, quantity_field) or 0
            if quantity == 0:
                setattr(instance, item_field, None)
            else:
                current_item = getattr(instance, item_field)
                if current_item is None:
                    # Ensure we propagate validation error during clean
                    setattr(instance, item_field, current_item)

        try:
            instance.full_clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict)

        # propagate possibly cleared fields back to attrs
        for item_field, quantity_field, _ in InventoryDistribution.CATEGORY_CONFIG:
            if getattr(instance, quantity_field) == 0:
                attrs[item_field] = None
        return attrs

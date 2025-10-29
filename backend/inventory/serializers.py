from rest_framework import serializers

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


class BaseInventorySerializer(serializers.ModelSerializer):
    created_at = serializers.DateTimeField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    remaining = serializers.IntegerField(read_only=True)

    class Meta:
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at", "remaining")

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

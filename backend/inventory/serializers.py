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

    class Meta:
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")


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

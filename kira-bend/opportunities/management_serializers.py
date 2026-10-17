from rest_framework import serializers

from .models import Opportunity


class OpportunityCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity
        fields = (
            "reference",
            "title",
            "slug",
            "sector",
            "opportunity_type",
            "country",
            "region",
            "public_summary",
            "public_description",
        )
        extra_kwargs = {
            "reference": {"required": True},
            "title": {"required": True},
            "slug": {"required": True},
            "public_summary": {"required": True},
        }

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError(
                {"detail": "Expected an object."}
            )

        unexpected = set(data) - set(self.fields)

        if unexpected:
            raise serializers.ValidationError({
                field: ["This field is not permitted."]
                for field in sorted(unexpected)
            })

        return super().to_internal_value(data)

    def validate_reference(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Reference is required."
            )

        return value

    def validate_title(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Title is required."
            )

        return value

    def validate_public_summary(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Public summary is required."
            )

        return value

    def create(self, validated_data):
        return Opportunity.objects.create(
            **validated_data,
            status=Opportunity.Status.DRAFT,
            visibility=Opportunity.Visibility.PRIVATE,
        )


class OpportunityUpdateSerializer(OpportunityCreateSerializer):
    def update(self, instance, validated_data):
        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save(update_fields=[
            *validated_data.keys(),
            "updated_at",
        ])

        return instance

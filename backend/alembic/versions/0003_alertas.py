"""Alertas: reglas de rango, alertas, recordatorio de riego y preferencias de notificación

Revision ID: 0003
Revises: 0002
Create Date: 2026-09-25
"""
import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

TS = sa.DateTime(timezone=True)


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("timezone", sa.String(64), nullable=False, server_default="UTC"))
        batch.add_column(sa.Column("summary_hour", sa.Integer))
        batch.add_column(sa.Column("last_summary_on", sa.Date))
    with op.batch_alter_table("spaces") as batch:
        batch.add_column(sa.Column("watering_reminder_hours", sa.Integer))

    op.create_table(
        "alert_rules",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column(
            "owner_id",
            sa.Integer,
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "space_id",
            sa.Integer,
            sa.ForeignKey("spaces.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("metric", sa.String(10), nullable=False),
        sa.Column("stage", sa.String(20)),
        sa.Column("min", sa.Float),
        sa.Column("max", sa.Float),
    )
    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column(
            "owner_id",
            sa.Integer,
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "space_id", sa.Integer, sa.ForeignKey("spaces.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("metric", sa.String(10)),
        sa.Column("direction", sa.String(10)),
        sa.Column("threshold", sa.Float),
        sa.Column("value", sa.Float),
        sa.Column("peak", sa.Float),
        sa.Column("plant_id", sa.Integer, sa.ForeignKey("plants.id", ondelete="CASCADE")),
        sa.Column("device_pk", sa.Integer, sa.ForeignKey("devices.id", ondelete="CASCADE")),
        sa.Column("started_at", TS, nullable=False),
        sa.Column("confirmed_at", TS),
        sa.Column("recovering_since", TS),
        sa.Column("ended_at", TS),
    )
    op.create_index("ix_alerts_space_status", "alerts", ["space_id", "status"])


def downgrade() -> None:
    op.drop_table("alerts")
    op.drop_table("alert_rules")
    with op.batch_alter_table("spaces") as batch:
        batch.drop_column("watering_reminder_hours")
    with op.batch_alter_table("users") as batch:
        batch.drop_column("last_summary_on")
        batch.drop_column("summary_hour")
        batch.drop_column("timezone")

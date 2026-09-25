"""Ambiente: dispositivos ESP32 y lecturas (hypertable de TimescaleDB en Postgres)

Revision ID: 0002
Revises: 0001
Create Date: 2026-09-24
"""
import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

TS = sa.DateTime(timezone=True)


def upgrade() -> None:
    op.create_table(
        "devices",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column(
            "owner_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), index=True
        ),
        sa.Column(
            "space_id", sa.Integer, sa.ForeignKey("spaces.id", ondelete="SET NULL"), index=True
        ),
        sa.Column("device_id", sa.String(64), nullable=False, unique=True),
        sa.Column("name", sa.String(120)),
        sa.Column("firmware", sa.String(40)),
        sa.Column("status", sa.String(20)),
        sa.Column("last_seen", TS),
        sa.Column("created_at", TS, nullable=False),
    )
    op.create_table(
        "readings",
        sa.Column(
            "device_pk",
            sa.Integer,
            sa.ForeignKey("devices.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("time", TS, primary_key=True),
        sa.Column("space_id", sa.Integer, sa.ForeignKey("spaces.id", ondelete="CASCADE")),
        sa.Column("temp", sa.Float),
        sa.Column("rh", sa.Float),
        sa.Column("lux", sa.Float),
        sa.Column("vpd", sa.Float),
    )
    op.create_index("ix_readings_space_time", "readings", ["space_id", "time"])

    if op.get_bind().dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS timescaledb")
        op.execute(
            "SELECT create_hypertable('readings', by_range('time', INTERVAL '7 days'))"
        )
        # 1 lectura/min durante años: se comprime lo que tiene más de 14 días
        op.execute(
            "ALTER TABLE readings SET (timescaledb.compress, "
            "timescaledb.compress_segmentby = 'device_pk', "
            "timescaledb.compress_orderby = 'time DESC')"
        )
        op.execute("SELECT add_compression_policy('readings', INTERVAL '14 days')")


def downgrade() -> None:
    op.drop_table("readings")
    op.drop_table("devices")

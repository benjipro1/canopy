"""Bitácora: usuarios, espacios, plantas, etapas, riegos, notas, fotos y tanque

Revision ID: 0001
Revises:
Create Date: 2026-09-23
"""
import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

TS = sa.DateTime(timezone=True)


def owner():
    return sa.Column(
        "owner_id",
        sa.Integer,
        sa.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True, index=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("telegram_chat_id", sa.String(64)),
        sa.Column("created_at", TS, nullable=False),
    )
    op.create_table(
        "spaces",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("system_type", sa.String(20), nullable=False),
        sa.Column("stage", sa.String(20), nullable=False),
        sa.Column("stage_started_at", TS, nullable=False),
        sa.Column("archived", sa.Boolean, nullable=False),
        sa.Column("created_at", TS, nullable=False),
    )
    op.create_table(
        "plants",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "space_id",
            sa.Integer,
            sa.ForeignKey("spaces.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("number", sa.Integer, nullable=False),
        sa.Column("strain", sa.String(120), nullable=False),
        sa.Column("phenotype", sa.String(40)),
        sa.Column("started_on", sa.Date, nullable=False),
        sa.Column("active", sa.Boolean, nullable=False),
        sa.Column("created_at", TS, nullable=False),
    )
    op.create_table(
        "stage_events",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "plant_id",
            sa.Integer,
            sa.ForeignKey("plants.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("stage", sa.String(20), nullable=False),
        sa.Column("started_at", TS, nullable=False),
    )
    op.create_table(
        "waterings",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "plant_id",
            sa.Integer,
            sa.ForeignKey("plants.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("at", TS, nullable=False, index=True),
        sa.Column("volume_ml", sa.Float),
        sa.Column("ec_in", sa.Float),
        sa.Column("ec_runoff", sa.Float),
        sa.Column("ph_in", sa.Float),
        sa.Column("ph_runoff", sa.Float),
        sa.Column("note", sa.Text),
    )
    op.create_table(
        "notes",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "space_id",
            sa.Integer,
            sa.ForeignKey("spaces.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "plant_id", sa.Integer, sa.ForeignKey("plants.id", ondelete="CASCADE"), index=True
        ),
        sa.Column("text", sa.Text, nullable=False),
        sa.Column("at", TS, nullable=False, index=True),
    )
    op.create_table(
        "photos",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "note_id",
            sa.Integer,
            sa.ForeignKey("notes.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("filename", sa.String(80), nullable=False, unique=True),
        sa.Column("content_type", sa.String(40), nullable=False),
        sa.Column("created_at", TS, nullable=False),
    )
    op.create_table(
        "reservoir_logs",
        sa.Column("id", sa.Integer, primary_key=True),
        owner(),
        sa.Column(
            "space_id",
            sa.Integer,
            sa.ForeignKey("spaces.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("at", TS, nullable=False, index=True),
        sa.Column("kind", sa.String(20), nullable=False),
        sa.Column("ec", sa.Float),
        sa.Column("ph", sa.Float),
        sa.Column("water_temp", sa.Float),
        sa.Column("volume_l", sa.Float),
        sa.Column("nutrients", sa.JSON),
        sa.Column("note", sa.Text),
    )


def downgrade() -> None:
    for table in (
        "reservoir_logs",
        "photos",
        "notes",
        "waterings",
        "stage_events",
        "plants",
        "spaces",
        "users",
    ):
        op.drop_table(table)

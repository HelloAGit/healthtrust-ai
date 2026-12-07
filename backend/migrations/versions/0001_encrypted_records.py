"""Encrypted tenant-scoped platform records. Legacy demo schema is untouched."""
from alembic import op
import sqlalchemy as sa
revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    if sa.inspect(bind).has_table("platform_records"):
        columns = {x["name"] for x in sa.inspect(bind).get_columns("platform_records")}
        if columns != {"tenant", "kind", "id", "version", "ciphertext"}:
            raise RuntimeError("Existing platform_records schema does not match; explicit migration required")
        return
    op.create_table("platform_records",
        sa.Column("tenant", sa.String(100), primary_key=True),
        sa.Column("kind", sa.String(30), primary_key=True),
        sa.Column("id", sa.String(100), primary_key=True),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("ciphertext", sa.Text(), nullable=False))


def downgrade():
    raise RuntimeError("Automatic destructive downgrade is disabled; restore a reviewed backup")

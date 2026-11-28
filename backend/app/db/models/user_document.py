import uuid

from datetime import datetime, timezone

from sqlalchemy import (
    ForeignKey,
    DateTime,
    String,
    UniqueConstraint
)

from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class UserDocument(Base):

    __tablename__ = "user_documents"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "document_id",
            name="uq_user_document"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    document_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    display_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
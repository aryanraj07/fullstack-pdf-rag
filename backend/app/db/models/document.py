import uuid

from datetime import datetime, timezone

from sqlalchemy.orm import relationship
from sqlalchemy import (
    String,
    BigInteger,
    Integer,
    DateTime,
    ForeignKey,UniqueConstraint
    
)

from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Document(Base):

    __tablename__ = "documents"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "file_hash",
            name="uq_documents_user_file_hash",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    # Document ownership
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    file_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False
    )

    original_file_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    file_size: Mapped[int] = mapped_column(
        BigInteger,
        nullable=False
    )


    storage_provider: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
        default="cloudflare_r2",

    )
    storage_key: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
        unique=True,
    )

    total_pages: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    total_chunks: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    processing_status: Mapped[str] = mapped_column(
        String(30),
        default="pending"
    )

    embedding_model: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    conversations: Mapped[list["Conversation"]] = relationship(
        "Conversation",
        back_populates="document",
        cascade="all, delete-orphan"
    )
    user: Mapped["User | None"] = relationship(
    "User",        
    back_populates="documents"
)

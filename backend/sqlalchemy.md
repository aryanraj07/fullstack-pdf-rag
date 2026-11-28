## selectinload in sqlalchemy

> In SQLAlchemy, selectinload() is an eager loading strategy designed to eliminate the "N+1 query problem" by fetching related collections using a secondary query with an IN clause. It is widely considered the cleanest, most efficient default option for handling One-to-Many and Many-to-Many relationships.

> When you query a parent model, SQLAlchemy usually uses "lazy loading" by default—fetching child records one by one every time you touch a relationship loop.
> With selectinload(), SQLAlchemy performs exactly two queries, regardless of how many records are returned:

1. Query 1: Fetches all the requested parent records.
2. Query 2: Collects the primary IDs of those parents and uses a WHERE parent_id IN (...) clause to fetch all relevant child records at once.

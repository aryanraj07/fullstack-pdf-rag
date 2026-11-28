## Postgresql note

This query retrieves the names of all tables and other table-like objects, such as views, accessible to your current PostgreSQL user inside the public schema of your current database.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

Let's understand it line by line.

1. What is information_schema?
   Whenever you create a PostgreSQL database, PostgreSQL provides some built-in schemas that contain information about the database itself.
   student_db

public
Your application schema
users
documents
conversations
chat_messages
user_documents

information_schema
Database metadata
tables
columns
table_constraints
key_column_usage

pg_catalog
PostgreSQL system catalog

information_schema contains metadata, which means data about data.

For example:

- What tables exist in your database?
- What columns exist in each table?
- What are their data types?
- Which columns are nullable?
- What primary keys and foreign keys exist?
  It is a standardized SQL schema provided by PostgreSQL and many other relational database systems.

2. FROM information_schema.tables
   FROM information_schema.tables

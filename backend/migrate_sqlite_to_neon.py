from sqlalchemy import create_engine, inspect, select, func, text, Integer
from app.core.database import Base, engine as target_engine
import app.models

SOURCE_URL = "sqlite:///./data/careeriq.db"
source_engine = create_engine(SOURCE_URL)

tables = Base.metadata.sorted_tables

print("Starting SQLite to Neon migration...")

with source_engine.connect() as source_conn:
    source_tables = set(inspect(source_engine).get_table_names())
    target_tables = set(inspect(target_engine).get_table_names())
    expected_tables = {table.name for table in tables}

    if not expected_tables.issubset(source_tables):
        raise RuntimeError("Some expected tables are missing from SQLite.")

    if not expected_tables.issubset(target_tables):
        raise RuntimeError("Some expected tables are missing from Neon.")

    source_counts = {
        table.name: source_conn.execute(
            select(func.count()).select_from(table)
        ).scalar_one()
        for table in tables
    }

    with target_engine.connect() as check_conn:
        target_counts = {
            table.name: check_conn.execute(
                select(func.count()).select_from(table)
            ).scalar_one()
            for table in tables
        }

    if any(target_counts.values()):
        raise RuntimeError(
            "Migration stopped: Neon contains existing records. "
            "No data was copied."
        )

    print("Source records:", sum(source_counts.values()))

    with target_engine.begin() as target_conn:
        for table in tables:
            rows = [
                dict(row)
                for row in source_conn.execute(select(table)).mappings()
            ]

            if rows:
                target_conn.execute(table.insert(), rows)

            print(f"Copied {table.name}: {len(rows)} records")

        # Reset PostgreSQL sequences to prevent future ID conflicts.
        preparer = target_engine.dialect.identifier_preparer

        for table in tables:
            primary_keys = list(table.primary_key.columns)

            if len(primary_keys) != 1:
                continue

            pk = primary_keys[0]

            if not isinstance(pk.type, Integer):
                continue

            sequence = target_conn.execute(
                text(
                    "SELECT pg_get_serial_sequence(:table_name, :column_name)"
                ),
                {
                    "table_name": table.name,
                    "column_name": pk.name,
                },
            ).scalar()

            if sequence:
                maximum = target_conn.execute(
                    select(func.max(pk))
                ).scalar()

                target_conn.execute(
                    text(
                        "SELECT setval(CAST(:sequence AS regclass), "
                        ":value, :is_called)"
                    ),
                    {
                        "sequence": sequence,
                        "value": maximum if maximum is not None else 1,
                        "is_called": maximum is not None,
                    },
                )

    print("\nMigration transaction committed successfully.")

    with target_engine.connect() as verify_conn:
        print("\nNEON VERIFICATION:")
        for table in tables:
            count = verify_conn.execute(
                select(func.count()).select_from(table)
            ).scalar_one()
            print(f"{table.name}: {count}")

source_engine.dispose()

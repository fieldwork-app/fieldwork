"""Writes tests/fixtures/parquet-table-*.parquet, the small files tests/a-parquet-file-is-read-as-a-table.test.mjs reads
(ds-3, 0.237). Made-up rows, one column of each kind a line list carries. Run with pyarrow:
    python tests/fixtures/make-parquet-table.py"""
import datetime as dt, decimal, pathlib
import pyarrow as pa, pyarrow.parquet as pq

HERE = pathlib.Path(__file__).parent
table = pa.table({
    'id': pa.array([1, 2, 3, 4, 5], pa.int64()),
    'name': pa.array(['Ana', 'Bénédicte', None, 'Kwame', 'Ngozi'], pa.string()),
    'onset': pa.array([dt.date(2024, 1, 3), dt.date(2024, 2, 29), None, dt.date(2023, 12, 31), dt.date(2024, 3, 1)], pa.date32()),
    'seen': pa.array([dt.datetime(2024, 1, 5, 14, 30), dt.datetime(2024, 3, 1, 0, 0), None,
                      dt.datetime(2024, 1, 1, 8, 15, 30, 250000), dt.datetime(2024, 3, 2, 23, 59)], pa.timestamp('ms', tz='UTC')),
    'dose': pa.array([decimal.Decimal('12.34'), decimal.Decimal('0.10'), None, decimal.Decimal('-3.50'), decimal.Decimal('100.00')], pa.decimal128(5, 2)),
    'positive': pa.array([True, False, None, True, False], pa.bool_()),
    'contacts': pa.array([3, None, 0, 12, 7], pa.int32()),
    'weight': pa.array([61.5, 72.0, None, 0.1, 1e-7], pa.float64()),
    'big': pa.array([9007199254740993, -1, None, 0, 2], pa.int64()),
    'tags': pa.array([['fever', 'rash'], [], None, ['cough'], ['fever']], pa.list_(pa.string())),
})
pq.write_table(table, HERE / 'parquet-table-snappy.parquet', compression='snappy', row_group_size=2)
pq.write_table(table, HERE / 'parquet-table-zstd.parquet', compression='zstd', row_group_size=5)

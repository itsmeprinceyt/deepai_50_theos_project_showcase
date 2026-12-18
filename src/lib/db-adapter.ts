// Prisma driver adapter for SQLite — a small, faithful port of @prisma/adapter-better-sqlite3
// (Apache-2.0, see node_modules/@prisma/adapter-better-sqlite3) that runs on the project's
// top-level `better-sqlite3` package.
//
// Why this file exists: @prisma/adapter-better-sqlite3 declares `better-sqlite3@^12` as a
// regular dependency, so npm installs a second (nested) copy of better-sqlite3 12 for the
// adapter. That nested copy must be compiled natively (node-gyp) when install scripts are
// blocked or no C++ toolchain is available (e.g. Windows without Visual Studio Build Tools).
// Our top-level `better-sqlite3` (13.x) ships prebuilt binaries for Node 24.
//
// If a native better-sqlite3 12 build is available on your machine, delete this file, drop
// the `overrides` entry from package.json and use the official adapter in prisma.ts:
//   import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
//   new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

import "server-only";
import BetterSqlite from "better-sqlite3";
import {
  ColumnTypeEnum,
  DriverAdapterError,
  type ArgType,
  type SqlDriverAdapter,
  type SqlDriverAdapterFactory,
  type SqlQuery,
  type SqlResultSet,
  type Transaction,
  type TransactionOptions,
} from "@prisma/driver-adapter-utils";
import { Mutex } from "async-mutex";

type AdapterOptions = { timestampFormat?: "iso8601" | "unixepoch-ms" };
const ADAPTER_NAME = "@prisma/adapter-better-sqlite3";
const SQLITE_BUSY = 5;

// ---------------------------------------------------------------------------------------
// Value conversion (same rules as the official adapter)
// ---------------------------------------------------------------------------------------

function mapArg(arg: unknown, argType: ArgType, options: AdapterOptions): unknown {
  if (arg === null) return null;
  if (typeof arg === "string" && argType.scalarType === "int") return Number.parseInt(arg, 10);
  if (typeof arg === "string" && argType.scalarType === "float") return Number.parseFloat(arg);
  if (typeof arg === "string" && argType.scalarType === "decimal") return Number.parseFloat(arg);
  if (typeof arg === "string" && argType.scalarType === "bigint") return BigInt(arg);
  if (typeof arg === "boolean") return arg ? 1 : 0;
  if (typeof arg === "string" && argType.scalarType === "datetime") arg = new Date(arg);
  if (arg instanceof Date) {
    const format = options.timestampFormat ?? "iso8601";
    if (format === "unixepoch-ms") return arg.getTime();
    return arg.toISOString().replace("Z", "+00:00");
  }
  if (typeof arg === "string" && argType.scalarType === "bytes") return Buffer.from(arg, "base64");
  return arg;
}

function mapRow(row: unknown[], columnTypes: number[]): unknown[] {
  const result: unknown[] = [];
  for (let i = 0; i < row.length; i++) {
    const value = row[i];
    const columnType = columnTypes[i];
    if (
      typeof value === "number" &&
      (columnType === ColumnTypeEnum.Int32 || columnType === ColumnTypeEnum.Int64) &&
      !Number.isInteger(value)
    ) {
      result[i] = Math.trunc(value);
      continue;
    }
    if (
      (typeof value === "number" || typeof value === "bigint") &&
      columnType === ColumnTypeEnum.DateTime
    ) {
      result[i] = new Date(Number(value)).toISOString();
      continue;
    }
    if (typeof value === "bigint") {
      const asNumber = Number(value);
      result[i] = Number.isSafeInteger(asNumber) ? asNumber : value.toString();
      continue;
    }
    result[i] = value;
  }
  return result;
}

function mapDeclaredType(declType: string | null): number | null {
  if (declType === null) return null;
  switch (declType.toUpperCase()) {
    case "":
      return null;
    case "DECIMAL":
      return ColumnTypeEnum.Numeric;
    case "FLOAT":
      return ColumnTypeEnum.Float;
    case "DOUBLE":
    case "DOUBLE PRECISION":
    case "NUMERIC":
    case "REAL":
      return ColumnTypeEnum.Double;
    case "TINYINT":
    case "SMALLINT":
    case "MEDIUMINT":
    case "INT":
    case "INTEGER":
    case "SERIAL":
    case "INT2":
      return ColumnTypeEnum.Int32;
    case "BIGINT":
    case "UNSIGNED BIG INT":
    case "INT8":
      return ColumnTypeEnum.Int64;
    case "DATETIME":
    case "TIMESTAMP":
      return ColumnTypeEnum.DateTime;
    case "TIME":
      return ColumnTypeEnum.Time;
    case "DATE":
      return ColumnTypeEnum.Date;
    case "TEXT":
    case "CLOB":
    case "CHARACTER":
    case "VARCHAR":
    case "VARYING CHARACTER":
    case "NCHAR":
    case "NATIVE CHARACTER":
    case "NVARCHAR":
      return ColumnTypeEnum.Text;
    case "BLOB":
      return ColumnTypeEnum.Bytes;
    case "BOOLEAN":
      return ColumnTypeEnum.Boolean;
    case "JSONB":
      return ColumnTypeEnum.Json;
    default:
      return null;
  }
}

function inferColumnType(value: unknown): number {
  switch (typeof value) {
    case "string":
      return ColumnTypeEnum.Text;
    case "bigint":
      return ColumnTypeEnum.Int64;
    case "boolean":
      return ColumnTypeEnum.Boolean;
    case "number":
      return ColumnTypeEnum.UnknownNumber;
    case "object":
      if (value instanceof ArrayBuffer || value instanceof Uint8Array) return ColumnTypeEnum.Bytes;
      return ColumnTypeEnum.UnknownNumber;
    default:
      return ColumnTypeEnum.UnknownNumber;
  }
}

function getColumnTypes(declaredTypes: (string | null)[], rows: unknown[][]): number[] {
  const columnTypes = declaredTypes.map(mapDeclaredType);
  columnTypes.forEach((type, columnIndex) => {
    if (type !== null) return;
    let resolved: number | null = null;
    for (const row of rows) {
      const candidate = row[columnIndex];
      if (candidate !== null && candidate !== undefined) {
        resolved = inferColumnType(candidate);
        break;
      }
    }
    columnTypes[columnIndex] = resolved ?? ColumnTypeEnum.Int32;
  });
  return columnTypes as number[];
}

// ---------------------------------------------------------------------------------------
// Error conversion (sqlite -> Prisma driver error kinds)
// ---------------------------------------------------------------------------------------

type SqliteError = { code?: unknown; message?: unknown };

function extendedCodeFromName(code: string): number | undefined {
  const prefix = "UNKNOWN_SQLITE_ERROR_";
  if (!code.startsWith(prefix)) return undefined;
  const value = Number(code.slice(prefix.length));
  return Number.isInteger(value) ? value : undefined;
}

function toDriverAdapterError(error: unknown): DriverAdapterError {
  const { code, message } = (error ?? {}) as SqliteError;
  const text = typeof message === "string" ? message : String(error);
  const codeText = typeof code === "string" ? code : "";
  let payload: Record<string, unknown>;

  if (codeText === "SQLITE_CONSTRAINT_UNIQUE" || codeText === "SQLITE_CONSTRAINT_PRIMARYKEY") {
    const columns = text.split("constraint failed: ").at(1)?.split(", ");
    const fields = columns?.map((field) => field.split(".").pop());
    const table = columns?.at(0)?.split(".").slice(0, -1).join(".") || undefined;
    payload = { kind: "UniqueConstraintViolation", constraint: fields ? { fields } : undefined, table };
  } else if (codeText === "SQLITE_CONSTRAINT_NOTNULL") {
    const fields = text.split("constraint failed: ").at(1)?.split(", ").map((field) => field.split(".").pop());
    payload = { kind: "NullConstraintViolation", constraint: fields ? { fields } : undefined };
  } else if (codeText === "SQLITE_CONSTRAINT_FOREIGNKEY" || codeText === "SQLITE_CONSTRAINT_TRIGGER") {
    payload = { kind: "ForeignKeyConstraintViolation", constraint: { foreignKey: {} } };
  } else {
    const extendedCode = extendedCodeFromName(codeText);
    if (codeText.startsWith("SQLITE_BUSY") || (extendedCode !== undefined && (extendedCode & 255) === SQLITE_BUSY)) {
      payload = { kind: "SocketTimeout" };
    } else if (text.startsWith("no such table")) {
      payload = { kind: "TableDoesNotExist", table: text.split(": ").at(1) };
    } else if (text.startsWith("no such column")) {
      payload = { kind: "ColumnNotFound", column: text.split(": ").at(1) };
    } else if (text.includes("has no column named ")) {
      payload = { kind: "ColumnNotFound", column: text.split("has no column named ").at(1) };
    } else {
      payload = { kind: "sqlite", extendedCode: extendedCode ?? 1, message: text };
    }
  }
  return new DriverAdapterError({ originalCode: codeText, originalMessage: text, ...payload } as never);
}

// ---------------------------------------------------------------------------------------
// Queryable + transaction
// ---------------------------------------------------------------------------------------

interface Queryable {
  provider: "sqlite";
  adapterName: string;
  queryRaw(query: SqlQuery): Promise<SqlResultSet>;
  executeRaw(query: SqlQuery): Promise<number>;
  executeScript?(script: string): Promise<void>;
  dispose?(): Promise<void>;
  onError(error: unknown): never;
}

class BetterSqliteQueryable implements Queryable {
  provider = "sqlite" as const;
  adapterName = ADAPTER_NAME;

  constructor(
    protected readonly client: BetterSqlite.Database,
    protected readonly adapterOptions: AdapterOptions,
  ) {}

  async queryRaw(query: SqlQuery): Promise<SqlResultSet> {
    const { columnNames, declaredTypes, values } = await this.performIO(query);
    const columnTypes = getColumnTypes(declaredTypes, values);
    return {
      columnNames,
      columnTypes: columnTypes as SqlResultSet["columnTypes"],
      rows: values.map((row) => mapRow(row, columnTypes)),
    };
  }

  async executeRaw(query: SqlQuery): Promise<number> {
    return (await this.executeIO(query)).changes;
  }

  protected executeIO(query: SqlQuery): Promise<BetterSqlite.RunResult> {
    try {
      const args = query.args.map((arg, i) => mapArg(arg, query.argTypes[i], this.adapterOptions));
      const result = this.client.prepare(query.sql).bind(args).run();
      return Promise.resolve(result);
    } catch (error) {
      return this.onError(error);
    }
  }

  protected performIO(query: SqlQuery): Promise<{
    columnNames: string[];
    declaredTypes: (string | null)[];
    values: unknown[][];
  }> {
    try {
      const args = query.args.map((arg, i) => mapArg(arg, query.argTypes[i], this.adapterOptions));
      const stmt = this.client.prepare(query.sql).bind(args);
      if (!stmt.reader) {
        stmt.run();
        return Promise.resolve({ columnNames: [], declaredTypes: [], values: [] });
      }
      const columns = stmt.columns();
      return Promise.resolve({
        columnNames: columns.map((column) => column.name),
        declaredTypes: columns.map((column) => column.type),
        values: stmt.raw().all() as unknown[][],
      });
    } catch (error) {
      return this.onError(error);
    }
  }

  onError(error: unknown): never {
    throw toDriverAdapterError(error);
  }
}

class BetterSqliteTransaction extends BetterSqliteQueryable implements Transaction {
  readonly options: TransactionOptions;

  constructor(
    client: BetterSqlite.Database,
    adapterOptions: AdapterOptions,
    private readonly unlockParent: () => void,
  ) {
    super(client, adapterOptions);
    this.options = { usePhantomQuery: false };
  }

  commit(): Promise<void> {
    this.unlockParent();
    return Promise.resolve();
  }

  rollback(): Promise<void> {
    this.unlockParent();
    return Promise.resolve();
  }

  dispose(): Promise<void> {
    this.unlockParent();
    return Promise.resolve();
  }

  async createSavepoint(name: string): Promise<void> {
    await this.executeRaw({ sql: `SAVEPOINT ${name}`, args: [], argTypes: [] });
  }

  async rollbackToSavepoint(name: string): Promise<void> {
    await this.executeRaw({ sql: `ROLLBACK TO ${name}`, args: [], argTypes: [] });
  }

  async releaseSavepoint(name: string): Promise<void> {
    await this.executeRaw({ sql: `RELEASE SAVEPOINT ${name}`, args: [], argTypes: [] });
  }
}

class BetterSqliteAdapter extends BetterSqliteQueryable implements SqlDriverAdapter {
  #mutex = new Mutex();

  async executeScript(script: string): Promise<void> {
    try {
      this.client.exec(script);
    } catch (error) {
      this.onError(error);
    }
  }

  async startTransaction(isolationLevel?: string): Promise<Transaction> {
    if (isolationLevel && isolationLevel !== "SERIALIZABLE") {
      throw new DriverAdapterError({ kind: "InvalidIsolationLevel", level: isolationLevel } as never);
    }
    const release = await this.#mutex.acquire();
    try {
      this.client.prepare("BEGIN").run();
      return new BetterSqliteTransaction(this.client, this.adapterOptions, release);
    } catch (error) {
      release();
      return this.onError(error);
    }
  }

  dispose(): Promise<void> {
    this.client.close();
    return Promise.resolve();
  }
}

// ---------------------------------------------------------------------------------------
// Adapter factory — this is what src/lib/prisma.ts passes to `new PrismaClient({ adapter })`
// ---------------------------------------------------------------------------------------

export class AppSqliteAdapterFactory implements SqlDriverAdapterFactory {
  readonly provider = "sqlite" as const;
  readonly adapterName = ADAPTER_NAME;

  constructor(
    private readonly config: { url: string },
    private readonly options: AdapterOptions = {},
  ) {}

  async connect(): Promise<SqlDriverAdapter> {
    const db = new BetterSqlite(this.config.url.replace(/^file:/, ""));
    db.defaultSafeIntegers(true);
    return new BetterSqliteAdapter(db, this.options);
  }
}

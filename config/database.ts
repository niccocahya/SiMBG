import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/lucid'

const dbConfig = defineConfig({
  /**
   * Koneksi yang dipakai:
   *   sqlite → file lokal tmp/db.sqlite3 (development, Docker dengan volume)
   *   libsql → basis data Turso di internet (hosting gratis tanpa disk permanen, misalnya Render)
   */
  connection: env.get('DB_CONNECTION', 'sqlite'),

  /**
   * Pretty-print SQL debug output in development logs.
   */
  prettyPrintDebugQueries: true,

  connections: {
    /**
     * SQLite connection (default).
     */
    sqlite: {
      client: 'better-sqlite3',
      connection: {
        filename: app.tmpPath(env.get('DB_FILE', 'db.sqlite3')),
      },
      useNullAsDefault: true,
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      /**
       * Model ditulis manual di app/models, jadi tidak perlu schema otomatis.
       */
      schemaGeneration: { enabled: false },
      /**
       * Emit SQL queries to the logger in development.
       */
      debug: app.inDev,
    },

    /**
     * PostgreSQL connection.
     * Install package to switch: npm install pg
     */
    // pg: {
    //   client: 'pg',
    //   connection: {
    //     host: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * MySQL / MariaDB connection.
     * Install package to switch: npm install mysql2
     */
    // mysql: {
    //   client: 'mysql2',
    //   connection: {
    //     host: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * Microsoft SQL Server connection.
     * Install package to switch: npm install tedious
     */
    // mssql: {
    //   client: 'mssql',
    //   connection: {
    //     server: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * libSQL (Turso). Aktif jika DB_CONNECTION=libsql.
     * LIBSQL_URL contoh: libsql://si-mbg-namakamu.turso.io
     * Driver (@libsql/sqlite3) membaca token dari parameter ?authToken= di alamat.
     */
    libsql: {
      client: 'libsql',
      connection: {
        filename: libsqlUrl(env.get('LIBSQL_URL', ''), env.get('LIBSQL_AUTH_TOKEN')),
      },
      useNullAsDefault: true,
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      schemaGeneration: { enabled: false },
      debug: app.inDev,
    },
  },
})

/** Gabungkan alamat Turso dan token menjadi satu URL: libsql://...?authToken=... */
function libsqlUrl(url: string, token?: string) {
  if (!url || !token) return url
  return `${url}${url.includes('?') ? '&' : '?'}authToken=${encodeURIComponent(token)}`
}

export default dbConfig

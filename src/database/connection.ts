import sqlite3 from "sqlite3";
import path from "node:path";

const databasePath = path.resolve(
  "dataDB",
  "metas.sqlite"
);

export const db = new sqlite3.Database(
  databasePath,
  (error) => {
    if (error) {
      console.error("Erro ao conectar SQLite:", error.message);
      return;
    }

    console.log("SQLite conectado com sucesso!");

    db.run("PRAGMA foreign_keys = ON", (pragmaError) => {
      if (pragmaError) {
        console.error(
          "Erro ao ativar foreign keys:",
          pragmaError.message
        );
        return;
      }

      db.run(
        `CREATE TABLE IF NOT EXISTS daily_confirmations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          goal_id INTEGER NOT NULL,
          confirmation_date TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

          FOREIGN KEY (goal_id)
            REFERENCES goals(id)
            ON DELETE CASCADE,

          UNIQUE (goal_id, confirmation_date)
        )`,
        (tableError) => {
          if (tableError) {
            console.error(
              "Erro ao criar tabela de confirmações:",
              tableError.message
            );
            return;
          }

          console.log("Tabela daily_confirmations pronta!");
        }
      );
    });
  }
);

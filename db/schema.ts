import { sqliteTable, integer, text, index, primaryKey } from "drizzle-orm/sqlite-core";

export const rooms = sqliteTable(
  "rooms",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    state: text("state").notNull(),
    version: integer("version").notNull(),
    updated: integer("updated").notNull(),
    listed: integer("listed").notNull(),
  },
  (table) => [index("room_activity").on(table.listed, table.updated)],
);

export const presence = sqliteTable(
  "presence",
  {
    room: text("room")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    player: text("player").notNull(),
    point: text("point"),
    seen: integer("seen").notNull(),
  },
  (table) => [primaryKey({ columns: [table.room, table.player] })],
);

// Seul le serveur écrit les résultats. Un pseudonyme nul garde le score privé.
export const scores = sqliteTable(
  "scores",
  {
    owner: text("owner").primaryKey(),
    played: integer("played").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    total: integer("total").notNull().default(0),
    best: integer("best").notNull().default(0),
    alias: text("alias"),
  },
  (table) => [index("score_rank").on(table.wins, table.total)],
);

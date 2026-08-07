import { pgTable, serial, timestamp, varchar, text, integer, numeric, boolean, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 代理等级表
export const agentLevels = pgTable(
  "agent_levels",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 50 }).notNull(),
    level: integer("level").notNull().default(1),
    commission_rate: numeric("commission_rate", { precision: 5, scale: 2 }).notNull().default("0"),
    min_orders: integer("min_orders").notNull().default(0),
    min_team_size: integer("min_team_size").notNull().default(0),
    min_sales: numeric("min_sales", { precision: 12, scale: 2 }).notNull().default("0"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("agent_levels_level_idx").on(table.level),
  ]
);

// 用户档案表（关联 Supabase auth.users）
export const profiles = pgTable(
  "profiles",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    name: varchar("name", { length: 128 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("agent"),
    invite_code: varchar("invite_code", { length: 20 }).notNull().unique(),
    parent_id: varchar("parent_id", { length: 36 }).references((): any => profiles.id),
    level_id: varchar("level_id", { length: 36 }).references(() => agentLevels.id),
    total_sales: numeric("total_sales", { precision: 12, scale: 2 }).notNull().default("0"),
    total_orders: integer("total_orders").notNull().default(0),
    team_count: integer("team_count").notNull().default(0),
    balance: numeric("balance", { precision: 12, scale: 2 }).notNull().default("0"),
    is_active: boolean("is_active").notNull().default(true),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("profiles_email_idx").on(table.email),
    index("profiles_invite_code_idx").on(table.invite_code),
    index("profiles_parent_id_idx").on(table.parent_id),
    index("profiles_role_idx").on(table.role),
    index("profiles_level_id_idx").on(table.level_id),
  ]
);

// 商品表
export const products = pgTable(
  "products",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    image_url: varchar("image_url", { length: 500 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("products_status_idx").on(table.status),
    index("products_created_at_idx").on(table.created_at),
  ]
);

// 商品等级佣金表
export const productCommissions = pgTable(
  "product_commissions",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id, { onDelete: "cascade" }),
    level_id: varchar("level_id", { length: 36 }).notNull().references(() => agentLevels.id),
    commission_amount: numeric("commission_amount", { precision: 10, scale: 2 }).notNull().default("0"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("product_commissions_product_id_idx").on(table.product_id),
    index("product_commissions_level_id_idx").on(table.level_id),
  ]
);

// 订单表
export const orders = pgTable(
  "orders",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    order_no: varchar("order_no", { length: 32 }).notNull().unique(),
    agent_id: varchar("agent_id", { length: 36 }).notNull().references(() => profiles.id),
    product_id: varchar("product_id", { length: 36 }).notNull().references(() => products.id),
    quantity: integer("quantity").notNull().default(1),
    unit_price: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    total_amount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    remark: text("remark"),
    admin_remark: text("admin_remark"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_order_no_idx").on(table.order_no),
    index("orders_agent_id_idx").on(table.agent_id),
    index("orders_product_id_idx").on(table.product_id),
    index("orders_status_idx").on(table.status),
    index("orders_created_at_idx").on(table.created_at),
  ]
);

// 佣金记录表
export const commissions = pgTable(
  "commissions",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    order_id: varchar("order_id", { length: 36 }).notNull().references(() => orders.id),
    agent_id: varchar("agent_id", { length: 36 }).notNull().references(() => profiles.id),
    from_agent_id: varchar("from_agent_id", { length: 36 }).notNull().references(() => profiles.id),
    level: integer("level").notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("commissions_order_id_idx").on(table.order_id),
    index("commissions_agent_id_idx").on(table.agent_id),
    index("commissions_from_agent_id_idx").on(table.from_agent_id),
    index("commissions_status_idx").on(table.status),
  ]
);

// 提现申请表
export const withdrawals = pgTable(
  "withdrawals",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    agent_id: varchar("agent_id", { length: 36 }).notNull().references(() => profiles.id),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    remark: text("remark"),
    admin_remark: text("admin_remark"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("withdrawals_agent_id_idx").on(table.agent_id),
    index("withdrawals_status_idx").on(table.status),
    index("withdrawals_created_at_idx").on(table.created_at),
  ]
);

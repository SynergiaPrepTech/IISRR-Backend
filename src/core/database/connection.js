import mysql from "mysql2/promise";
import { databaseConfig } from "../../config/database.config.js";

export const pool = mysql.createPool(databaseConfig);

export const query = async (sql, params = [], connection = pool) => {
  const [result] = await connection.execute(sql, params);
  return result;
};

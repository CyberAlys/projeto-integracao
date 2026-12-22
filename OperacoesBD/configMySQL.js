import mysql from "mysql2"

const LIGACAO = mysql.createPool({
    host: process.env.DB_HOST ?? "localhost",
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "discoteca",
    port: Number(process.env.DB_PORT ?? 3306),
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true // devolve as datas como texto "2026-12-31 23:00:00" em vez de objetos Date
})

export default LIGACAO

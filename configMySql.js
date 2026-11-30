import mysql from "mysql2"

const LIGACAO = mysql.createConnection({

    host:"localhost",
    user:"root",
    password:"",
    database:"discoteca",
    port:3306
})

LIGACAO.connect()
export default LIGACAO

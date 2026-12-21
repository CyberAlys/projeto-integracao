import "dotenv/config"
import xpress from 'express'
import caminho from "path"
import { fileURLToPath } from "url";

import OperacoesEventos from "./operacoesEventos.js"
import LIGACAO from "./configMySql.js"
import { createGoogleAuthRouter } from "./authGoogle.js"
let OBD = new OperacoesEventos()

const __filename = fileURLToPath(import.meta.url)
const __dirname = caminho.dirname(__filename)
const PORTA = 5001

const APP = new xpress()

APP.use(xpress.json())
if (process.env.TRUST_PROXY === "true") {
    APP.set("trust proxy", 1)
}

APP.use("/", xpress.static("public"))

APP.use("/auth", createGoogleAuthRouter({ pool: LIGACAO }))


APP.get("/criarEventos", (req,res)=>{

try {
   // OBD.criarEvento("teste1", "1111-11-11 22:22:22", "1111-11-12 22:22:22")
}
catch (err){
    console.log(err)
}
res.send({response:200})
})

APP.use((req,res)=>{
    let p = caminho.join(__dirname,"public","404.html")
    res.status(404).sendFile(p)
})

APP.listen(PORTA, ()=>{
    console.log("Servidor a correr na porta: " + PORTA)
})
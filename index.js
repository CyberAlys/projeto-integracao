import "dotenv/config"
import xpress from 'express'
import caminho from "path"
import { fileURLToPath } from "url";

import OperacoesEventos from "./operacoesEventos.js"
import LIGACAO from "./OperacoesBD/configMySQL.js"
import OperadorEventos from "./OperacoesBD/OperadorEventos.js"
import { createGoogleAuthRouter, createSessionMiddleware } from "./authGoogle.js"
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

const SESSAO = createSessionMiddleware({ pool: LIGACAO })
if (SESSAO) {
    APP.use(SESSAO)
}

APP.use("/auth", createGoogleAuthRouter({ pool: LIGACAO, sessionMiddleware: SESSAO }))

APP.get("/eventos", async (req, res) => {
    try {
        const OP = new OperadorEventos()
        let eventos = await OP.obterEventos()
        res.send(eventos)
    }
    catch (err) {
        console.log(err)
        res.status(500).send({ erro: "Erro ao obter eventos" })
    }
})

APP.get("/eventos/:id", async (req, res) => {
    let id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send({ erro: "id inválido" })
    }
    try {
        const OP = new OperadorEventos()
        let evento = await OP.obterEvento(id)
        if (evento === null) {
            return res.status(404).send({ erro: "Evento não existe" })
        }
        res.send(evento)
    }
    catch (err) {
        console.log(err)
        res.status(500).send({ erro: "Erro ao obter evento" })
    }
})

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
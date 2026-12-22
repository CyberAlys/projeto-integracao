import "dotenv/config"
import xpress from 'express'
import caminho from "path"
import { fileURLToPath } from "url";

import LIGACAO from "./OperacoesBD/configMySQL.js"
import OperadorEventos from "./OperacoesBD/OperadorEventos.js"
import Evento from "./Modelos/Evento.js"
import { createGoogleAuthRouter, createSessionMiddleware } from "./authGoogle.js"
import { soAdmin } from "./Middleware/autenticacao.js"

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

APP.post("/novoEvento", soAdmin, async (req, res) => {
    let dados = req.body ?? {}
    let evento = new Evento(dados.nome, dados.dataInicio, dados.dataFim, dados.estado ?? "scheduled")
    let erros = evento.validar()
    if (erros.length > 0) {
        return res.status(400).send({ erro: erros })
    }
    try {
        const OP = new OperadorEventos()
        evento.idEvento = await OP.inserirEvento(evento)
        res.status(201).send(evento)
    }
    catch (err) {
        console.log(err)
        res.status(500).send({ erro: "Erro ao criar evento" })
    }
})

APP.post("/actualizarEvento", soAdmin, async (req, res) => {
    let dados = req.body ?? {}
    let id = Number(dados.idEvento)
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send({ erro: "id inválido" })
    }
    let evento = new Evento(dados.nome, dados.dataInicio, dados.dataFim, dados.estado, id)
    let erros = evento.validar()
    if (erros.length > 0) {
        return res.status(400).send({ erro: erros })
    }
    try {
        const OP = new OperadorEventos()
        let actualizado = await OP.actualizarEvento(evento)
        if (!actualizado) {
            return res.status(404).send({ erro: "Evento não existe" })
        }
        res.send(evento)
    }
    catch (err) {
        console.log(err)
        res.status(500).send({ erro: "Erro ao actualizar evento" })
    }
})

APP.post("/apagarEvento", soAdmin, async (req, res) => {
    let id = Number(req.body?.idEvento)
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send({ erro: "id inválido" })
    }
    try {
        const OP = new OperadorEventos()
        if (await OP.contarFotos(id) > 0) {
            return res.status(409).send({ erro: "O evento tem fotos. Apaga as fotos primeiro." })
        }
        let apagado = await OP.apagarEvento(id)
        if (!apagado) {
            return res.status(404).send({ erro: "Evento não existe" })
        }
        res.send({ apagado: id })
    }
    catch (err) {
        if (err.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).send({ erro: "O evento tem fotos. Apaga as fotos primeiro." })
        }
        console.log(err)
        res.status(500).send({ erro: "Erro ao apagar evento" })
    }
})

APP.use((req,res)=>{
    let p = caminho.join(__dirname,"public","404.html")
    res.status(404).sendFile(p)
})

APP.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).send({ erro: "JSON inválido" })
    }
    console.log(err)
    res.status(500).send({ erro: "Erro no servidor" })
})

APP.listen(PORTA, ()=>{
    console.log("Servidor a correr na porta: " + PORTA)
})
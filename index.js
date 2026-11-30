import xpress from 'express'
import caminho from "path"
import { fileURLToPath } from "url";

import OperacoesEventos from "./operacoesEventos.js"
let OBD = new OperacoesEventos()

const __filename = fileURLToPath(import.meta.url)
const __dirname = caminho.dirname(__filename)
const PORTA = 5001

const APP = new xpress()

APP.use(xpress.json())

APP.use("/", xpress.static("public"))



APP.get("/criarEventos", (req,res)=>{

try {
    OBD.criarEvento("teste1", "1111-11-11 22:22:22", "1111-11-12 22:22:22")
}
catch (err){
    console.log(err)
}
res.send({response:200})
})

APP.use((req,res)=>{
    let p = caminho.join(__dirname,"public","404.html")
    res.sendFile(p)
})

APP.listen(PORTA, ()=>{
    console.log("Servidor a correr na porta: " + PORTA)
})
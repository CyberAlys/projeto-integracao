import LIGACAO from "./configMySQL.js"
import Evento from "../Modelos/Evento.js"

class OperadorEventos
{
    // Devolve todos os eventos da BD, do mais recente para o mais antigo
    async obterEventos()
    {
        return new Promise((resolve, reject) => {
            const QUERY = "SELECT * FROM event ORDER BY start_date DESC"
            LIGACAO.query(QUERY, (err, result) => {
                if (err) return reject(err)
                let eventos = []
                result.forEach(linha => {
                    eventos.push(new Evento(linha.event_name, linha.start_date, linha.end_date, linha.estado, linha.id_event))
                })
                return resolve(eventos)
            })
        })
    }

    // Devolve um evento pelo id, ou null se não existir
    async obterEvento(id)
    {
        return new Promise((resolve, reject) => {
            const QUERY = "SELECT * FROM event WHERE id_event = ?"
            LIGACAO.query(QUERY, [id], (err, result) => {
                if (err) return reject(err)
                if (result.length === 0) return resolve(null)
                let linha = result[0]
                return resolve(new Evento(linha.event_name, linha.start_date, linha.end_date, linha.estado, linha.id_event))
            })
        })
    }
}
export default OperadorEventos

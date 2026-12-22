import LIGACAO from "./configMySQL.js"
import Evento from "../Modelos/Evento.js"

class OperadorEventos
{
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

    async inserirEvento(evento)
    {
        return new Promise((resolve, reject) => {
            const QUERY = "INSERT INTO event(event_name, start_date, end_date, estado) VALUES(?, ?, ?, ?)"
            const VALORES = [evento.nome, evento.dataInicio, evento.dataFim, evento.estado]
            LIGACAO.query(QUERY, VALORES, (err, result) => {
                if (err) return reject(err)
                return resolve(result.insertId)
            })
        })
    }

    async actualizarEvento(evento)
    {
        return new Promise((resolve, reject) => {
            const QUERY = "UPDATE event SET event_name = ?, start_date = ?, end_date = ?, estado = ? WHERE id_event = ?"
            const VALORES = [evento.nome, evento.dataInicio, evento.dataFim, evento.estado, evento.idEvento]
            LIGACAO.query(QUERY, VALORES, (err, result) => {
                if (err) return reject(err)
                return resolve(result.affectedRows > 0)
            })
        })
    }

    async contarFotos(id)
    {
        return new Promise((resolve, reject) => {
            const QUERY = "SELECT COUNT(*) AS total FROM photo WHERE event_id = ?"
            LIGACAO.query(QUERY, [id], (err, result) => {
                if (err) return reject(err)
                return resolve(result[0].total)
            })
        })
    }

    async apagarEvento(id)
    {
        return new Promise((resolve, reject) => {
            LIGACAO.query("DELETE FROM notification WHERE id_event = ?", [id], (err) => {
                if (err) return reject(err)
                LIGACAO.query("DELETE FROM event WHERE id_event = ?", [id], (err, result) => {
                    if (err) return reject(err)
                    return resolve(result.affectedRows > 0)
                })
            })
        })
    }
}
export default OperadorEventos

const ESTADOS = ["scheduled", "ongoing", "post-production", "completed"]
const FORMATO_DATA = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/

class Evento
{
    constructor(nome, dataInicio, dataFim, estado = "scheduled", id = null)
    {
        this.nome = typeof nome === "string" ? nome.trim() : nome
        this.dataInicio = Evento.normalizarData(dataInicio)
        this.dataFim = Evento.normalizarData(dataFim)
        this.estado = estado
        this.idEvento = id
    }

    static normalizarData(data)
    {
        if (typeof data !== "string") return data
        let d = data.trim().replace("T", " ")
        if (d.length === 16) d += ":00"
        return d
    }

    static dataValida(data)
    {
        let partes = FORMATO_DATA.exec(data ?? "")
        if (!partes) return false
        let [, ano, mes, dia, hora, minuto, segundo] = partes.map(Number)
        let d = new Date(ano, mes - 1, dia, hora, minuto, segundo)
        return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia
            && d.getHours() === hora && d.getMinutes() === minuto
    }

    validar()
    {
        let erros = []
        if (typeof this.nome !== "string" || this.nome === "") {
            erros.push("O nome é obrigatório")
        }
        else if (this.nome.length > 200) {
            erros.push("O nome tem no máximo 200 caracteres")
        }
        if (!Evento.dataValida(this.dataInicio)) {
            erros.push("Data de início inválida (AAAA-MM-DD HH:MM)")
        }
        if (!Evento.dataValida(this.dataFim)) {
            erros.push("Data de fim inválida (AAAA-MM-DD HH:MM)")
        }
        if (erros.length === 0 && this.dataFim <= this.dataInicio) {
            erros.push("A data de fim tem de ser depois da de início")
        }
        if (!ESTADOS.includes(this.estado)) {
            erros.push("Estado inválido: " + ESTADOS.join(", "))
        }
        return erros
    }
}

export { ESTADOS }
export default Evento

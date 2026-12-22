class Evento
{
    constructor(nome, dataInicio, dataFim, estado = "scheduled", id = null)
    {
        this.nome = nome
        this.dataInicio = dataInicio
        this.dataFim = dataFim
        this.estado = estado
        this.idEvento = id
    }
}
export default Evento

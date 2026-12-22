import LIGACAO from "./OperacoesBD/configMySQL.js"

class OperacoesEventos{

    constructor(){

    }
    criarEvento (nomeEvento, dataComeco, dataFim){
        const query = `Insert into event(event_name, start_date, end_date, estado) 
values('${nomeEvento}','${dataComeco}','${dataFim}','scheduled');`;
        LIGACAO.query(query, (err, data) => {
            if(err){throw err;}
            return true;
        })
    }
}


export default OperacoesEventos

// ============================================================
// PROJETO: ESTEIRA TRANSPORTADORA INTELIGENTE
// ARQUIVO: script.js
//
// DESCRIÇÃO:
// Responsável pela comunicação entre o Arduino e o painel web,
// processamento dos dados recebidos, atualização dos indicadores,
// exibição de alertas e registro dos eventos.
//
// COMUNICAÇÃO: Web Serial API
// VELOCIDADE SERIAL: 115200 baud
// ============================================================


// ============================================================
// 1. VARIÁVEIS DE CONTROLE
// ============================================================

// Armazena a porta serial selecionada pelo usuário
let porta = null;

// Responsável pela leitura dos dados enviados pelo Arduino
let leitor = null;

// Controla o estado da conexão com o Arduino
// true = conectado | false = desconectado
let conectado = false;

// Armazena as quantidades de pacotes recebidas do Arduino
let corretosArduino = 0;
let incorretosArduino = 0;

// Indica se existe um alerta sendo exibido no painel
let alertaAtivo = false;

// Armazena o temporizador utilizado para esconder os alertas
let temporizador = null;


// ============================================================
// 2. REFERÊNCIAS AOS ELEMENTOS HTML
// ============================================================

// Obtém o botão responsável pela conexão com o Arduino
const botaoConectar = document.getElementById("x");

// Elementos responsáveis pela indicação da conexão
const bolinha = document.getElementById("bolinha");
const statusTexto = document.getElementById("status_texto");

// Elementos utilizados na exibição dos alertas
const caixaAlerta = document.getElementById("alertas");
const alertaTitulo = document.getElementById("alerta_titulo");
const alertaDetalhe = document.getElementById("alerta_detalhe");

// Elementos responsáveis pela apresentação das contagens
const numTotal = document.getElementById("num_total");
const numCorretos = document.getElementById("num_corretos");
const numIncorretos = document.getElementById("num_incorretos");

// Elementos que apresentam as porcentagens dos pacotes
const percCorretos = document.getElementById("perc_corretos");
const percIncorretos = document.getElementById("perc_incorretos");

// Área onde os eventos são registrados
const listaEventos = document.getElementById("lista_eventos");


// ============================================================
// 3. FUNÇÕES AUXILIARES
// ============================================================


// ------------------------------------------------------------
// RETORNA O HORÁRIO ATUAL
// ------------------------------------------------------------

function horaAgora() {

    // Obtém a data e o horário atuais
    let agora = new Date();

    // Retorna o horário formatado conforme o padrão brasileiro
    return agora.toLocaleTimeString("pt-BR");
}


// ------------------------------------------------------------
// ADICIONA UM EVENTO AO HISTÓRICO
// ------------------------------------------------------------

function adicionarEvento(cor, tipo, detalhe) {

    // Cria uma nova linha contendo horário, tipo e descrição
    let linhaNova =
        '<div class="linha">' +
            '<div class="hora">' + horaAgora() + '</div>' +
            '<div class="tipo ' + cor + '"><b>' + tipo + '</b></div>' +
            '<div class="detalhe">' + detalhe + '</div>' +
        '</div>';

    // Insere o novo evento no início do histórico,
    // mantendo os registros mais recentes no topo
    listaEventos.innerHTML = linhaNova + listaEventos.innerHTML;
}


// ------------------------------------------------------------
// ATUALIZA OS INDICADORES DE PACOTES
// ------------------------------------------------------------

function atualizarNumeros() {

    // Obtém as quantidades atuais de pacotes
    let corretos = corretosArduino;
    let incorretos = incorretosArduino;

    // Calcula a quantidade total de pacotes
    let total = corretos + incorretos;

    // Inicializa as porcentagens
    let porcentagemCorretos = 0;
    let porcentagemIncorretos = 0;

    // Calcula as porcentagens somente quando existe
    // pelo menos um pacote registrado
    if (total > 0) {

        porcentagemCorretos = corretos / total * 100;
        porcentagemIncorretos = incorretos / total * 100;
    }

    // Atualiza os números apresentados nos cards
    numTotal.innerText = total;
    numCorretos.innerText = corretos;
    numIncorretos.innerText = incorretos;

    // Formata as porcentagens com uma casa decimal
    // e substitui o ponto pela vírgula
    percCorretos.innerText = porcentagemCorretos.toFixed(1).replace(".", ",");
    percIncorretos.innerText = porcentagemIncorretos.toFixed(1).replace(".", ",");
}


// ------------------------------------------------------------
// ESCONDE A CAIXA DE ALERTA
// ------------------------------------------------------------

function esconderAlerta() {

    // Adiciona a classe responsável por ocultar o alerta
    caixaAlerta.classList.add("escondido");

    // Indica que não existe mais um alerta ativo
    alertaAtivo = false;
}


// ------------------------------------------------------------
// EXIBE UM ALERTA NO PAINEL
// ------------------------------------------------------------

function mostrarAlerta(titulo, detalhe, cor, tipo) {

    // Atualiza o título e a descrição do alerta
    alertaTitulo.innerText = titulo;

    alertaDetalhe.innerText = detalhe + " às " + horaAgora() + " · esteira deve ser parada";

    // Remove a classe que mantém o alerta escondido
    caixaAlerta.classList.remove("escondido");

    // Cancela o temporizador anterior, caso exista
    clearTimeout(temporizador);

    // Programa o desaparecimento do alerta após 2,5 segundos
    // sem o recebimento de uma nova mensagem
    temporizador = setTimeout(esconderAlerta, 2500);

    // Registra o evento somente na primeira mensagem,
    // evitando registros duplicados enquanto o Arduino
    // continua enviando o mesmo alerta
    if (alertaAtivo == false) {

        adicionarEvento(cor, tipo, detalhe);

        alertaAtivo = true;
    }
}


// ============================================================
// 4. PROCESSAMENTO DOS DADOS RECEBIDOS DO ARDUINO
// ============================================================

// Analisa cada linha recebida pela comunicação serial
// e executa a ação correspondente ao conteúdo da mensagem

function tratarLinha(linha) {

    // --------------------------------------------------------
    // INICIALIZAÇÃO DO SISTEMA
    // --------------------------------------------------------

    // Identifica a mensagem enviada quando o Arduino inicia
    if (linha == "0,0,0") {

        // Reinicia os contadores do painel
        corretosArduino = 0;
        incorretosArduino = 0;

        // Atualiza os indicadores
        atualizarNumeros();

        // Registra a inicialização no histórico
        adicionarEvento("cinza", "Sistema", "Arduino iniciou do zero");
    }


    // --------------------------------------------------------
    // ALERTA DE POSSÍVEL PRESENÇA NA ESTEIRA
    // --------------------------------------------------------

    else if (linha.includes("PESSOA NA ESTEIRA")) {

        // Exibe o alerta de identificação da cor amarela
        mostrarAlerta(
            "ALERTA: possível pessoa na esteira",
            "Cor amarela detectada",
            "rosa",
            "Alerta · pessoa"
        );
    }


    // --------------------------------------------------------
    // ALERTA DE PACOTE ACIMA DA ALTURA
    // --------------------------------------------------------

    else if (linha.includes("ACIMA DA ALTURA")) {

        // Exibe o alerta de pacote acima do limite permitido
        mostrarAlerta(
            "ALERTA: pacote acima da altura",
            "Pacote acima do limite",
            "amarelo",
            "Alerta · altura"
        );
    }


    // --------------------------------------------------------
    // ATUALIZAÇÃO DOS PACOTES INCORRETOS
    // --------------------------------------------------------

    else if (linha.includes("Pacotes incorretos")) {

        // Extrai o número localizado depois dos dois-pontos
        // Exemplo: "Pacotes incorretos (Jogados para fora): 3"
        let numero = Number(linha.split(":")[1]);

        // Verifica se houve aumento na quantidade de pacotes
        if (numero > incorretosArduino) {

            // Registra o descarte no histórico
            adicionarEvento("laranja", "Pacote errado", "Descartado da esteira");
        }

        // Atualiza a quantidade de pacotes incorretos
        incorretosArduino = numero;

        // Atualiza os indicadores do painel
        atualizarNumeros();
    }


    // --------------------------------------------------------
    // ATUALIZAÇÃO DOS PACOTES CORRETOS
    // --------------------------------------------------------

    else if (linha.includes("Pacotes corretos")) {

        // Extrai a quantidade informada pelo Arduino
        let numero = Number(linha.split(":")[1]);

        // Verifica se houve aumento na quantidade de pacotes
        if (numero > corretosArduino) {

            // Registra a passagem do pacote no histórico
            adicionarEvento("verde", "Pacote correto", "Passou direto");
        }

        // Atualiza a quantidade de pacotes corretos
        corretosArduino = numero;

        // Atualiza os indicadores do painel
        atualizarNumeros();
    }


    // --------------------------------------------------------
    // ATIVAÇÃO DA ESTEIRA
    // --------------------------------------------------------

    else if (linha.includes("Funcionario que ativou")) {

        // Registra o funcionário responsável pela ativação
        adicionarEvento("verde", "Esteira ativada", linha);
    }


    // --------------------------------------------------------
    // DESATIVAÇÃO DA ESTEIRA
    // --------------------------------------------------------

    else if (linha.includes("Funcionario que desativou")) {

        // Registra o funcionário responsável pela desativação
        adicionarEvento("cinza", "Esteira desativada", linha);
    }


    // --------------------------------------------------------
    // IDENTIFICAÇÃO DE TAG NÃO AUTORIZADA
    // --------------------------------------------------------

    else if (linha.includes("autorizada")) {

        // Registra a tentativa de acesso não autorizada
        adicionarEvento("rosa", "Tag recusada", "Tag não autorizada");
    }

    // Qualquer mensagem que não corresponda às condições
    // anteriores é ignorada pelo painel
}


// ============================================================
// 5. CONEXÃO COM O ARDUINO
// ============================================================

// Função assíncrona responsável por solicitar a porta serial,
// estabelecer a conexão e iniciar a leitura dos dados

async function conectar() {

    // Verifica se o navegador oferece suporte à Web Serial API
    if (!("serial" in navigator)) {

        alert("Seu navegador não suporta conexão com Arduino. Use o Google Chrome ou o Microsoft Edge.");

        return;
    }

    // Tenta estabelecer a conexão com o Arduino
    try {

        // Abre a janela para o usuário selecionar a porta serial
        porta = await navigator.serial.requestPort();

        // Abre a porta utilizando a velocidade configurada
        // no Arduino através de Serial.begin(115200)
        await porta.open({ baudRate: 115200 });

    } catch (erro) {

        // Exibe uma mensagem caso a conexão não seja estabelecida
        alert("Não foi possível conectar: " + erro.message);

        return;
    }

    // Atualiza o estado da conexão
    conectado = true;

    // Atualiza os indicadores visuais do cabeçalho
    statusTexto.innerText = "Arduino conectado";

    // Altera a bolinha para verde
    bolinha.style.backgroundColor = "#4ADE80";

    // Altera o texto do botão
    botaoConectar.innerText = "Desconectar";

    // Inicia a leitura das informações enviadas pelo Arduino
    lerDados();
}


// ============================================================
// 6. LEITURA E TRATAMENTO DA COMUNICAÇÃO SERIAL
// ============================================================

// Função responsável por receber os dados enviados pelo Arduino,
// separar as mensagens e encaminhá-las para o processamento

async function lerDados() {

    // Obtém o leitor da porta serial
    leitor = porta.readable.getReader();

    // Cria um decodificador para transformar os bytes recebidos
    // em caracteres de texto
    let decodificador = new TextDecoder();

    // Armazena temporariamente os dados recebidos
    let texto = "";

    try {

        // Mantém a leitura ativa enquanto a conexão existir
        while (true) {

            // Aguarda a chegada de novos dados pela porta serial
            let resultado = await leitor.read();

            // Encerra a leitura caso não existam mais dados
            if (resultado.done) {
                break;
            }

            // Converte os bytes recebidos em texto
            // e adiciona ao conteúdo armazenado anteriormente
            texto = texto + decodificador.decode(
                resultado.value,
                { stream: true }
            );

            // Processa todas as mensagens completas recebidas
            // Cada mensagem é identificada pelo caractere de nova linha
            while (texto.includes("\n")) {

                // Localiza a posição do próximo caractere de quebra
                let posicao = texto.indexOf("\n");

                // Extrai a mensagem e remove espaços desnecessários
                let linha = texto.slice(0, posicao).trim();

                // Remove a mensagem já processada do armazenamento
                texto = texto.slice(posicao + 1);

                // Encaminha a mensagem para a função de tratamento
                tratarLinha(linha);
            }
        }

    } catch (erro) {

        // Trata possíveis erros durante a comunicação serial,
        // como a desconexão inesperada do cabo USB
    }


    // --------------------------------------------------------
    // ENCERRAMENTO DA CONEXÃO
    // --------------------------------------------------------

    try {

        // Libera o leitor para permitir o fechamento da porta
        leitor.releaseLock();

        // Fecha a comunicação serial com o Arduino
        await porta.close();

    } catch (erro) {

        // Evita interrupções caso a porta já esteja fechada
    }

    // Esconde qualquer alerta que esteja sendo exibido
    esconderAlerta();

    // Atualiza o estado da conexão
    conectado = false;

    // Atualiza os indicadores visuais do cabeçalho
    statusTexto.innerText = "Arduino desconectado";

    // Altera a bolinha para vermelho
    bolinha.style.backgroundColor = "#F87171";

    // Restaura o texto original do botão
    botaoConectar.innerText = "Conectar";
}


// ============================================================
// 7. EVENTOS DOS BOTÕES
// ============================================================

// Define o comportamento do botão de conexão
// Alterna entre conectar e desconectar o Arduino

botaoConectar.onclick = function () {

    // Verifica se já existe uma conexão ativa
    if (conectado) {

        // Solicita o encerramento da leitura serial
        // A função lerDados() realiza o fechamento da conexão

        leitor.cancel();

    } else {

        // Inicia o processo de conexão com o Arduino
        conectar();
    }
};


// ============================================================
// FIM DO ARQUIVO script.js
// ============================================================

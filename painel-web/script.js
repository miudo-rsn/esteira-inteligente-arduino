// =====================================================
// MONITORAMENTO DA ESTEIRA - JavaScript simplificado
// =====================================================


// =====================================================
// PARTE 1 - VARIÁVEIS (as "caixinhas" que guardam valores)
// =====================================================

let porta = null;          // a porta USB do Arduino
let leitor = null;         // quem lê o que o Arduino manda
let conectado = false;     // true = conectado, false = desconectado

// Contagens que vêm do Arduino
let corretosArduino = 0;
let incorretosArduino = 0;

// Diz se já existe um alerta aparecendo
let alertaAtivo = false;

// Guarda o "despertador" que esconde o alerta sozinho
let temporizador = null;


// =====================================================
// PARTE 2 - PEGAR OS ELEMENTOS DO HTML
// (cada um tem um id no index.html)
// =====================================================

const botaoConectar = document.getElementById("x");

const bolinha = document.getElementById("bolinha");
const statusTexto = document.getElementById("status_texto");

const caixaAlerta = document.getElementById("alertas");
const alertaTitulo = document.getElementById("alerta_titulo");
const alertaDetalhe = document.getElementById("alerta_detalhe");

const numTotal = document.getElementById("num_total");
const numCorretos = document.getElementById("num_corretos");
const numIncorretos = document.getElementById("num_incorretos");
const percCorretos = document.getElementById("perc_corretos");
const percIncorretos = document.getElementById("perc_incorretos");

const listaEventos = document.getElementById("lista_eventos");


// =====================================================
// PARTE 3 - FUNÇÕES PEQUENAS (cada uma faz uma tarefa)
// =====================================================

// Devolve a hora atual, por exemplo "14:32:08"
function horaAgora() {
    let agora = new Date();
    return agora.toLocaleTimeString("pt-BR");
}


// Adiciona uma linha NO TOPO do registro de eventos
function adicionarEvento(cor, tipo, detalhe) {
    let linhaNova =
        '<div class="linha">' +
            '<div class="hora">' + horaAgora() + '</div>' +
            '<div class="tipo ' + cor + '"><b>' + tipo + '</b></div>' +
            '<div class="detalhe">' + detalhe + '</div>' +
        '</div>';

    // coloca a linha nova antes das que já existem
    listaEventos.innerHTML = linhaNova + listaEventos.innerHTML;
}


// Calcula e mostra os números nos cartões
function atualizarNumeros() {
    let corretos = corretosArduino;
    let incorretos = incorretosArduino;
    let total = corretos + incorretos;

    let porcentagemCorretos = 0;
    let porcentagemIncorretos = 0;

    // só calcula a porcentagem se existir pelo menos 1 pacote
    // (não dá para dividir por zero)
    if (total > 0) {
        porcentagemCorretos = corretos / total * 100;
        porcentagemIncorretos = incorretos / total * 100;
    }

    numTotal.innerText = total;
    numCorretos.innerText = corretos;
    numIncorretos.innerText = incorretos;

    // toFixed(1) = 1 casa decimal | replace troca o ponto pela vírgula
    percCorretos.innerText = porcentagemCorretos.toFixed(1).replace(".", ",");
    percIncorretos.innerText = porcentagemIncorretos.toFixed(1).replace(".", ",");
}


// Esconde a caixa vermelha de alerta
function esconderAlerta() {
    caixaAlerta.classList.add("escondido");
    alertaAtivo = false;
}


// Mostra a caixa vermelha de alerta
function mostrarAlerta(titulo, detalhe, cor, tipo) {
    alertaTitulo.innerText = titulo;
    alertaDetalhe.innerText = detalhe + " às " + horaAgora() + " · esteira deve ser parada";

    caixaAlerta.classList.remove("escondido");   // faz a caixa aparecer

    // Reinicia o "despertador": se o Arduino ficar 2,5 segundos sem
    // mandar o alerta, a caixa some sozinha
    clearTimeout(temporizador);
    temporizador = setTimeout(esconderAlerta, 2500);

    // só escreve no registro na PRIMEIRA mensagem do alerta
    // (o Arduino repete a mensagem várias vezes)
    if (alertaAtivo == false) {
        adicionarEvento(cor, tipo, detalhe);
        alertaAtivo = true;
    }
}


// =====================================================
// PARTE 4 - ENTENDER CADA LINHA QUE O ARDUINO ENVIA
// =====================================================

function tratarLinha(linha) {

    if (linha == "0,0,0") {
        // O Arduino acabou de ligar: zera tudo
        corretosArduino = 0;
        incorretosArduino = 0;
        atualizarNumeros();
        adicionarEvento("cinza", "Sistema", "Arduino iniciou do zero");
    }
    else if (linha.includes("PESSOA NA ESTEIRA")) {
        mostrarAlerta("ALERTA: possível pessoa na esteira", "Cor amarela detectada", "rosa", "Alerta · pessoa");
    }
    else if (linha.includes("ACIMA DA ALTURA")) {
        mostrarAlerta("ALERTA: pacote acima da altura", "Pacote acima do limite", "amarelo", "Alerta · altura");
    }
    else if (linha.includes("Pacotes incorretos")) {
        // a linha é: "Pacotes incorretos (Jogados para fora): 3"
        // split(":") corta o texto no ":" e [1] pega o pedaço depois dele
        let numero = Number(linha.split(":")[1]);

        if (numero > incorretosArduino) {
            adicionarEvento("laranja", "Pacote errado", "Descartado da esteira");
        }
        incorretosArduino = numero;
        atualizarNumeros();
    }
    else if (linha.includes("Pacotes corretos")) {
        let numero = Number(linha.split(":")[1]);

        if (numero > corretosArduino) {
            adicionarEvento("verde", "Pacote correto", "Passou direto");
        }
        corretosArduino = numero;
        atualizarNumeros();
    }
    else if (linha.includes("Funcionario que ativou")) {
        adicionarEvento("verde", "Esteira ativada", linha);
    }
    else if (linha.includes("Funcionario que desativou")) {
        adicionarEvento("cinza", "Esteira desativada", linha);
    }
    else if (linha.includes("autorizada")) {
        adicionarEvento("rosa", "Tag recusada", "Tag não autorizada");
    }
    // qualquer outra linha é ignorada
}


// =====================================================
// PARTE 5 - CONECTAR NO ARDUINO E LER OS DADOS
// =====================================================

// "async" = esta função precisa ESPERAR coisas (como o usuário escolher a porta)
// "await" = espera terminar antes de ir para a próxima linha
async function conectar() {

    // Só Chrome e Edge entendem "navigator.serial"
    if (!("serial" in navigator)) {
        alert("Seu navegador não suporta conexão com Arduino. Use o Google Chrome ou o Microsoft Edge.");
        return;
    }

    // try = "tente fazer isso"
    // catch = "se der erro, faça isso aqui"
    try {
        porta = await navigator.serial.requestPort();   // abre a janelinha para escolher a porta
        await porta.open({ baudRate: 115200 });         // mesma velocidade do Serial.begin(115200)
    } catch (erro) {
        alert("Não foi possível conectar: " + erro.message);
        return;
    }

    conectado = true;
    statusTexto.innerText = "Arduino conectado";
    bolinha.style.backgroundColor = "#4ADE80";   // verde
    botaoConectar.innerText = "Desconectar";

    lerDados();   // começa a ouvir o Arduino
}


async function lerDados() {
    leitor = porta.readable.getReader();
    let decodificador = new TextDecoder();   // transforma bytes em texto
    let texto = "";                          // guarda o texto que chegou e ainda não foi usado

    try {
        // repete "para sempre" até o usuário desconectar (aí o break para)
        while (true) {
            let resultado = await leitor.read();

            if (resultado.done) {
                break;   // desconectou, sai do while
            }

            // junta o pedaço novo ao texto que já tínhamos
            texto = texto + decodificador.decode(resultado.value, { stream: true });

            // enquanto existir uma linha COMPLETA (terminada em \n), trata ela
            while (texto.includes("\n")) {
                let posicao = texto.indexOf("\n");              // onde está o fim da linha
                let linha = texto.slice(0, posicao).trim();     // pega a linha e tira espaços
                texto = texto.slice(posicao + 1);               // remove a linha do texto

                tratarLinha(linha);
            }
        }
    } catch (erro) {
        // acontece, por exemplo, se alguém puxar o cabo USB
    }

    // Terminou: fecha tudo com cuidado
    try {
        leitor.releaseLock();
        await porta.close();
    } catch (erro) {
        // se já estava fechada, tudo bem
    }

    esconderAlerta();
    conectado = false;
    statusTexto.innerText = "Arduino desconectado";
    bolinha.style.backgroundColor = "#F87171";   // vermelho
    botaoConectar.innerText = "Conectar";
}


// =====================================================
// PARTE 6 - BOTÕES (o que acontece quando alguém clica)
// =====================================================

botaoConectar.onclick = function () {
    if (conectado) {
        leitor.cancel();   // manda parar de ler (lerDados cuida do resto)
    } else {
        conectar();
    }
};

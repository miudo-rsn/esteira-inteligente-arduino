
/*
 * ============================================================
 * PROJETO: ESTEIRA TRANSPORTADORA INTELIGENTE
 * PLATAFORMA: Arduino UNO
 * LINGUAGEM: C++
 *
 * DESCRIÇÃO:
 * Sistema de automação de uma esteira transportadora com
 * controle de acesso por RFID, identificação de cores,
 * verificação de altura, contagem de pacotes e monitoramento
 * por meio de um painel web conectado pela comunicação serial.
 *
 * COMUNICAÇÃO SERIAL: 115200 baud
 * ============================================================
 */

#include <Servo.h>
#include <Wire.h>
#include "Adafruit_TCS34725.h"
#include <SPI.h>
#include <MFRC522.h>

// ============================================================
// DEFINIÇÃO DOS PINOS
// ============================================================

const int rele_motor = 2;       // Controle do relé do motor
const int infra = 4;            // Sensor infravermelho de contagem
const int led_infra = 7;        // LED indicador do sensor infravermelho
const int pino_servo = 9;       // Sinal de controle do servomotor
const int led_esteira = 10;     // LED indicador de funcionamento
const int infra_altura = 6;     // Sensor infravermelho de altura

// ============================================================
// INICIALIZAÇÃO DOS COMPONENTES
// ============================================================

// Objeto responsável pelo controle do servomotor
Servo meuServo;

// Inicialização do módulo RFID (SDA e RST)
MFRC522 rfid(5, 3);

// Sensor de cor TCS34725
Adafruit_TCS34725 sensor(
  TCS34725_INTEGRATIONTIME_24MS,
  TCS34725_GAIN_60X
);

// ============================================================
// VARIÁVEIS DE CONTROLE
// ============================================================

// Estado da esteira: 0 = desativada | 1 = ativada
int status = 0;

// Variáveis utilizadas na contagem de pacotes
int infra_contagem = 0;
int cor_contagem = 0;
int pacotes_totais = 0;
int pacotes_totais_anterior = 0;

// Armazenam as leituras anteriores dos sensores
// para identificar mudanças de estado
int leitura_anterior = HIGH;
int leitura_cor_anterior = 1;

// Contadores utilizados para confirmar a identificação
// das cores após cinco leituras consecutivas
int amarelo_seguidas = 0;
int vermelho_seguidas = 0;


// ============================================================
// CONFIGURAÇÃO INICIAL
// ============================================================

void setup() {

  // Inicializa a comunicação serial com o painel web
  Serial.begin(115200);

  // Configura o servomotor e posiciona inicialmente em 0°
  meuServo.attach(pino_servo);
  meuServo.write(0);

  // Inicializa a comunicação SPI e o módulo RFID
  SPI.begin();
  rfid.PCD_Init();

  // Inicializa o sensor de cor e configura a velocidade I2C
  sensor.begin();
  Wire.setClock(400000);

  // Configuração dos pinos de entrada e saída
  pinMode(rele_motor, OUTPUT);
  pinMode(infra, INPUT);
  pinMode(infra_altura, INPUT);
  pinMode(led_infra, OUTPUT);
  pinMode(led_esteira, OUTPUT);

  // Mantém o motor desligado até a autorização por RFID
  digitalWrite(rele_motor, LOW);

  // Envia os contadores iniciais para o painel web
  Serial.println("0,0,0");
}


// ============================================================
// SISTEMA DE ALERTA DE PRESENÇA
// ============================================================

void alerta() {

  // Envia mensagens de alerta para o painel web
  Serial.println("ATENÇÃO!!!");
  Serial.println("RISCO DE PRESENÇA DE UMA PESSOA NA ESTEIRA!");

  // Alterna os LEDs para sinalizar a situação de risco
  digitalWrite(led_esteira, LOW);
  digitalWrite(led_infra, HIGH);
  delay(300);

  digitalWrite(led_infra, LOW);
  digitalWrite(led_esteira, HIGH);
  delay(300);
}


// ============================================================
// SISTEMA DE ALERTA DE ALTURA
// ============================================================

void alerta_altura() {

  // Informa ao painel web que foi detectado um pacote alto
  Serial.println("ATENÇÃO!!!");
  Serial.println("PACOTE ACIMA DA ALTURA SUPORTADA");

  // Alterna os LEDs para indicar o alerta
  digitalWrite(led_esteira, LOW);
  digitalWrite(led_infra, HIGH);
  delay(300);

  digitalWrite(led_infra, LOW);
  digitalWrite(led_esteira, HIGH);
  delay(300);
}


// ============================================================
// CONTROLE E MONITORAMENTO DA ESTEIRA
// ============================================================

void esteira() {

  // Indica que a esteira está em funcionamento
  digitalWrite(led_esteira, HIGH);

  // Realiza a leitura dos sensores infravermelhos
  int infra_leitura = digitalRead(infra);
  int infra_altura_leitura = digitalRead(infra_altura);

  // Variáveis que armazenam os valores RGB e luminosidade
  uint16_t r, g, b, c;

  // Obtém os dados de leitura do sensor de cor
  sensor.getRawData(&r, &g, &b, &c);

  // ----------------------------------------------------------
  // IDENTIFICAÇÃO DAS CORES
  // ----------------------------------------------------------

  // Verifica se a leitura corresponde à cor vermelha
  bool vermelho_agora = (c > 30) &&
                        (r > g * 1.3) &&
                        (r > b * 1.3);

  // Verifica se a leitura corresponde à cor amarela
  bool amarelo_agora = (c > 30) &&
                       (r > b * 1.3) &&
                       (g > b * 1.3) &&
                       (r > g * 0.7) &&
                       (g > r * 0.7);

  // Interrompe imediatamente o motor ao identificar
  // qualquer uma das duas cores monitoradas
  if (amarelo_agora || vermelho_agora) {
    digitalWrite(rele_motor, LOW);
  }

  // ----------------------------------------------------------
  // CONFIRMAÇÃO DAS LEITURAS DE COR
  // ----------------------------------------------------------

  // Conta quantas leituras consecutivas identificaram amarelo
  if (amarelo_agora) {
    amarelo_seguidas = amarelo_seguidas + 1;
  } else {
    amarelo_seguidas = 0;
  }

  // Conta quantas leituras consecutivas identificaram vermelho
  if (vermelho_agora) {
    vermelho_seguidas = vermelho_seguidas + 1;
  } else {
    vermelho_seguidas = 0;
  }

  // Confirma a identificação após cinco leituras consecutivas
  bool amarelo = (amarelo_seguidas >= 5);
  bool vermelho = (vermelho_seguidas >= 5);

  // ----------------------------------------------------------
  // VERIFICAÇÃO DE ALTURA DOS PACOTES
  // ----------------------------------------------------------

  // Verifica se o sensor detectou um pacote acima do limite
  if (infra_altura_leitura == LOW) {

    // Mantém o motor desligado enquanto o obstáculo estiver presente
    while (infra_altura_leitura == LOW) {

      digitalWrite(rele_motor, LOW);

      // Executa o alerta visual e envia a mensagem ao painel
      alerta_altura();

      // Atualiza a leitura do sensor
      infra_altura_leitura = digitalRead(infra_altura);
    }

  } else {

    // Mantém o LED da esteira aceso quando não há alerta de altura
    digitalWrite(led_esteira, HIGH);
  }

  // ----------------------------------------------------------
  // TRATAMENTO DA COR AMARELA
  // ----------------------------------------------------------

  if (amarelo) {

    // Interrompe o funcionamento da esteira
    digitalWrite(rele_motor, LOW);

    // Mantém o alerta enquanto a cor amarela continuar detectada
    while (amarelo) {

      // Executa o alerta visual e sonoro (mensagem serial)
      alerta();

      // Atualiza os dados do sensor de cor
      sensor.getRawData(&r, &g, &b, &c);

      // Verifica novamente se a cor amarela continua presente
      amarelo = (c > 30) &&
                (r > b * 1.3) &&
                (g > b * 1.3) &&
                (r > g * 0.7) &&
                (g > r * 0.7);
    }

    // Restaura os indicadores após o encerramento do alerta
    digitalWrite(led_infra, LOW);
    digitalWrite(led_esteira, HIGH);

    // Reinicia o contador de leituras consecutivas
    amarelo_seguidas = 0;
    amarelo_agora = false;
  }

  // ----------------------------------------------------------
  // TRATAMENTO DA COR VERMELHA
  // ----------------------------------------------------------

  else if (vermelho) {

    // Interrompe a esteira durante a separação do pacote
    digitalWrite(rele_motor, LOW);
    digitalWrite(led_esteira, LOW);

    // Movimenta o servomotor para executar a separação
    meuServo.write(0);
    delay(2000);

    meuServo.write(90);
    delay(2000);

    meuServo.write(180);
    delay(2000);

    // Retorna o servomotor à posição inicial
    meuServo.write(0);

    // Registra o pacote incorreto apenas uma vez
    if (leitura_cor_anterior == 1) {
      cor_contagem = cor_contagem + 1;
      leitura_cor_anterior = 0;
    }

    // Reinicia o contador de leituras consecutivas
    vermelho_seguidas = 0;
    vermelho_agora = false;

  } else {

    // Permite uma nova contagem de pacote vermelho
    leitura_cor_anterior = 1;
  }

  // ----------------------------------------------------------
  // CONTROLE DO MOTOR
  // ----------------------------------------------------------

  // Mantém o motor desligado enquanto alguma das cores
  // monitoradas estiver sendo identificada
  if (amarelo_agora || vermelho_agora) {
    digitalWrite(rele_motor, LOW);
  } else {
    // Religa o motor quando nenhuma das cores é detectada
    digitalWrite(rele_motor, HIGH);
  }

  // ----------------------------------------------------------
  // CONTAGEM DE PACOTES
  // ----------------------------------------------------------

  // Verifica se o sensor infravermelho detectou um pacote
  if (infra_leitura == LOW) {

    // Acende o LED indicador
    digitalWrite(led_infra, HIGH);

    // Registra o pacote somente na mudança de HIGH para LOW
    if (leitura_anterior == HIGH) {
      infra_contagem = infra_contagem + 1;
    }

  } else {

    // Apaga o LED quando não há pacote detectado
    digitalWrite(led_infra, LOW);
  }

  // Atualiza o estado anterior do sensor
  leitura_anterior = infra_leitura;

  // Calcula o total de pacotes processados
  pacotes_totais = infra_contagem + cor_contagem;

  // ----------------------------------------------------------
  // ENVIO DOS DADOS PARA O PAINEL WEB
  // ----------------------------------------------------------

  // Envia as informações somente quando ocorre uma alteração
  // na quantidade total de pacotes
  if (pacotes_totais != pacotes_totais_anterior) {

    Serial.println("_______________________________________________");

    // Quantidade total de pacotes
    Serial.print("Pacotes totais: ");
    Serial.println(pacotes_totais);

    // Quantidade de pacotes que passaram diretamente
    Serial.print("Pacotes corretos (Passaram direto): ");
    Serial.println(infra_contagem);

    // Quantidade de pacotes separados pelo servomotor
    Serial.print("Pacotes incorretos (Jogados para fora): ");
    Serial.println(cor_contagem);

    Serial.println("_______________________________________________");

    // Atualiza o valor anterior para evitar envios repetidos
    pacotes_totais_anterior = pacotes_totais;
  }
}


// ============================================================
// LOOP PRINCIPAL
// ============================================================

void loop() {

  // ----------------------------------------------------------
  // CONTROLE DE ACESSO POR RFID
  // ----------------------------------------------------------

  // Verifica se uma nova tag foi aproximada do leitor
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {

    // Tag autorizada do funcionário Guilherme
    // Ativa a esteira quando ela está desativada
    if (rfid.uid.uidByte[0] == 0x23 && status == 0) {

      Serial.println("Esteira ATIVADA!");
      Serial.println("Funcionario que ativou: Guilherme");

      status = 1;
    }

    // Tag autorizada do funcionário Fabrício
    // Ativa a esteira quando ela está desativada
    else if (rfid.uid.uidByte[0] == 0x06 && status == 0) {

      Serial.println("Esteira ATIVADA!");
      Serial.println("Funcionario que ativou: Fabricio");

      status = 1;
    }

    // Tag do funcionário Guilherme
    // Desativa a esteira quando ela está ativada
    else if (rfid.uid.uidByte[0] == 0x23 && status == 1) {

      Serial.println("Esteira DESATIVADA!");
      Serial.println("Funcionario que desativou: Guilherme");

      status = 0;
    }

    // Tag do funcionário Fabrício
    // Desativa a esteira quando ela está ativada
    else if (rfid.uid.uidByte[0] == 0x06 && status == 1) {

      Serial.println("Esteira DESATIVADA!");
      Serial.println("Funcionario que desativou: Fabricio");

      status = 0;
    }

    // Qualquer outra tag é considerada não autorizada
    else {

      Serial.println("_______________________________________________");
      Serial.println("Tag não autorizada");
      Serial.println("_______________________________________________");
    }

    // Finaliza a comunicação com a tag atual
    rfid.PICC_HaltA();
  }

  // ----------------------------------------------------------
  // EXECUÇÃO DA ESTEIRA
  // ----------------------------------------------------------

  // Executa o sistema de monitoramento somente quando
  // uma tag autorizada ativa a esteira
  if (status == 1) {

    esteira();

  } else {

    // Mantém todos os componentes desligados
    // enquanto a esteira estiver desativada
    digitalWrite(rele_motor, LOW);
    digitalWrite(led_esteira, LOW);
    digitalWrite(led_infra, LOW);
  }
}

/*
 * ============================================================
 * FIM DO CÓDIGO
 * ============================================================
 */

#include <Servo.h>
#include <Wire.h>
#include "Adafruit_TCS34725.h"
#include <SPI.h>
#include <MFRC522.h>

const int rele_motor = 2;
const int infra = 4;
const int led_infra = 7;
const int pino_servo = 9;
const int led_esteira = 10;
const int infra_altura = 6;
Servo meuServo;

MFRC522 rfid(5, 3);   // SDA no pino 5, RST no pino 3

int status = 0;   // 0 = desativada, 1 = ativada

Adafruit_TCS34725 sensor(
  TCS34725_INTEGRATIONTIME_24MS,
  TCS34725_GAIN_60X
);

int infra_contagem = 0;
int leitura_anterior = HIGH;
int cor_contagem = 0;
int leitura_cor_anterior = 1;
int pacotes_totais = 0;
int pacotes_totais_anterior = 0;

int amarelo_seguidas = 0;
int vermelho_seguidas = 0;

void setup() {
  Serial.begin(115200);
  meuServo.attach(pino_servo);
  meuServo.write(0);

  SPI.begin();
  rfid.PCD_Init();

  sensor.begin();
  Wire.setClock(400000);

  pinMode(rele_motor, OUTPUT);
  pinMode(infra, INPUT);
  pinMode(infra_altura, INPUT);
  pinMode(led_infra, OUTPUT);
  pinMode(led_esteira, OUTPUT);

  digitalWrite(rele_motor, LOW);   // motor começa DESLIGADO (só liga com a tag)

  Serial.println("0,0,0");   // avisa a página que começou do zero
}

void alerta() {
  Serial.println("ATENÇÃO!!!");
  Serial.println("RISCO DE PRESENÇA DE UMA PESSOA NA ESTEIRA!");
  digitalWrite(led_esteira, LOW);
  digitalWrite(led_infra, HIGH);
  delay(300);
  digitalWrite(led_infra, LOW);
  digitalWrite(led_esteira, HIGH);
  delay(300);
}

void alerta_altura() {
  Serial.println("ATENÇÃO!!!");
  Serial.println("PACOTE ACIMA DA ALTURA SUPORTADA");
  digitalWrite(led_esteira, LOW);
  digitalWrite(led_infra, HIGH);
  delay(300);
  digitalWrite(led_infra, LOW);
  digitalWrite(led_esteira, HIGH);
  delay(300);
}

void esteira() {
  digitalWrite(led_esteira, HIGH);

  int infra_leitura = digitalRead(infra);

  int infra_altura_leitura = digitalRead(infra_altura);

  uint16_t r, g, b, c;
  sensor.getRawData(&r, &g, &b, &c);

  bool vermelho_agora = (c > 30) && (r > g * 1.3) && (r > b * 1.3);
  bool amarelo_agora = (c > 30) && (r > b * 1.3) && (g > b * 1.3) && (r > g * 0.7) && (g > r * 0.7);

  // PARA O MOTOR NA HORA, com qualquer uma das duas cores (sem esperar confirmação)
  if (amarelo_agora || vermelho_agora) {
    digitalWrite(rele_motor, LOW);
  }

  if (amarelo_agora) {
    amarelo_seguidas = amarelo_seguidas + 1;
  } else {
    amarelo_seguidas = 0;
  }

  if (vermelho_agora) {
    vermelho_seguidas = vermelho_seguidas + 1;
  } else {
    vermelho_seguidas = 0;
  }

  // A confirmação só vale para EXECUTAR a ação (alarme ou servo)
  bool amarelo = (amarelo_seguidas >= 5);
  bool vermelho = (vermelho_seguidas >= 5);

  if (infra_altura_leitura == LOW) {
    while (infra_altura_leitura == LOW) {
      digitalWrite(rele_motor, LOW);
      alerta_altura();
      infra_altura_leitura = digitalRead(infra_altura);
    }
  } else {
    digitalWrite(led_esteira, HIGH);
  }

  if (amarelo) {
    digitalWrite(rele_motor, LOW);

    while (amarelo) {
      alerta();
      sensor.getRawData(&r, &g, &b, &c);
      amarelo = (c > 30) && (r > b * 1.3) && (g > b * 1.3) && (r > g * 0.7) && (g > r * 0.7);
    }

    digitalWrite(led_infra, LOW);
    digitalWrite(led_esteira, HIGH);

    amarelo_seguidas = 0;
    amarelo_agora = false;
  }
  else if (vermelho) {
    digitalWrite(rele_motor, LOW);
    digitalWrite(led_esteira, LOW);

    meuServo.write(0);
    delay(2000);
    meuServo.write(90);
    delay(2000);
    meuServo.write(180);
    delay(2000);
    meuServo.write(0);

    if (leitura_cor_anterior == 1) {
      cor_contagem = cor_contagem + 1;
      leitura_cor_anterior = 0;
    }

    vermelho_seguidas = 0;
    vermelho_agora = false;
  }
  else {
    leitura_cor_anterior = 1;
  }

  // Só religa o motor se NÃO está vendo nenhuma das duas cores
  if (amarelo_agora || vermelho_agora) {
    digitalWrite(rele_motor, LOW);
  } else {
    digitalWrite(rele_motor, HIGH);
  }

  if (infra_leitura == LOW) {
    digitalWrite(led_infra, HIGH);
    if (leitura_anterior == HIGH) {
      infra_contagem = infra_contagem + 1;
    }
  } else {
    digitalWrite(led_infra, LOW);
  }

  leitura_anterior = infra_leitura;

  pacotes_totais = infra_contagem + cor_contagem;

  if (pacotes_totais != pacotes_totais_anterior) {
    Serial.println("_______________________________________________");

    Serial.print("Pacotes totais: ");
    Serial.println(pacotes_totais);

    Serial.print("Pacotes corretos (Passaram direto): ");
    Serial.println(infra_contagem);

    Serial.print("Pacotes incorretos (Jogados para fora): ");
    Serial.println(cor_contagem);

    Serial.println("_______________________________________________");

    pacotes_totais_anterior = pacotes_totais;
  }
}

void loop() {

  // 1. Verifica a tag (só muda o status, não chama a esteira aqui)
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {

    if (rfid.uid.uidByte[0] == 0x23 && status == 0) {
      Serial.println("Esteira ATIVADA!");
      Serial.println("Funcionario que ativou: Guilherme");
      status = 1;
    }
    else if (rfid.uid.uidByte[0] == 0x06 && status == 0) {
      Serial.println("Esteira ATIVADA!");
      Serial.println("Funcionario que ativou: Fabricio");
      status = 1;
    }
    else if (rfid.uid.uidByte[0] == 0x23 && status == 1) {
      Serial.println("Esteira DESATIVADA!");
      Serial.println("Funcionario que desativou: Guilherme");
      status = 0;
    }
    else if (rfid.uid.uidByte[0] == 0x06 && status == 1) {
      Serial.println("Esteira DESATIVADA!");
      Serial.println("Funcionario que desativou: Fabricio");
      status = 0;
    }
    else {
      Serial.println("_______________________________________________");
      Serial.println("Tag não autorizada");
      Serial.println("_______________________________________________");
    }

    rfid.PICC_HaltA();
  }

  // 2. Roda a esteira só se estiver ativada
  if (status == 1) {
    esteira();
  } else {
    digitalWrite(rele_motor, LOW);    // motor desligado
    digitalWrite(led_esteira, LOW);
    digitalWrite(led_infra, LOW);
  }
}
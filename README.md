# Esteira Transportadora Inteligente com Arduino

Seleção de pacotes por cor, alerta de segurança e controle de acesso por RFID.
Projeto da Unidade Curricular **Sistemas de Comunicação e Redes** – Engenharia de Software, UNIBH.

> ⚠️ Protótipo **exclusivamente didático**. O alerta de presença de pessoa (por cor) é apenas uma demonstração conceitual e não substitui dispositivos de segurança reais (NR-12).

## Funcionalidades

- Ativação/desativação por crachá RFID (RC522), registrando o nome do funcionário
- Verificação da altura dos pacotes (sensor infravermelho) com parada da esteira
- Classificação por cor (TCS34725): pacotes vermelhos são retirados por um servo
- Alerta de possível presença de pessoa (cor amarela)
- Contagem de pacotes corretos e incorretos
- Painel web em tempo real via Web Serial API

## Estrutura do repositório

```
esteira-inteligente/
├── arduino/esteira/esteira.ino   # código do Arduino
├── painel-web/                   # painel (HTML, CSS, JS)
├── docs/Artigo_Esteira.pdf       # artigo completo
└── imagens/                      # fotos do protótipo
```

## Hardware

Arduino UNO, leitor RFID RC522 + tags, sensor de cor TCS34725, 2× sensor IR de obstáculo,
servo SG90, módulo relé 1 canal, motor CC com redução, 2 LEDs com resistores de 220 Ω,
capacitor 1000 µF, capacitor cerâmico 100 nF, diodo 1N4007, fonte externa de 5 V com chave.

## Pinagem

| Módulo | Pino Arduino | Observação |
|---|---|---|
| Relé (IN) | D2 | HIGH liga o motor |
| IR de contagem | D4 | LOW = pacote detectado |
| IR de altura | D6 | LOW = pacote alto demais |
| LED vermelho (contagem) | D7 | via 220 Ω |
| Servo SG90 | D9 | PWM |
| LED verde (esteira ligada) | D10 | via 220 Ω |
| RC522 SDA / RST | D5 / D3 | alimentar em **3,3 V** |
| RC522 MOSI / MISO / SCK | D11 / D12 / D13 | SPI |
| TCS34725 SDA / SCL | A4 / A5 | I²C |

## Como usar

### 1. Arduino
1. Na Arduino IDE, instale as bibliotecas: **MFRC522**, **Adafruit TCS34725** (e a **Servo**, já inclusa).
2. Abra `arduino/esteira/esteira.ino` e envie para o Arduino UNO.
3. Ajuste os UIDs das suas tags no código (`0x23` e `0x06` são os das tags do projeto).

### 2. Painel web
1. Abra `painel-web/index.html` no **Google Chrome** ou **Microsoft Edge**.
2. Feche o Monitor Serial da Arduino IDE (a porta só aceita uma conexão).
3. Clique em **Conectar** e escolha a porta do Arduino.

## Limitações conhecidas

- Apenas o primeiro byte do UID é verificado
- Uso de `delay()` bloqueia a leitura de sensores e tags durante alertas e movimento do servo
- A classificação por cor depende da iluminação

Melhorias previstas estão descritas no artigo (seção 6).

## Documentação

Artigo completo: [`docs/Artigo_Esteira.pdf`](docs/Artigo_Esteira.pdf)

## Autores

- Maycon Soares
- Fabricio Rocha
- Gustavo Silva

Orientador: Prof. Dr. Rodrigo Cezar

## Licença

[MIT](LICENSE)

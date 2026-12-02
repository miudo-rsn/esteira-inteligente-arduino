# Esteira Transportadora Inteligente com Arduino

<p align="center">
  **Automação, classificação de pacotes e monitoramento em tempo real**
</p>

Projeto acadêmico desenvolvido para a Unidade Curricular **Sistemas de Comunicação e Redes**, do curso de Engenharia de Software do Centro Universitário de Belo Horizonte (UniBH).

O projeto consiste em uma esteira transportadora automatizada capaz de identificar e classificar pacotes por cor, verificar suas dimensões, controlar o acesso de operadores por RFID e monitorar o funcionamento por meio de um painel web.

---

## Sobre o projeto

A proposta é desenvolver um protótipo de esteira inteligente que simula processos de automação utilizados em ambientes industriais e logísticos.

O sistema integra sensores, atuadores e comunicação serial para realizar o controle da esteira e apresentar informações em uma interface web.

## Funcionalidades

- **Controle de acesso por RFID:** ativação e desativação da esteira por meio de cartões ou tags, identificando o funcionário.
- **Classificação por cor:** identificação de pacotes por meio do sensor TCS34725. Pacotes vermelhos são retirados da esteira por um servomotor.
- **Verificação de altura:** identificação de pacotes acima do limite estabelecido, interrompendo o funcionamento da esteira.
- **Monitoramento de presença:** identificação conceitual de possíveis situações de risco por meio da detecção da cor amarela.
- **Contagem automática:** registro de pacotes corretos e incorretos.
- **Painel web:** acompanhamento das informações e alertas em tempo real por comunicação serial.

## Tecnologias utilizadas

| Tecnologia | Aplicação |
|---|---|
| C++ (Arduino) | Controle dos componentes eletrônicos |
| HTML5 | Estrutura do painel web |
| CSS3 | Estilização da interface |
| JavaScript | Comunicação serial e atualização do painel |
| Web Serial API | Comunicação entre navegador e Arduino |
| Git e GitHub | Versionamento e armazenamento do projeto |

## Componentes eletrônicos

- Arduino UNO
- Leitor RFID RC522 e tags
- Sensor de cor TCS34725
- 2 sensores infravermelhos de obstáculo
- Servomotor SG90
- Módulo relé de 1 canal
- Motor DC com redução
- 2 LEDs e resistores de 220 Ω
- Capacitor eletrolítico de 1000 µF
- Capacitor cerâmico de 100 nF
- Diodo 1N4007
- Fonte externa de 5 V com chave

## Pinagem do Arduino

| Componente | Pino Arduino | Função |
|---|---|---|
| Relé | D2 | Controle do motor |
| Sensor IR de contagem | D4 | Detecção de pacotes |
| Sensor IR de altura | D6 | Detecção de pacotes altos |
| LED vermelho | D7 | Indicação de contagem |
| Servomotor SG90 | D9 | Separação de pacotes |
| LED verde | D10 | Indicação de esteira ligada |
| RFID SDA / RST | D5 / D3 | Comunicação RFID |
| RFID MOSI / MISO / SCK | D11 / D12 / D13 | Comunicação SPI |
| Sensor TCS34725 SDA / SCL | A4 / A5 | Comunicação I²C |

**Atenção:** o módulo RFID RC522 deve ser alimentado com 3,3 V.

## Estrutura do projeto

```text
esteira-inteligente-arduino/
│
├── Arduino/
│   └── esteira/
│       └── esteira.ino
│
├── painel-web/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── docs/
│   └── Artigo_Esteira.pdf
│
├── imagens/
│
├── .gitignore
└── README.md
```

## Como executar

### 1. Configuração do Arduino

1. Instale a [Arduino IDE](https://www.arduino.cc/en/software).
2. Instale as bibliotecas `MFRC522` e `Adafruit TCS34725`.
3. Abra o arquivo `Arduino/esteira/esteira.ino`.
4. Configure os UIDs das tags RFID conforme os cartões utilizados.
5. Selecione a placa Arduino UNO e a porta correspondente.
6. Envie o código para o Arduino.

### 2. Execução do painel web

1. Abra a pasta `painel-web`.
2. Execute o arquivo `index.html` no Google Chrome ou Microsoft Edge.
3. Feche o Monitor Serial da Arduino IDE.
4. Clique em **Conectar** no painel.
5. Selecione a porta serial correspondente ao Arduino.

O painel utiliza a Web Serial API para receber os dados enviados pelo Arduino e atualizar as informações de monitoramento.

## Limitações conhecidas

- A identificação RFID considera apenas o primeiro byte do UID.
- Algumas operações utilizam `delay()`, o que pode interromper temporariamente a leitura de sensores e tags.
- A classificação por cor pode sofrer interferência das condições de iluminação.
- O alerta de possível presença humana é uma demonstração conceitual baseada na identificação da cor amarela.

> **Aviso de segurança:** este projeto é exclusivamente didático. O sistema de detecção de presença não substitui sensores industriais, dispositivos de proteção ou sistemas de segurança exigidos pela NR-12.

## Documentação

O artigo completo apresenta o desenvolvimento, os componentes, a implementação e os resultados do projeto.

[Consultar artigo completo (PDF)](docs/Artigo_Esteira.pdf)

## Autor

**Fabrício Rocha Souza Neves**

**Orientador:** Prof. Dr. Rodrigo Cezar

**Instituição:** Centro Universitário de Belo Horizonte (UniBH)

**Curso:** Engenharia de Software

## Direitos autorais

Copyright (c) 2026 Fabrício Rocha Souza Neves.

Todos os direitos reservados.

Este projeto está disponibilizado publicamente apenas para visualização e consulta. Sua reprodução, distribuição, modificação ou utilização comercial não é autorizada sem permissão prévia do autor.

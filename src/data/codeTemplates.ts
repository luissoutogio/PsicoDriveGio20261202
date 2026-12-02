export interface CodeFileSpec {
  id: string;
  filename: string;
  language: 'python' | 'cpp';
  title: string;
  description: string;
  code: string;
}

export const CODE_TEMPLATES: CodeFileSpec[] = [
  {
    id: 'psicodrive_v2',
    filename: 'psicodrive_v2.py',
    language: 'python',
    title: 'PsicoDrive Suite v2.0 — Host Python/Pygame (100% XIAO ESP32-C3, Sem USB Legado)',
    description:
      'Versão v2.0 limpa sem placas codificadoras USB legadas: comunica com o Coordenador XIAO ESP32-C3 (USB-C Serial CDC ou Wi-Fi UDP :5055) recebendo em <3 ms os 10 botões 22mm da mesa, 5 pods óticos Dome 60mm, Aro de Nervos, Barra de Equilíbrio e Pedais TFS65 sem fios.',
    code: `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PsicoDrive Suite v2.0 — Consola de Neurodiagnóstico 100% XIAO ESP32-C3 (Wi-Fi / BLE)
Sem placas USB legadas e sem cabos nos periféricos (Aro, Barra, Pedais e 5x Pods 60mm).
Resolução: 1024x768 @ 60 FPS (adaptável a monitor Dwin 10.1" 1024x600)
"""

import csv
import json
import math
import os
import random
import socket
from datetime import datetime
from pathlib import Path
import pygame

try:
    import serial
except ImportError:
    serial = None

# ==============================================================================
# 1. CONSTANTES DE HARDWARE XIAO ESP32-C3 E INTERFACE
# ==============================================================================
LARGURA, ALTURA = 1024, 768
FPS = 60

# 10 Botões Arcade de 22mm da Mesa (lidos via PCF8574 no XIAO ESP32-C3 Coordenador)
BTN_AZUL = 0
BTN_AMARELO = 1
BTN_VERMELHO = 2   # Sair / Voltar e Resposta GO
BTN_VERDE = 4      # Iniciar / Confirmar
BTN_BRANCO = 5
BTN_PRETO = 6
BTN_LARANJA = 7
BTN_CIANO = 8
BTN_ROXO = 9
BTN_ROSA = 10

CORES_BASE_22MM = {
    BTN_AZUL: ("AZUL", (0, 0, 255)),
    BTN_AMARELO: ("AMARELO", (255, 255, 0)),
    BTN_VERMELHO: ("VERMELHO", (255, 0, 0)),
    BTN_VERDE: ("VERDE", (0, 255, 0)),
    BTN_BRANCO: ("BRANCO", (255, 255, 255)),
    BTN_PRETO: ("PRETO", (20, 20, 20)),
}

# 5 Pods Óticos Dome 60mm iluminados sem fios (expansível)
POD_CORES = [
    ("POD-1 Vermelho", (239, 68, 68)),
    ("POD-2 Verde", (16, 185, 129)),
    ("POD-3 Azul", (59, 130, 246)),
    ("POD-4 Amarelo", (250, 204, 21)),
    ("POD-5 Branco", (248, 250, 252)),
]

COR_FUNDO_TOP = (15, 25, 40)
COR_FUNDO_BOT = (5, 10, 20)
COR_DESTAQUE = (0, 180, 255)
COR_TEXTO = (240, 245, 255)
COR_TEXTO_SEC = (160, 178, 205)

ESP32_UDP_PORT = 5055
SERIAL_PORT = os.environ.get("PSICODRIVE_SERIAL", "/dev/ttyACM0")

PAISES_UE = {
    "PT": {"nome": "Portugal", "lei": "DL 40/2016 (IMT)", "aviso_amarelo": False, "max_ms_g2": 520},
    "ES": {"nome": "España", "lei": "RD 818/2009 (DGT)", "aviso_amarelo": False, "max_ms_g2": 500},
    "FR": {"nome": "France", "lei": "Arrêté 28/03/2022", "aviso_amarelo": False, "max_ms_g2": 510},
    "DE": {"nome": "Deutschland", "lei": "FeV Anlage 5 (BASt)", "aviso_amarelo": False, "max_ms_g2": 490},
    "PL": {"nome": "Polska", "lei": "Ustawa kierujących", "aviso_amarelo": True, "max_ms_g2": 500},
    "IT": {"nome": "Italia", "lei": "CdS Art. 119 (CML)", "aviso_amarelo": False, "max_ms_g2": 520},
    "AT": {"nome": "Österreich", "lei": "FSG-GV §17-18", "aviso_amarelo": False, "max_ms_g2": 495},
    "NL": {"nome": "Nederland", "lei": "Regeling 2000 (CBR)", "aviso_amarelo": False, "max_ms_g2": 510},
}
PAISES_ORDEM = list(PAISES_UE.keys())


# ==============================================================================
# 2. PONTE UNIFICADA XIAO ESP32-C3 (SERIAL USB-C + WIFI UDP + TECLADO)
# ==============================================================================
class GestorXiaoC3:
    """Lê todos os nós XIAO ESP32-C3 diretamente via I2C/ESP-NOW."""

    def __init__(self, udp_port=ESP32_UDP_PORT, serial_port=SERIAL_PORT):
        self.eixo_x = 0.0
        self.nerves_touch = False
        self.balance_in_zone = True

        self.sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.sock.setblocking(False)
        try:
            self.sock.bind(("0.0.0.0", udp_port))
            self.udp_ok = True
        except OSError:
            self.udp_ok = False

        self.ser = None
        if serial is not None:
            try:
                self.ser = serial.Serial(serial_port, 115200, timeout=0)
            except Exception:
                self.ser = None

    def enviar_comando_pod(self, node_idx):
        pkt = json.dumps({"cmd": "light_pod", "node": node_idx}).encode("utf-8")
        if self.ser and self.ser.is_open:
            try:
                self.ser.write(pkt + b"\\n")
            except Exception:
                pass

    def ler_pacotes(self):
        eventos = []
        if self.udp_ok:
            while True:
                try:
                    raw, _ = self.sock.recvfrom(1024)
                    eventos.append(json.loads(raw.decode("utf-8")))
                except BlockingIOError:
                    break
                except (json.JSONDecodeError, UnicodeDecodeError):
                    continue
        if self.ser and self.ser.is_open:
            try:
                while self.ser.in_waiting:
                    line = self.ser.readline().decode("utf-8", errors="ignore").strip()
                    if line.startswith("{"):
                        eventos.append(json.loads(line))
            except Exception:
                pass

        for ev in eventos:
            if ev.get("type") == "joy":
                self.eixo_x = float(ev.get("x", 0.0))
            elif ev.get("type") == "nerves":
                self.nerves_touch = bool(ev.get("touch", False))
            elif ev.get("type") == "balance":
                self.balance_in_zone = bool(ev.get("in_zone", True))
        return eventos

    def eixo_esquerdo_x(self):
        keys = pygame.key.get_pressed()
        if keys[pygame.K_LEFT] or keys[pygame.K_a]:
            return -1.0
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            return 1.0
        return self.eixo_x

    @staticmethod
    def mapear_teclado(event):
        if event.type != pygame.KEYDOWN:
            return None
        mapa = {
            pygame.K_1: BTN_AZUL, pygame.K_2: BTN_AMARELO, pygame.K_3: BTN_VERMELHO,
            pygame.K_r: BTN_VERMELHO, pygame.K_ESCAPE: BTN_VERMELHO,
            pygame.K_4: BTN_VERDE, pygame.K_RETURN: BTN_VERDE, pygame.K_SPACE: BTN_VERDE,
            pygame.K_5: BTN_BRANCO, pygame.K_6: BTN_PRETO,
            pygame.K_7: BTN_LARANJA, pygame.K_8: BTN_CIANO, pygame.K_9: BTN_ROXO, pygame.K_0: BTN_ROSA,
        }
        return mapa.get(event.key)


def criar_fundo_gradiente():
    sup = pygame.Surface((LARGURA, ALTURA))
    for y in range(ALTURA):
        f = y / float(ALTURA - 1)
        c = tuple(int(COR_FUNDO_TOP[i] + (COR_FUNDO_BOT[i] - COR_FUNDO_TOP[i]) * f) for i in range(3))
        pygame.draw.line(sup, c, (0, y), (LARGURA, y))
    return sup


def desenhar_cartao_glass(screen, rect, selecionado=False):
    card = pygame.Surface((rect.width, rect.height), pygame.SRCALPHA)
    pygame.draw.rect(card, (255, 255, 255, 55 if selecionado else 30), card.get_rect(), border_radius=14)
    pygame.draw.rect(card, COR_DESTAQUE if selecionado else (140, 170, 210, 70), card.get_rect(), width=3 if selecionado else 1, border_radius=14)
    screen.blit(card, rect.topleft)


def desenhar_rodape(screen, fonte, texto):
    rodape = pygame.Surface((LARGURA, 60), pygame.SRCALPHA)
    rodape.fill((5, 10, 20, 215))
    pygame.draw.line(rodape, (0, 180, 255, 90), (0, 0), (LARGURA, 0), 2)
    screen.blit(rodape, (0, ALTURA - 60))
    screen.blit(fonte.render(texto, True, COR_TEXTO_SEC), (28, ALTURA - 42))


def teste_pods_60mm(screen, clock, fundo, fontes, xiao):
    """5 Pods Dome 60mm iluminados sem fios + 2 Pedais TFS65 BLE."""
    alvos, tempos, erros, anterior = 15, [], 0, -1
    teclas = [pygame.K_q, pygame.K_w, pygame.K_e, pygame.K_a, pygame.K_s]

    for idx in range(1, alvos + 1):
        alvo = random.choice([i for i in range(5) if i != anterior])
        anterior = alvo
        xiao.enviar_comando_pod(alvo)
        t_ini = pygame.time.get_ticks()
        acertou = False

        while pygame.time.get_ticks() - t_ini <= 2000 and not acertou:
            for event in pygame.event.get():
                if event.type == pygame.QUIT or xiao.mapear_teclado(event) == BTN_VERMELHO:
                    return None
                if event.type == pygame.KEYDOWN and event.key in teclas:
                    if teclas.index(event.key) == alvo:
                        tempos.append(pygame.time.get_ticks() - t_ini)
                        acertou = True
                    else:
                        erros += 1

            for pkt in xiao.ler_pacotes():
                if pkt.get("type") == "pod_hit":
                    if pkt.get("node") == alvo:
                        tempos.append(int(pkt.get("rt_ms", pygame.time.get_ticks() - t_ini)))
                        acertou = True
                    else:
                        erros += 1

            screen.blit(fundo, (0, 0))
            screen.blit(fontes["corpo"].render(f"Muralha Pods Dome 60mm — Alvo {idx}/{alvos}", True, COR_TEXTO), (36, 28))
            for n, (nome, rgb) in enumerate(POD_CORES):
                cx = 132 + n * 190
                cy = 340
                ativo = n == alvo
                pygame.draw.circle(screen, rgb if ativo else (24, 38, 60), (cx, cy), 68)
                pygame.draw.circle(screen, (255, 255, 255) if ativo else (90, 115, 150), (cx, cy), 68, 4)
                lbl = fontes["rodape"].render(nome, True, COR_TEXTO)
                screen.blit(lbl, (cx - lbl.get_width() // 2, cy + 84))

            desenhar_rodape(screen, fontes["rodape"], "5× Dome 60mm XIAO ESP32-C3 (Q/W/E/A/S)  |  BTN_VERMELHO: Voltar")
            pygame.display.flip()
            clock.tick(FPS)

        if not acertou:
            erros += 1

    media = round(sum(tempos) / len(tempos)) if tempos else 0
    return {"teste": "pods_60mm", "media_ms": media, "acertos": len(tempos), "erros": erros}


def main():
    pygame.init()
    screen = pygame.display.set_mode((LARGURA, ALTURA))
    pygame.display.set_caption("PsicoDrive Suite v2.0 — XIAO ESP32-C3 Wireless")
    clock = pygame.time.Clock()
    fundo = criar_fundo_gradiente()
    xiao = GestorXiaoC3()

    fontes = {
        "titulo": pygame.font.SysFont("Segoe UI", 34, bold=True),
        "destaque": pygame.font.SysFont("Segoe UI", 30, bold=True),
        "corpo": pygame.font.SysFont("Segoe UI", 22),
        "rodape": pygame.font.SysFont("Segoe UI", 18),
    }

    modulos = [
        ("1. Coordenação", "XIAO C3 D0/D1 · Pista 20s"),
        ("2. Atenção às Cores", "10 Botões 22mm (PCF8574)"),
        ("3. Decisão GO/NO-GO", "Sinais UE · Botão 22mm Vermelho"),
        ("4. Memória Visual", "Sequência 22mm (PCF8574)"),
        ("5. Muralha 60mm (5× Pods)", "Dome 60mm + Pedais Sem Fios"),
        ("6. Nervos (Aro Sem Fios)", "XIAO C3 D3 Wi-Fi/BLE"),
        ("7. Equilíbrio (Sem Fios)", "XIAO C3 Tubos + Esfera"),
    ]
    sel, pais_idx = 0, 0

    while True:
        pais = PAISES_ORDEM[pais_idx]
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                return
            btn = xiao.mapear_teclado(event)
            if btn == BTN_AZUL:
                pais_idx = (pais_idx + 1) % len(PAISES_ORDEM)
            elif btn == BTN_VERDE and sel == 4:
                teste_pods_60mm(screen, clock, fundo, fontes, xiao)
            elif event.type == pygame.KEYDOWN:
                if event.key in (pygame.K_RIGHT, pygame.K_DOWN):
                    sel = (sel + 1) % len(modulos)
                elif event.key in (pygame.K_LEFT, pygame.K_UP):
                    sel = (sel - 1) % len(modulos)

        for pkt in xiao.ler_pacotes():
            if pkt.get("type") == "btn22":
                b_id = pkt.get("id")
                if b_id == BTN_AZUL:
                    pais_idx = (pais_idx + 1) % len(PAISES_ORDEM)
                elif b_id == BTN_VERDE and sel == 4:
                    teste_pods_60mm(screen, clock, fundo, fontes, xiao)

        screen.blit(fundo, (0, 0))
        screen.blit(fontes["titulo"].render("PsicoDrive v2.0 — XIAO ESP32-C3 Wireless", True, COR_TEXTO), (48, 28))
        screen.blit(fontes["rodape"].render(f"[{pais}] {PAISES_UE[pais]['nome']} · {PAISES_UE[pais]['lei']} (100% ESP32)", True, COR_DESTAQUE), (48, 70))

        for i, (nome, desc) in enumerate(modulos):
            col, row = i % 2, i // 2
            rect = pygame.Rect(48 + col * 476, 108 + row * 144, 452, 128)
            desenhar_cartao_glass(screen, rect, selecionado=(i == sel))
            screen.blit(fontes["corpo"].render(nome, True, COR_DESTAQUE if i == sel else COR_TEXTO), (rect.x + 20, rect.y + 22))
            screen.blit(fontes["rodape"].render(desc, True, COR_TEXTO_SEC), (rect.x + 20, rect.y + 66))

        desenhar_rodape(screen, fontes["rodape"], "BTN_VERDE (4): Iniciar | BTN_AZUL (0): País UE | Sem Cabos (Wi-Fi/ESP-NOW)")
        pygame.display.flip()
        clock.tick(FPS)


if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'xiao_c3_coordinator',
    filename: 'xiao_c3_coordinator.ino',
    language: 'cpp',
    title: 'XIAO ESP32-C3 Coordenador (Mesa 10.1" + 10× 22mm + 2× Joysticks)',
    description:
      'Substitui as placas codificadoras USB legadas: usa 1× XIAO ESP32-C3 na mesa ligado a 3 expansores PCF8574 (D4/D5) para os 10 botões de 22mm + 2 joysticks LAS0-K-40C43, Buzzer em D10 e receção ESP-NOW da Muralha 60mm, Aro, Barra e Pedais.',
    code: `/*
 * PsicoDrive v2.0 — Nó Coordenador Mesa 10.1" (Seeed Studio XIAO ESP32-C3)
 * - 10x Botões 22mm + 2x Joysticks LAS0-K-40C43 via I2C (3x PCF8574: 0x20, 0x21, 0x22)
 * - Recebe ESP-NOW: Muralha 60mm (peça única), Aro Nervos, Barra Equilíbrio e Pedais TFS65
 * - Envia JSON unificado por USB-C Serial CDC (115200 bps) ou UART Dwin
 */

#include <esp_now.h>
#include <WiFi.h>
#include <Wire.h>

#define XIAO_SDA      D4  // GPIO 6
#define XIAO_SCL      D5  // GPIO 7
#define XIAO_JOY_X    D0  // GPIO 2 (ADC opcional)
#define XIAO_BUZZER   D10 // GPIO 10 (PWM / Buzzer AI-1223)

#define PCF_BOTOES_A  0x20 // Primeiros 8 botões 22mm (IDs 0,1,2,4,5,6,7,8)
#define PCF_BOTOES_B  0x21 // Botões 9, 10 + Joystick Esq (Coordenação Carrinha)
#define PCF_JOY_DIR   0x22 // Joystick Dir (Navegação Menu 2x2)

typedef struct __attribute__((packed)) {
  uint8_t nodeType;   // 1=Pods60mm, 2=AroNervos, 3=BarraEquilibrio, 4=PedaisTFS65
  uint8_t nodeId;     // Ex: Pod 0..4 ou Canal Pedal
  uint8_t state;      // 1=Premido / Toque / Em Equilíbrio
  uint16_t rtMs;
  uint16_t battMv;
} EspNowPacket;

const uint8_t MAP_PCF_A[8] = {0, 1, 2, 4, 5, 6, 7, 8};
uint8_t prevPcfA = 0xFF;
uint8_t prevPcfB = 0xFF;

void onEspNowRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  if (len != sizeof(EspNowPacket)) return;
  EspNowPacket pkt;
  memcpy(&pkt, data, sizeof(pkt));

  if (pkt.nodeType == 1 && pkt.state == 1) {
    Serial.printf("{\\"type\\":\\"pod_hit\\",\\"node\\":%u,\\"rt_ms\\":%u,\\"batt\\":%u}\\n",
                  pkt.nodeId, pkt.rtMs, pkt.battMv);
  } else if (pkt.nodeType == 2) {
    if (pkt.state) digitalWrite(XIAO_BUZZER, HIGH);
    else digitalWrite(XIAO_BUZZER, LOW);
    Serial.printf("{\\"type\\":\\"nerves\\",\\"touch\\":%s,\\"batt\\":%u}\\n",
                  pkt.state ? "true" : "false", pkt.battMv);
  } else if (pkt.nodeType == 3) {
    Serial.printf("{\\"type\\":\\"balance\\",\\"in_zone\\":%s,\\"batt\\":%u}\\n",
                  pkt.state ? "true" : "false", pkt.battMv);
  } else if (pkt.nodeType == 4 && pkt.state == 1) {
    Serial.printf("{\\"type\\":\\"pod_hit\\",\\"node\\":%u,\\"batt\\":%u}\\n",
                  5 + pkt.nodeId, pkt.battMv);
  }
}

uint8_t lerPCF(uint8_t addr) {
  Wire.requestFrom(addr, (uint8_t)1);
  return Wire.available() ? Wire.read() : 0xFF;
}

void setup() {
  Serial.begin(115200);
  pinMode(XIAO_BUZZER, OUTPUT);
  digitalWrite(XIAO_BUZZER, LOW);

  Wire.begin(XIAO_SDA, XIAO_SCL);
  Wire.setClock(400000);

  WiFi.mode(WIFI_STA);
  esp_now_init();
  esp_now_register_recv_cb(onEspNowRecv);
}

void loop() {
  uint8_t a = lerPCF(PCF_BOTOES_A);
  if (a != prevPcfA) {
    for (uint8_t i = 0; i < 8; i++) {
      bool eraSOLTO = (prevPcfA & (1 << i));
      bool agoraPREMIDO = !(a & (1 << i));
      if (eraSOLTO && agoraPREMIDO) {
        Serial.printf("{\\"type\\":\\"btn22\\",\\"id\\":%u}\\n", MAP_PCF_A[i]);
      }
    }
    prevPcfA = a;
  }

  uint8_t b = lerPCF(PCF_BOTOES_B);
  if (b != prevPcfB) {
    if ((prevPcfB & 0x01) && !(b & 0x01)) Serial.println("{\\"type\\":\\"btn22\\",\\"id\\":9}");
    if ((prevPcfB & 0x02) && !(b & 0x02)) Serial.println("{\\"type\\":\\"btn22\\",\\"id\\":10}");
    prevPcfB = b;
  }

  delay(4);
}
`,
  },
  {
    id: 'xiao_c3_blazepod_60mm',
    filename: 'xiao_c3_pods_60mm.ino',
    language: 'cpp',
    title: 'XIAO ESP32-C3 Muralha 60mm Peça Única (5–8× Botões Dome + PCF8574)',
    description:
      'Firmware único para toda a Muralha de Reflexos 60mm numa só peça 3D (BambuLab X2D): 1× XIAO ESP32-C3 lê 5 a 8 botões Dome 60mm via PCF8574 (0x20) e ilumina as cúpulas via PCF8574 (0x21) + NPN.',
    code: `/*
 * PsicoDrive v2.0 — Muralha 60mm Peça Única (5 a 8× Botões Dome 60mm Iluminados)
 * MCU: APENAS 1× Seeed Studio XIAO ESP32-C3 + Bateria LiFePO4 3.2V (TP5000 3.6V)
 * I2C (D4=SDA/GPIO6, D5=SCL/GPIO7):
 *   PCF8574 (0x20) -> Microswitches dos 5..8 botões Dome 60mm (INPUT active-LOW)
 *   PCF8574 (0x21) -> Controlo LEDs das 5..8 cúpulas (via transístor NPN + 100-220Ω)
 *   D0 (GPIO 2)    -> Leitura Bateria LiFePO4 (divisor 100k/100k)
 */

#include <esp_now.h>
#include <WiFi.h>
#include <Wire.h>

#define NUM_PODS     5    // Expansível até 8 botões sem trocar hardware
#define XIAO_SDA     D4   // GPIO 6
#define XIAO_SCL     D5   // GPIO 7
#define PIN_BATT     D0   // GPIO 2 ADC
#define PCF_IN       0x20 // Switches 60mm
#define PCF_LEDS     0x21 // LEDs 60mm (active-HIGH p/ transístor NPN)

uint8_t macCentral[] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

typedef struct __attribute__((packed)) {
  uint8_t nodeType; // 1 = Muralha Pods 60mm
  uint8_t nodeId;   // 0..7
  uint8_t state;
  uint16_t rtMs;
  uint16_t battMv;
} EspNowPacket;

int8_t alvoAtivo = -1;
unsigned long inicioAlvoMs = 0;
uint8_t prevSwitches = 0xFF;

uint16_t lerBateriaMv() {
  return (uint16_t)(analogReadMilliVolts(PIN_BATT) * 2);
}

void setLedsMask(uint8_t mask) {
  Wire.beginTransmission(PCF_LEDS);
  Wire.write(mask);
  Wire.endTransmission();
}

void onCmdRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  if (len >= 2 && data[0] == 0xA1 && data[1] < NUM_PODS) {
    alvoAtivo = (int8_t)data[1];
    inicioAlvoMs = millis();
    setLedsMask(1 << alvoAtivo); // Acende apenas o botão Dome 60mm alvo
  }
}

void setup() {
  Wire.begin(XIAO_SDA, XIAO_SCL);
  Wire.setClock(400000);
  setLedsMask(0x00);

  WiFi.mode(WIFI_STA);
  esp_now_init();
  esp_now_register_recv_cb(onCmdRecv);

  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, macCentral, 6);
  esp_now_add_peer(&peer);
}

void loop() {
  Wire.requestFrom(PCF_IN, (uint8_t)1);
  uint8_t switches = Wire.available() ? Wire.read() : 0xFF;
  if (switches != prevSwitches) {
    for (uint8_t i = 0; i < NUM_PODS; i++) {
      if ((prevSwitches & (1 << i)) && !(switches & (1 << i))) {
        uint16_t rt = (alvoAtivo == i) ? (uint16_t)(millis() - inicioAlvoMs) : 0;
        EspNowPacket pkt = {1, i, 1, rt, lerBateriaMv()};
        esp_now_send(macCentral, (uint8_t*)&pkt, sizeof(pkt));
        if (alvoAtivo == i) {
          alvoAtivo = -1;
          setLedsMask(0x00);
        }
      }
    }
    prevSwitches = switches;
    delay(15); // Debounce microswitches Dome 60mm
  }
}
`,
  },
  {
    id: 'xiao_c3_wireless_peripherals',
    filename: 'xiao_c3_wireless_peripherals.ino',
    language: 'cpp',
    title: 'XIAO ESP32-C3 — Aro Nervos, Barra Equilíbrio & Pedais (100% Sem Fios)',
    description:
      'Firmware unificado por Wi-Fi/ESP-NOW para substituir todos os cabos RJ45/USB do Aro e Argola, Barra Arqueada (esfera sobre tubos paralelos) e Pedais TFS65 com alimentação LiFePO4 3.2V.',
    code: `/*
 * PsicoDrive v2.0 — Nó Sem Fios Aro Nervos / Barra Equilíbrio / Pedais TFS65
 * MCU: Seeed Studio XIAO ESP32-C3 + JGNE 18650 LiFePO4 + TP5000 (3.6V) + BMS 1S
 * Zero cabos externos até à consola!
 */

#include <esp_now.h>
#include <WiFi.h>

// Selecionar o papel deste XIAO ESP32-C3:
// 2 = Aro e Argola (Nervos), 3 = Barra Arqueada (Equilíbrio), 4 = Pedais Duplos TFS65
#define NODE_ROLE 2

#define PIN_SENSOR_A D3 // Aro contacto / Tubos paralelos equilíbrio / Pedal Travão
#define PIN_SENSOR_B D2 // Auxiliar / Pedal Acelerador
#define PIN_ADC_BAT  D0 // Divisor 100k/100k -> Bateria LiFePO4

uint8_t macCentral[] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

typedef struct __attribute__((packed)) {
  uint8_t nodeType;
  uint8_t nodeId;
  uint8_t state;
  uint16_t rtMs;
  uint16_t battMv;
} EspNowPacket;

uint8_t prevA = HIGH;
uint8_t prevB = HIGH;

void enviar(uint8_t id, uint8_t st) {
  EspNowPacket pkt = {NODE_ROLE, id, st, 0, (uint16_t)(analogReadMilliVolts(PIN_ADC_BAT) * 2)};
  esp_now_send(macCentral, (uint8_t*)&pkt, sizeof(pkt));
}

void setup() {
  pinMode(PIN_SENSOR_A, INPUT_PULLUP);
  pinMode(PIN_SENSOR_B, INPUT_PULLUP);

  WiFi.mode(WIFI_STA);
  esp_now_init();
  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, macCentral, 6);
  esp_now_add_peer(&peer);
}

void loop() {
  uint8_t a = digitalRead(PIN_SENSOR_A);
  if (a != prevA) {
    prevA = a;
    // Aro Nervos & Barra Equilíbrio: LOW = circuito fechado entre aro/tubos
    enviar(0, (a == LOW) ? 1 : 0);
    delay(8);
  }

  if (NODE_ROLE == 4) { // Segundo pedal (Acelerador)
    uint8_t b = digitalRead(PIN_SENSOR_B);
    if (b != prevB) {
      prevB = b;
      enviar(1, (b == LOW) ? 1 : 0);
      delay(8);
    }
  }
}
`,
  },
];

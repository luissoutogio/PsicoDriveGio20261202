import type { CountryCode } from './euCompliance';

import type { TestId } from '../utils/diagnostics';

export interface ModuleTextSpec {
  title: string;
  spec: string;
  desc: string;
}

export const EXTENDED_MODULES_PT: Record<
  Exclude<
    TestId,
    'coordination' | 'attention' | 'decision' | 'memory' | 'f1_reflex' | 'nerves' | 'balance'
  >,
  ModuleTextSpec
> = {
  destination_loc: {
    title: 'Localização de Destinos',
    spec: '6 rotas · Bússola & Grelha Urbana · Orientação Espacial',
    desc: 'Orientação geográfica em mapa de quarteirões e identificação rápida do destino final a partir de instruções direcionais.',
  },
  multitask: {
    title: 'Capacidade Multi-Tarefa',
    spec: '30s · Seguimento + Estímulo Periférico + Travagem',
    desc: 'Avaliação simultânea de rastreio contínuo da faixa, classificação periférica e resposta a alertas de travagem.',
  },
  comparison_diff: {
    title: 'Comparação / Diferenças',
    spec: '2 Modos · Painéis Telemetria & Simetria 8 Eixos',
    desc: 'Deteção de discrepâncias subtis em painéis de instrumentos e mosaicos geométricos radiais de 8 eixos sem viés linguístico.',
  },
  zba_anticipation: {
    title: 'Antecipação Tempo-Movimento (Oclusão)',
    spec: '8 ensaios · Oclusão de Trajetória · Erro em ms',
    desc: 'Estimativa temporal do instante exato de chegada de um alvo em movimento após desaparecer numa zona oculta.',
  },
  obstacle_check: {
    title: 'Verificação Situação Desempedida',
    spec: '8 cenários · Inspeção Obrigatória de Origens',
    desc: 'Controlo de segurança que exige verificar espelhos e ângulos de origem dos obstáculos antes de ordenar o avanço.',
  },
  sequential_logic: {
    title: 'Encaixe de Figura (Lógica Sequencial)',
    spec: '6 matrizes · Rotação, Entalhe & Paridade',
    desc: 'Dedução lógica sequencial com encaixe geométrico progressivo para avaliação de raciocínio abstrato.',
  },
  train_driver: {
    title: 'Perceção para Maquinistas (Ferrovia)',
    spec: '8 cenários · Sinais Ferroviários + ETCS + SIFA',
    desc: 'Reconhecimento de aspetos ferroviários, restrições de velocidade e vigilância periódica Homem-Morto em cabine.',
  },
  b5ps_personality: {
    title: 'Inventário Ocupacional 5 Fatores (Big Five)',
    spec: '15 situações · Cinco Grandes Fatores Ocupacionais',
    desc: 'Avaliação da personalidade em situações rodoviárias, de segurança e laborais segundo os cinco grandes fatores.',
  },
  labyrinth: {
    title: 'Teste de Labirinto (Entrada / Saída)',
    spec: '3 labirintos · Caminho Ótimo BFS · Colisões',
    desc: 'Descoberta de saída em labirinto progressivo medindo planeamento espacial, colisões e eficiência de percurso.',
  },
  poker_dice: {
    title: 'Concentração & Lógica (Dados / Chouma / 3-Bits)',
    spec: '2 Modos · Dados Geométricos & Contagem Chouma / Binário',
    desc: 'Concentração seletiva e dedução sequencial com dados geométricos (▲●■◆), subitização Chouma (base-5) e lógica posicional de 3 bits.',
  },
  work_cognitive: {
    title: 'Competência Cognitiva Operacional (Regras)',
    spec: '8 ordens · Alternância Dinâmica de Regras',
    desc: 'Classificação rápida de despachos operacionais com mudança de critérios (ADR, turnos e limites de carga).',
  },
  cogbat_planning: {
    title: 'Planeamento Executivo (Torre 3 Hastes)',
    spec: '5 níveis · Torre 3 Hastes · Latência Inicial',
    desc: 'Planeamento executivo multi-passo medindo tempo de reflexão antes da 1.ª jogada e excesso de movimentos.',
  },
  vigilance_monotony: {
    title: 'Atenção Concentrada & Monotonia',
    spec: '2 Modos · Vigilância Sinal Raro & Cancelamento CSC',
    desc: 'Avalia resistência à monotonia/fadiga (deteção de eventos raros) e atenção concentrada seletiva (grelha geométrica CSC).',
  },
  addiction_risk_igt: {
    title: 'Risco & Impulsividade (4 Conjuntos / Temporal)',
    spec: '2 Modos · Conjuntos Probabilísticos & Desconto Temporal',
    desc: 'Diagnóstico e seguimento clínico medindo tomada de risco em conjuntos probabilísticos e preferência por recompensa imediata.',
  },
  clinical_stroop_sst: {
    title: 'Conflito Cromático & Sinal Paragem (SSRT)',
    spec: '11 Perfis Aditivos (Lícitas, Ilícitas & Ecrãs) + SSRT',
    desc: 'Mede interferência cor-palavra, viés de craving (álcool, tabaco, medicamentos, drogas, ecrãs, redes, compras, jogo) e inibição motora (SSRT).',
  },
  vocational_aptitude: {
    title: 'Orientação Vocacional (6 Eixos) & Potencial',
    spec: '2 Modos · Perfil 6 Eixos Ocupacionais & Aptidão Jovens',
    desc: 'Aferição do potencial profissional para pré-universitários e candidatos multissetoriais com raciocínio numérico, verbal e espacial.',
  },
  mot_ufov: {
    title: 'Rastreio Dinâmico MOT & Campo Visual (CVF)',
    spec: '2 Modos · Rastreio Múltiplo & Campo Visual Funcional',
    desc: 'Capacidade de atenção dividida em múltiplos alvos móveis e amplitude funcional periférica para alta competição e clínica.',
  },
  digital_compulsion: {
    title: 'Compulsão Digital, Ecrãs & Reversão',
    spec: '2 Modos · Sequestro Notificações & Reversão de Hábito',
    desc: 'Avalia dependência juvenil aos ecrãs, redes sociais, videojogos, compras online e perseveração em condutas compulsivas repetitivas.',
  },
};

export interface UiTranslations {
  navConsole: string;
  navHardware: string;
  navCode: string;
  navLegislation: string;
  navResults: string;
  exportCsv: string;
  consoleHeading: string;
  startTest: string;
  select: string;
  selected: string;
  returnMenu: string;
  abort: string;
  soundActive: string;
  soundMuted: string;
  footerNavHint: string;
  resultTitle: string;
  repeatTest: string;
  precisionLabel: string;
  modules: {
    coordination: ModuleTextSpec;
    attention: ModuleTextSpec;
    decision: ModuleTextSpec;
    memory: ModuleTextSpec;
    f1_reflex: ModuleTextSpec;
    nerves: ModuleTextSpec;
    balance: ModuleTextSpec;
  };
}

const PT_TRANSLATIONS: UiTranslations = {
  navConsole: 'Consola de Testes',
  navHardware: 'Hardware & Ligações',
  navCode: 'Código & Firmware',
  navLegislation: 'Legislação UE',
  navResults: 'Resultados',
  exportCsv: 'Exportar CSV',
  consoleHeading: 'Neurodiagnóstico Psicomotor · Estação 10.1" ESP32',
  startTest: 'Iniciar Teste',
  select: 'Selecionar',
  selected: 'Selecionado',
  returnMenu: 'Regressar ao Menu (BTN_VERMELHO)',
  abort: 'Abortar (BTN_VERMELHO)',
  soundActive: 'Buzzer 2.3kHz: Ativo',
  soundMuted: 'Buzzer 2.3kHz: Mudo',
  footerNavHint: 'Joystick Dir (Axis 0/1) ou Setas para navegar · BTN_VERDE (Enter) para iniciar',
  resultTitle: 'Relatório Final do Módulo',
  repeatTest: 'Repetir Teste',
  precisionLabel: 'Taxa de Precisão',
  modules: {
    coordination: {
      title: 'Coordenação (Carrinha)',
      spec: '20s · Passo 8 px · Joystick XIAO ESP32-C3',
      desc: 'Controlo lateral bimanual sobre pista sinusoidal oscilante direta no controlador ESP32.',
    },
    attention: {
      title: 'Atenção / Reação às Cores',
      spec: '10 tentativas · Botões 22mm (6 ou 10 cores)',
      desc: 'Discriminação cromática rápida nos botões de 22mm da mesa via XIAO ESP32-C3 + PCF8574.',
    },
    decision: {
      title: 'Decisão (Sinais GO / NO-GO)',
      spec: '10 sinais · 70% GO / 30% NO-GO · 1500 ms',
      desc: 'Inibição e resposta motora com botão 22mm Vermelho perante sinalização do Código da Estrada local.',
    },
    memory: {
      title: 'Memória Visual (Cores / Objetos)',
      spec: 'Sequência 22mm OU Objetos numa Imagem',
      desc: 'Alterna entre sequência cromática (6/10 botões 22mm) e memorização visual de objetos presentes numa cena.',
    },
    f1_reflex: {
      title: 'Muralha de Reflexos 60mm (5× Pods Óticos)',
      spec: '5× Botões Dome 60mm Iluminados + Pedais BLE · XIAO C3',
      desc: '5 pods óticos autónomos com botões dome de 60mm sem fios e pedais Wi-Fi/BLE.',
    },
    nerves: {
      title: 'Teste de Nervos (Aro e Argola)',
      spec: '100% Sem Fios · XIAO ESP32-C3 Wi-Fi/BLE',
      desc: 'Guiamento preciso da argola ao longo do aro sem cabos externos até à estação.',
    },
    balance: {
      title: 'Teste de Equilíbrio (Barra e Esfera)',
      spec: '100% Sem Fios · Tubos Paralelos · Eficiência %',
      desc: 'Controlo bimanual livre de cabos com telemetria XIAO ESP32-C3 via ESP-NOW/BLE.',
    },
  },
};

export const UI_TRANSLATIONS: Record<CountryCode, UiTranslations> = {
  PT: PT_TRANSLATIONS,
  ES: {
    navConsole: 'Consola de Pruebas',
    navHardware: 'Hardware y Conexiones',
    navCode: 'Código y Firmware',
    navLegislation: 'Legislación UE',
    navResults: 'Resultados',
    exportCsv: 'Exportar CSV',
    consoleHeading: 'Neurodiagnóstico Psicomotor · Estación 10.1" ESP32',
    startTest: 'Iniciar Prueba',
    select: 'Seleccionar',
    selected: 'Seleccionado',
    returnMenu: 'Volver al Menú (BTN_VERMELHO)',
    abort: 'Cancelar (BTN_VERMELHO)',
    soundActive: 'Zumbador 2.3kHz: Activo',
    soundMuted: 'Zumbador 2.3kHz: Silencio',
    footerNavHint: 'Joystick Der (Eje 0/1) o Flechas para navegar · BTN_VERDE (Enter) para iniciar',
    resultTitle: 'Informe Final del Módulo',
    repeatTest: 'Repetir Prueba',
    precisionLabel: 'Tasa de Precisión',
    modules: {
      coordination: {
        title: 'Coordinación Bimanual',
        spec: '20s · Paso 8 px sin inercia · Alpha 150',
        desc: 'Control lateral bimanual sobre carril sinusoidal oscilante conforme a protocolo CRC.',
      },
      attention: {
        title: 'Atención / Reacción a Colores',
        spec: '10 ensayos · Círculo 140 px · 6 colores',
        desc: 'Discriminación cromática rápida entre Azul, Amarillo, Rojo, Verde, Blanco y Negro.',
      },
      decision: {
        title: 'Decisión (Señales GO / NO-GO)',
        spec: '10 señales · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Inhibición y respuesta motora con botón rojo ante señalización del Reglamento DGT.',
      },
      memory: {
        title: 'Memoria Visual (Slot 3)',
        spec: 'Secuencia 3 a 7 pasos · 6 botones',
        desc: 'Reproducción secuencial de patrones luminosos para memoria de trabajo.',
      },
      f1_reflex: {
        title: 'Muralha de Reflejos (Pods 60 mm)',
        spec: 'PCF8574 I2C + Pedales TFS65 · ESP32 v2.0',
        desc: 'Matriz reactiva de 5–6 pulsadores iluminados (60 mm) con pedales de freno y acelerador.',
      },
      nerves: {
        title: 'Test de Nervios (Aro y Anilla)',
        spec: 'Recorrido sinuoso · Contacto eléctrico ESP32',
        desc: 'Guiado de precisión de la anilla metálica a lo largo del aro sin tocar el conductor.',
      },
      balance: {
        title: 'Test de Equilibrio (Barra y Esfera)',
        spec: '2 tubos paralelos · Tiempo en equilibrio · Eficiencia %',
        desc: 'Control bimanual de inclinación para estabilizar la esfera metálica sobre los carriles.',
      },
    },
  },
  FR: {
    navConsole: 'Console de Tests',
    navHardware: 'Matériel & Câblage',
    navCode: 'Code & Firmware',
    navLegislation: 'Législation UE',
    navResults: 'Résultats',
    exportCsv: 'Exporter CSV',
    consoleHeading: 'Neurodiagnostic Psychomoteur · Station 10.1" ESP32',
    startTest: 'Démarrer le Test',
    select: 'Sélectionner',
    selected: 'Sélectionné',
    returnMenu: 'Retour au Menu (BTN_VERMELHO)',
    abort: 'Annuler (BTN_VERMELHO)',
    soundActive: 'Buzzer 2.3kHz : Actif',
    soundMuted: 'Buzzer 2.3kHz : Muet',
    footerNavHint: 'Joystick Droit (Axe 0/1) ou Flèches pour naviguer · BTN_VERDE (Entrée) pour lancer',
    resultTitle: 'Rapport Final du Module',
    repeatTest: 'Répéter le Test',
    precisionLabel: 'Précision Globale',
    modules: {
      coordination: {
        title: 'Coordination Bimanuelle',
        spec: '20s · Pas 8 px sans inertie · Alpha 150',
        desc: 'Contrôle latéral bimanuel sur voie sinusoïdale oscillante (px = L/2 + sin(t·1.6)·240).',
      },
      attention: {
        title: 'Attention / Réaction Couleurs',
        spec: '10 essais · Cercle 140 px · 6 couleurs',
        desc: 'Discrimination chromatique rapide entre Bleu, Jaune, Rouge, Vert, Blanc et Noir.',
      },
      decision: {
        title: 'Décision (Panneaux GO / NO-GO)',
        spec: '10 panneaux · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Inhibition et réponse motrice face aux panneaux du Code de la Route français.',
      },
      memory: {
        title: 'Mémoire Visuelle (Slot 3)',
        spec: 'Séquence 3 à 7 pas · 6 boutons',
        desc: 'Reproduction séquentielle de motifs lumineux pour la mémoire de travail.',
      },
      f1_reflex: {
        title: 'Mur de Réflexes (Pods 60 mm)',
        spec: 'PCF8574 I2C + Pédales TFS65 · ESP32 v2.0',
        desc: 'Matrice de 5–6 interrupteurs lumineux (60 mm) couplée aux pédales frein/accélérateur.',
      },
      nerves: {
        title: 'Test de Stabilité (Fil & Anneau)',
        spec: 'Parcours sinueux · Détection contact ESP32',
        desc: 'Guidage précis de l’anneau métallique le long du fil conducteur sans contact.',
      },
      balance: {
        title: 'Test d’Équilibre (Barre & Bille)',
        spec: '2 rails parallèles · Temps d’équilibre · Efficacité %',
        desc: 'Contrôle bimanuel d’inclinaison pour maintenir la bille d’acier en équilibre.',
      },
    },
  },
  DE: {
    navConsole: 'Testkonsole',
    navHardware: 'Hardware & Schaltplan',
    navCode: 'Code & Firmware',
    navLegislation: 'EU-Recht & Normen',
    navResults: 'Ergebnisse',
    exportCsv: 'CSV Exportieren',
    consoleHeading: 'Psychomotorische Neurodiagnostik · 10.1" ESP32 Station',
    startTest: 'Test Starten',
    select: 'Auswählen',
    selected: 'Ausgewählt',
    returnMenu: 'Zurück zum Menü (BTN_VERMELHO)',
    abort: 'Abbrechen (BTN_VERMELHO)',
    soundActive: 'Summer 2.3kHz: Aktiv',
    soundMuted: 'Summer 2.3kHz: Stumm',
    footerNavHint: 'Rechter Joystick / Pfeiltasten zur Navigation · BTN_VERDE (Enter) zum Starten',
    resultTitle: 'Abschlussbericht des Moduls',
    repeatTest: 'Test Wiederholen',
    precisionLabel: 'Genauigkeit',
    modules: {
      coordination: {
        title: 'Bimanuelle Koordination',
        spec: '20s · 8 px Schritt ohne Trägheit · Alpha 150',
        desc: 'Seitliche Spurführung auf sinusförmiger Bahn (px = B/2 + sin(t·1.6)·240).',
      },
      attention: {
        title: 'Aufmerksamkeit / Farbreaktion',
        spec: '10 Durchgänge · Kreis 140 px · 6 Farben',
        desc: 'Schnelle Farbunterscheidung: Blau, Gelb, Rot, Grün, Weiß und Schwarz.',
      },
      decision: {
        title: 'Entscheidung (StVO GO / NO-GO)',
        spec: '10 Zeichen · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Reaktions- und Hemmungstest mit deutschen StVO-Verkehrszeichen.',
      },
      memory: {
        title: 'Visuelles Gedächtnis (Slot 3)',
        spec: 'Sequenz 3–7 Schritte · 6 Tasten',
        desc: 'Sequentielle Wiedergabe von Lichtsignalen zur Prüfung des Arbeitsgedächtnisses.',
      },
      f1_reflex: {
        title: 'Reaktionswand (60-mm-Taster)',
        spec: 'PCF8574 I2C + TFS65 Pedale · ESP32 v2.0',
        desc: '5–6 beleuchtete 60-mm-Taster kombiniert mit Doppelpedalen.',
      },
      nerves: {
        title: 'Tremor- / Drahtschleifentest',
        spec: 'Metallschleife · ESP32 Kontakterkennung',
        desc: 'Präzises Führen des Rings entlang des gebogenen Aluminiumdrahts ohne Berührung.',
      },
      balance: {
        title: 'Gleichgewichtstest (Schiene & Kugel)',
        spec: 'Doppelschiene · Balancezeit · Effizienz %',
        desc: 'Bimanuelle Neigungssteuerung zur Stabilisierung der Stahlkugel auf der Schiene.',
      },
    },
  },
  PL: {
    navConsole: 'Konsola Testów',
    navHardware: 'Sprzęt i Połączenia',
    navCode: 'Kod i Firmware',
    navLegislation: 'Prawo UE / PL',
    navResults: 'Wyniki',
    exportCsv: 'Eksportuj CSV',
    consoleHeading: 'Neurodiagnostyka Psychomotoryczna · Stacja 10.1" ESP32',
    startTest: 'Rozpocznij Test',
    select: 'Wybierz',
    selected: 'Wybrano',
    returnMenu: 'Powrót do Menu (BTN_VERMELHO)',
    abort: 'Przerwij (BTN_VERMELHO)',
    soundActive: 'Brzęczyk 2.3kHz: Aktywny',
    soundMuted: 'Brzęczyk 2.3kHz: Wyciszony',
    footerNavHint: 'Prawy Joystick / Strzałki: wybór · BTN_VERDE (Enter): start',
    resultTitle: 'Raport Końcowy Modułu',
    repeatTest: 'Powtórz Test',
    precisionLabel: 'Precyzja',
    modules: {
      coordination: {
        title: 'Koordynacja Wzrokowo-Ruchowa',
        spec: '20s · Krok 8 px bez bezwładności · Alpha 150',
        desc: 'Prowadzenie pojazdu po sinusoidalnym torze (px = S/2 + sin(t·1.6)·240).',
      },
      attention: {
        title: 'Uwaga / Reakcja na Kolory',
        spec: '10 prób · Okrąg 140 px · 6 kolorów',
        desc: 'Szybkie rozróżnianie barw: Niebieski, Żółty, Czerwony, Zielony, Biały, Czarny.',
      },
      decision: {
        title: 'Decyzja (Znaki GO / NO-GO)',
        spec: '10 znaków · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Test reakcji na znaki drogowe (żółte tło ostrzegawcze serii A wg Kodeksu PL).',
      },
      memory: {
        title: 'Pamięć Wzrokowa (Slot 3)',
        spec: 'Sekwencja 3–7 kroków · 6 przycisków',
        desc: 'Odtwarzanie sekwencji świetlnych dla oceny pamięci operacyjnej.',
      },
      f1_reflex: {
        title: 'Ściana Refleksu (Przyciski 60 mm)',
        spec: 'PCF8574 I2C + Pedały TFS65 · ESP32 v2.0',
        desc: 'Matryca 5–6 podświetlanych przycisków (60 mm) zintegrowana z pedałami.',
      },
      nerves: {
        title: 'Test Sprawności / Pętla Drutowa',
        spec: 'Tor aluminiowy · Wykrywanie styku ESP32',
        desc: 'Precyzyjne prowadzenie metalowego pierścienia wzdłuż drutu bez dotknięcia.',
      },
      balance: {
        title: 'Test Równowagi (Szyna i Kula)',
        spec: '2 równoległe szyny · Czas równowagi · Wydajność %',
        desc: 'Oburęczna kontrola nachylenia utrzymująca stalową kulę w równowadze.',
      },
    },
  },
  IT: {
    navConsole: 'Console Test',
    navHardware: 'Hardware e Cablaggi',
    navCode: 'Codice e Firmware',
    navLegislation: 'Normativa UE / IT',
    navResults: 'Risultati',
    exportCsv: 'Esporta CSV',
    consoleHeading: 'Neurodiagnostica Psicomotoria · Stazione 10.1" ESP32',
    startTest: 'Avvia Test',
    select: 'Seleziona',
    selected: 'Selezionato',
    returnMenu: 'Torna al Menu (BTN_VERMELHO)',
    abort: 'Annulla (BTN_VERMELHO)',
    soundActive: 'Buzzer 2.3kHz: Attivo',
    soundMuted: 'Buzzer 2.3kHz: Muto',
    footerNavHint: 'Joystick Dx / Frecce per navigare · BTN_VERDE (Invio) per iniziare',
    resultTitle: 'Rapporto Finale del Modulo',
    repeatTest: 'Ripeti Test',
    precisionLabel: 'Precisione',
    modules: {
      coordination: {
        title: 'Coordinazione Oculo-Manuale',
        spec: '20s · Passo 8 px senza inerzia · Alpha 150',
        desc: 'Controllo laterale bimanuale su pista sinusoidale oscillante.',
      },
      attention: {
        title: 'Attenzione / Reazione Colori',
        spec: '10 prove · Cerchio 140 px · 6 colori',
        desc: 'Discriminazione cromatica rapida con 6 pulsanti arcade.',
      },
      decision: {
        title: 'Decisione (Segnali GO / NO-GO)',
        spec: '10 segnali · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Inibizione e risposta motoria con segnali del Codice della Strada.',
      },
      memory: {
        title: 'Memoria Visiva (Slot 3)',
        spec: 'Sequenza 3–7 passi · 6 pulsanti',
        desc: 'Riproduzione sequenziale di stimoli luminosi per memoria di lavoro.',
      },
      f1_reflex: {
        title: 'Parete Riflessi (Pulsanti 60 mm)',
        spec: 'PCF8574 I2C + Pedali TFS65 · ESP32 v2.0',
        desc: 'Matrice di 5–6 pulsanti luminosi (60 mm) con pedali freno e acceleratore.',
      },
      nerves: {
        title: 'Test dei Nervi (Anello e Filo)',
        spec: 'Percorso sinuoso · Contatto elettrico ESP32',
        desc: 'Guida precisa dell’anello metallico lungo il filo senza toccare il conduttore.',
      },
      balance: {
        title: 'Test di Equilibrio (Barra e Sfera)',
        spec: 'Doppio binario · Tempo in equilibrio · Efficienza %',
        desc: 'Controllo bimanuale di inclinazione per mantenere la sfera in equilibrio.',
      },
    },
  },
  AT: {
    navConsole: 'Testkonsole',
    navHardware: 'Hardware & Schaltplan',
    navCode: 'Code & Firmware',
    navLegislation: 'EU-Recht / FSG-GV',
    navResults: 'Ergebnisse',
    exportCsv: 'CSV Exportieren',
    consoleHeading: 'Verkehrspsychologische Station 10.1" ESP32 (AT)',
    startTest: 'Test Starten',
    select: 'Auswählen',
    selected: 'Ausgewählt',
    returnMenu: 'Zurück zum Menü (BTN_VERMELHO)',
    abort: 'Abbrechen (BTN_VERMELHO)',
    soundActive: 'Summer 2.3kHz: Aktiv',
    soundMuted: 'Summer 2.3kHz: Stumm',
    footerNavHint: 'Rechter Joystick / Pfeiltasten · BTN_VERDE (Enter) zum Starten',
    resultTitle: 'VPU-Modulergebnis',
    repeatTest: 'Test Wiederholen',
    precisionLabel: 'Genauigkeit',
    modules: {
      coordination: {
        title: 'Bimanuelle Koordination',
        spec: '20s · 8 px Schritt · Alpha 150',
        desc: 'Seitliche Spurführung auf sinusförmiger Bahn (§ 18 FSG-GV).',
      },
      attention: {
        title: 'Aufmerksamkeit / Farbreaktion',
        spec: '10 Durchgänge · Kreis 140 px · 6 Farben',
        desc: 'Reaktionsschnelligkeit auf farbige Lichtreize.',
      },
      decision: {
        title: 'Entscheidung (StVO AT GO / NO-GO)',
        spec: '10 Zeichen · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Reaktions- und Hemmungskontrolle mit österreichischen Verkehrszeichen.',
      },
      memory: {
        title: 'Visuelles Gedächtnis (Slot 3)',
        spec: 'Sequenz 3–7 Schritte · 6 Tasten',
        desc: 'Prüfung der visuellen Merkspanne über 6 Leuchttasten.',
      },
      f1_reflex: {
        title: 'Reaktionswand (60 mm Taster)',
        spec: 'PCF8574 I2C + TFS65 Pedale · ESP32 v2.0',
        desc: '5–6 beleuchtete 60-mm-Taster kombiniert mit Doppelpedalen.',
      },
      nerves: {
        title: 'Tremor- / Drahtschleifentest',
        spec: 'Metallschleife · ESP32 Kontakterkennung',
        desc: 'Ruhige Führung des Rings entlang des Aluminiumdrahts ohne Kontakt.',
      },
      balance: {
        title: 'Gleichgewichtstest (Schiene & Kugel)',
        spec: 'Doppelschiene · Balancezeit · Effizienz %',
        desc: 'Bimanuelle Neigungssteuerung der Stahlkugel auf der Schiene.',
      },
    },
  },
  NL: {
    navConsole: 'Testconsole',
    navHardware: 'Hardware & Aansluitingen',
    navCode: 'Code & Firmware',
    navLegislation: 'EU-Wetgeving / CBR',
    navResults: 'Resultaten',
    exportCsv: 'Exporteer CSV',
    consoleHeading: 'Psychomotorische Neurodiagnostiek · 10.1" ESP32',
    startTest: 'Test Starten',
    select: 'Selecteren',
    selected: 'Geselecteerd',
    returnMenu: 'Terug naar Menu (BTN_VERMELHO)',
    abort: 'Afbreken (BTN_VERMELHO)',
    soundActive: 'Zoemer 2.3kHz: Actief',
    soundMuted: 'Zoemer 2.3kHz: Gedempt',
    footerNavHint: 'Rechter Joystick / Pijltjes · BTN_VERDE (Enter) om te starten',
    resultTitle: 'Eindrapport Module',
    repeatTest: 'Test Herhalen',
    precisionLabel: 'Nauwkeurigheid',
    modules: {
      coordination: {
        title: 'Bimanuele Coördinatie',
        spec: '20s · Stap 8 px zonder inertie · Alpha 150',
        desc: 'Zijdelingse stuurcontrole over een sinusoïdale baan.',
      },
      attention: {
        title: 'Aandacht / Kleurreactie',
        spec: '10 pogingen · Cirkel 140 px · 6 kleuren',
        desc: 'Snelle kleurherkenning met 6 arcadeknoppen.',
      },
      decision: {
        title: 'Beslissing (RVV GO / NO-GO)',
        spec: '10 borden · 70% GO / 30% NO-GO · 1500 ms',
        desc: 'Reactie- en inhibitietest met Nederlandse verkeersborden (RVV 1990).',
      },
      memory: {
        title: 'Visueel Geheugen (Slot 3)',
        spec: 'Reeks 3–7 stappen · 6 knoppen',
        desc: 'Visuele werkgeheugentest met kleurenpad.',
      },
      f1_reflex: {
        title: 'Reactiewand (60 mm Knoppen)',
        spec: 'PCF8574 I2C + TFS65 Pedalen · ESP32 v2.0',
        desc: '5–6 verlichte 60 mm schakelaars met rem- en gaspedaal.',
      },
      nerves: {
        title: 'Zenuwtest (Draad & Ring)',
        spec: 'Metalen parcours · ESP32 contactdetectie',
        desc: 'Nauwkeurig geleiden van de ring langs de aluminium draad zonder contact.',
      },
      balance: {
        title: 'Balanstest (Balk & Kogel)',
        spec: 'Dubbele rail · Balanstijd · Efficiëntie %',
        desc: 'Bimanuele kantelcontrole om de stalen kogel in balans te houden.',
      },
    },
  },
};

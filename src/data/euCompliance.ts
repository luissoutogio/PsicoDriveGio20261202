export type CountryCode = 'PT' | 'ES' | 'FR' | 'DE' | 'PL' | 'IT' | 'AT' | 'NL';

export type WarningSignBackground = 'white' | 'yellow';

export interface CountryLegalProfile {
  code: CountryCode;
  name: string;
  nativeName: string;
  languageName: string;
  authority: string;
  primaryLaw: string;
  certificationStandards: string[];
  driverGroupsSummary: string;
  requiredDomains: string[];
  highwayCodeRef: string;
  warningBg: WarningSignBackground;
  signageNotes: string;
  thresholds: {
    maxMeanReactionMsGroup1: number;
    maxMeanReactionMsGroup2: number;
    minPrecisionPct: number;
    maxErrorsDecision: number;
  };
  localizedSigns: {
    stop: string;
    proib: string;
    perigo: string;
    vermelho: string;
    passadeira: string;
    direcao: string;
    estacionamento: string;
  };
}

export const EU_BASE_DIRECTIVES = [
  {
    code: 'Directiva 2006/126/CE (Anexo III)',
    scope: 'Aptidão Física e Mental na UE',
    summary:
      'Estabelece os padrões mínimos de aptidão neurológica, sensorial e psicomotora para condutores do Grupo 1 (AM, A, B) e Grupo 2 (C, D, transporte profissional). Os Estados-Membros definem os protocolos e aparelhos psicotécnicos nacionais.',
  },
  {
    code: 'RED 2014/53/EU (Wi-Fi / BLE ESP32)',
    scope: 'Certificação Rádio & EMC do Hardware',
    summary:
      'Obrigatória para equipamentos com transmissores ESP32 (2.4 GHz Wi-Fi / BLE / ESP-NOW). Substitui a Diretiva EMC 2014/30/EU para compatibilidade eletromagnética (Art. 3.1b), segurança elétrica e uso do espectro (ETSI EN 300 328).',
  },
  {
    code: 'MDR (UE) 2017/745 vs Aptidão Laboral',
    scope: 'Fronteira Dispositivo Médico vs Psicotécnico',
    summary:
      'Se destinado apenas a aptidão rodoviária/ocupacional sem diagnóstico clínico de patologias, enquadra-se em equipamento psicotécnico (RED + LVD + RoHS 2011/65/EU). Se declarar finalidade clínica/neurológica diagnóstica, exige conformidade MDR Classe I/IIa e ISO 13485.',
  },
  {
    code: 'Convenção de Viena (1968) & Variações UE',
    scope: 'Sinalização Rodoviária Europeia',
    summary:
      'Padroniza o sinal STOP octogonal e proibições circulares vermelhas, mas mantém variações nacionais: triângulos de perigo com fundo amarelo na Polónia (série A), Suécia e Finlândia vs fundo branco no resto da Europa continental, e formatos distintos na Irlanda.',
  },
];

export const COUNTRY_PROFILES: Record<CountryCode, CountryLegalProfile> = {
  PT: {
    code: 'PT',
    name: 'Portugal',
    nativeName: 'Portugal',
    languageName: 'Português',
    authority: 'IMT, I.P. / Ordem dos Psicólogos (OPP)',
    primaryLaw: 'Decreto-Lei n.º 40/2016 (altera RHLC — DL 138/2012, Anexo VI)',
    certificationStandards: ['Marcação CE (RED 2014/53/EU + RoHS)', 'Averbamento Psicólogo OPP', 'Relatório Apto / Inapto IMT'],
    driverGroupsSummary:
      'Grupo 2 obrigatório (C, CE, D, DE, Táxis, TCC, Prioritários, ADR, Instrutores). Grupo 1 mediante indicação médica.',
    requiredDomains: [
      'Área Percetivo-Cognitiva (atenção, tempos de reação, decisão)',
      'Área Psicomotora (coordenação bimanual, destreza e equilíbrio)',
      'Área Psicossocial (tolerância ao stress e estabilidade)',
    ],
    highwayCodeRef: 'Código da Estrada (Decreto-Lei n.º 114/94) & RST (DR 22-A/98)',
    warningBg: 'white',
    signageNotes: 'Triângulos de perigo com fundo branco e borda vermelha; sinal STOP octogonal com texto STOP.',
    thresholds: {
      maxMeanReactionMsGroup1: 650,
      maxMeanReactionMsGroup2: 520,
      minPrecisionPct: 80,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'STOP Obrigatório (B2)',
      proib: 'Sentido Proibido (C1)',
      perigo: 'Perigo Geral (A32)',
      vermelho: 'Sinal Luminoso Vermelho',
      passadeira: 'Passadeira de Peões (H7)',
      direcao: 'Sentido Obrigatório (D1a)',
      estacionamento: 'Parque Autorizado (H1a)',
    },
  },
  ES: {
    code: 'ES',
    name: 'Espanha',
    nativeName: 'España',
    languageName: 'Español',
    authority: 'DGT (Dirección General de Tráfico)',
    primaryLaw: 'Real Decreto 818/2009 (RGCond) & Real Decreto 170/2010 (Centros CRC)',
    certificationStandards: ['Homologação DGT Equipas Psicotécnicas CRC', 'CE (RED 2014/53/EU)', 'Protocolo CRC Homologado DGT'],
    driverGroupsSummary:
      'Obrigatório para TODOS os condutores (Grupo 1 e Grupo 2) na obtenção, renovação e recuperação de pontos em CRC acreditados.',
    requiredDomains: [
      'Coordinación bimanual visomotora (carril oscilante)',
      'Velocidad de anticipación y estimación del movimiento',
      'Tiempos de reacción múltiples e inhibición (GO / NO-GO)',
    ],
    highwayCodeRef: 'Reglamento General de Circulación (RD 1428/2003)',
    warningBg: 'white',
    signageNotes: 'Sinais DGT fundo branco em perigo permanente (P-50); fundo amarelo exclusivo em obras.',
    thresholds: {
      maxMeanReactionMsGroup1: 620,
      maxMeanReactionMsGroup2: 500,
      minPrecisionPct: 82,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'Detención Obligatoria (R-2)',
      proib: 'Entrada Prohibida (R-101)',
      perigo: 'Otros Peligros (P-50)',
      vermelho: 'Semáforo en Rojo',
      passadeira: 'Paso para Peatones (S-13)',
      direcao: 'Sentido Obligatorio (R-400)',
      estacionamento: 'Estacionamiento (S-17)',
    },
  },
  FR: {
    code: 'FR',
    name: 'França',
    nativeName: 'France',
    languageName: 'Français',
    authority: 'Préfecture / DSR (Sécurité Routière)',
    primaryLaw: 'Arrêté du 28 mars 2022 & Arrêté du 26 août 2016 (Tests psychotechniques)',
    certificationStandards: ['Psychologue enregistré ADELI / RPPS', 'CE (RED 2014/53/EU)', 'Entretien + Batterie informatisée'],
    driverGroupsSummary:
      'Obrigatório após suspensão ≥ 6 meses, anulação ou invalidação da carta por perda de pontos (antes da junta médica).',
    requiredDomains: [
      'Réflexes et temps de réaction visuo-moteurs',
      'Coordination bimanuelle et stabilité motrice',
      'Attention sélective, mémoire de travail et prise de décision',
    ],
    highwayCodeRef: 'Code de la Route (Instruction Interministérielle sur la Signalisation)',
    warningBg: 'white',
    signageNotes: 'Sinais franceses com pictograma estilizado (A14 Danger, B1 Sens interdit, AB4 STOP).',
    thresholds: {
      maxMeanReactionMsGroup1: 640,
      maxMeanReactionMsGroup2: 510,
      minPrecisionPct: 80,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'Arrêt Obligatoire (AB4)',
      proib: 'Sens Interdit (B1)',
      perigo: 'Danger Indéterminé (A14)',
      vermelho: 'Feu Rouge (R11)',
      passadeira: 'Passage Piétons (C20a)',
      direcao: 'Direction Obligatoire (B21)',
      estacionamento: 'Parking Autorisé (C1a)',
    },
  },
  DE: {
    code: 'DE',
    name: 'Alemanha',
    nativeName: 'Deutschland',
    languageName: 'Deutsch',
    authority: 'BASt (Bundesanstalt für Straßenwesen)',
    primaryLaw: 'FeV (Fahrerlaubnis-Verordnung) Anlage 5 & § 11 (MPU Begutachtungsleitlinien)',
    certificationStandards: ['DIN 33430 / Normas Psicométricas BASt', 'CE (RED 2014/53/EU)', 'Calibração Percentil PR ≥ 16'],
    driverGroupsSummary:
      'Obrigatório para renovação C/CE/D/DE/Transporte Passageiros (Anlage 5.2) e perícias MPU após infrações graves ou dúvidas clínicas.',
    requiredDomains: [
      'Reaktionsgeschwindigkeit & Belastbarkeit (Reaktionstest)',
      'Konzentrationsfähigkeit & selektive Aufmerksamkeit',
      'Visuelle Orientierung & sensomotorische Koordination',
    ],
    highwayCodeRef: 'Straßenverkehrs-Ordnung (StVO)',
    warningBg: 'white',
    signageNotes: 'StVO alemã com fundo branco em sinais de perigo (Zeichen 101) e numeração Zeichen 206 (STOP) / 267.',
    thresholds: {
      maxMeanReactionMsGroup1: 600,
      maxMeanReactionMsGroup2: 490,
      minPrecisionPct: 84,
      maxErrorsDecision: 1,
    },
    localizedSigns: {
      stop: 'Halt. Vorfahrt gewähren (Z. 206)',
      proib: 'Verbot der Einfahrt (Z. 267)',
      perigo: 'Gefahrstelle (Z. 101)',
      vermelho: 'Rotes Ampelsignal',
      passadeira: 'Fußgängerüberweg (Z. 350)',
      direcao: 'Vorgeschriebene Fahrtrichtung (Z. 209)',
      estacionamento: 'Parken (Z. 314)',
    },
  },
  PL: {
    code: 'PL',
    name: 'Polónia',
    nativeName: 'Polska',
    languageName: 'Polski',
    authority: 'Ministerstwo Zdrowia / Pracownia Psychologiczna',
    primaryLaw: 'Ustawa o kierujących pojazdami & Rozporządzenie MZ (Badania psychologiczne)',
    certificationStandards: ['Registo Wojewódzki Pracowni Psychologicznych', 'CE (RED 2014/53/EU)', 'Aparatura Psychotechniczna'],
    driverGroupsSummary:
      'Obrigatório para condutores profissionais (C, D, Táxi, Prioritários), operadores de máquinas e condutores com >24 pontos ou DUI.',
    requiredDomains: [
      'Czas reakcji prostej i złożonej (aparatura psychotechniczna)',
      'Koordynacja wzrokowo-ruchowa i równowaga',
      'Widzenie zmierzchowe, wrażliwość na olśnienie i uwaga',
    ],
    highwayCodeRef: 'Prawo o ruchu drogowym (Znaki i sygnały drogowe)',
    warningBg: 'yellow',
    signageNotes: 'DIFERENÇA CRÍTICA: Sinais de perigo permanentes na Polónia (série A) têm fundo AMARELO com borda vermelha.',
    thresholds: {
      maxMeanReactionMsGroup1: 620,
      maxMeanReactionMsGroup2: 500,
      minPrecisionPct: 82,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'STOP (B-20)',
      proib: 'Zakaz wjazdu (B-2)',
      perigo: 'Inne niebezpieczeństwo (A-30)',
      vermelho: 'Sygnał czerwony (S-1)',
      passadeira: 'Przejście dla pieszych (D-6)',
      direcao: 'Nakaz jazdy prosto (C-5)',
      estacionamento: 'Parking (D-18)',
    },
  },
  IT: {
    code: 'IT',
    name: 'Itália',
    nativeName: 'Italia',
    languageName: 'Italiano',
    authority: 'MIT / Commissione Medica Locale (CML - ASL)',
    primaryLaw: 'Codice della Strada Art. 119 & DPR 495/1992 (Tempi di reazione)',
    certificationStandards: ['Protocollo Commissione Medica Locale (ASL)', 'CE (RED 2014/53/EU)', 'Norma tempi di reazione semplici/complessi'],
    driverGroupsSummary:
      'Avaliação instrumental em CML para renovações séniores de pesados (>60/65 anos), patologias neurológicas/motoras e revisão por infração.',
    requiredDomains: [
      'Tempi di reazione semplici e complessi (stimoli visivi/acustici)',
      'Coordinazione oculo-manuale e precisione motoria',
      'Attenzione sostenuta e controllo emotivo',
    ],
    highwayCodeRef: 'Nuovo Codice della Strada (D.Lgs. 285/1992)',
    warningBg: 'white',
    signageNotes: 'Sinalização italiana padrão Viena com grafismo próprio (Fig. II 37 STOP, Divieto di accesso, Pericolo).',
    thresholds: {
      maxMeanReactionMsGroup1: 650,
      maxMeanReactionMsGroup2: 520,
      minPrecisionPct: 80,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'Fermarsi e dare precedenza (STOP)',
      proib: 'Divieto di accesso',
      perigo: 'Altri pericoli',
      vermelho: 'Luce rossa semaforica',
      passadeira: 'Attraversamento pedonale',
      direcao: 'Direzione obbligatoria',
      estacionamento: 'Parcheggio',
    },
  },
  AT: {
    code: 'AT',
    name: 'Áustria',
    nativeName: 'Österreich',
    languageName: 'Deutsch',
    authority: 'BMK / Verkehrspsychologische Untersuchungsstellen (§ 17 FSG)',
    primaryLaw: 'FSG-GV § 17–18 (Führerscheingesetz-Gesundheitsverordnung)',
    certificationStandards: ['Anerkannte VPU-Stelle (§ 20 FSG-GV)', 'CE (RED 2014/53/EU)', 'Standardisierte Testverfahren'],
    driverGroupsSummary:
      'Obrigatório em infrações ≥ 1.6‰ álcool, recusa de teste ou suspeita clínica de défice cognitivo/psicomotor por Amtsarzt.',
    requiredDomains: [
      'Reaktionsverhalten & Beobachtungsfähigkeit',
      'Konzentrationsvermögen & Sensomotorik',
      'Belastbarkeit & Verkehrsanpassung',
    ],
    highwayCodeRef: 'Straßenverkehrsordnung 1960 (StVO AT)',
    warningBg: 'white',
    signageNotes: 'Fundo branco em sinais de perigo (§ 50 StVO); grafismos específicos austríacos para passadeiras e proibições.',
    thresholds: {
      maxMeanReactionMsGroup1: 600,
      maxMeanReactionMsGroup2: 495,
      minPrecisionPct: 83,
      maxErrorsDecision: 1,
    },
    localizedSigns: {
      stop: 'HALT (Vorrangzeichen)',
      proib: 'Einfahrt verboten (§ 52)',
      perigo: 'Andere Gefahren (§ 50)',
      vermelho: 'Rotes Lichtzeichen',
      passadeira: 'Schutzweg (§ 53)',
      direcao: 'Vorgeschriebene Fahrtrichtung',
      estacionamento: 'Parkplatz',
    },
  },
  NL: {
    code: 'NL',
    name: 'Países Baixos',
    nativeName: 'Nederland',
    languageName: 'Nederlands',
    authority: 'CBR (Centraal Bureau Rijvaardigheidsbewijzen)',
    primaryLaw: 'Regeling eisen geschiktheid 2000 (Hoofdstuk 7 & 8)',
    certificationStandards: ['CBR Medische / Neurologische Keuring', 'CE (RED 2014/53/EU)', 'Rijtest Protocol CBR'],
    driverGroupsSummary:
      'Avaliação especializada via CBR sempre que existam indicações neurológicas, cognitivas ou motoras na Declaração de Saúde (Gezondheidsverklaring).',
    requiredDomains: [
      'Reactiesnelheid & selectieve aandacht',
      'Visuomotorische coördinatie & fijne motoriek',
      'Stressbestendigheid & informatieverwerking',
    ],
    highwayCodeRef: 'RVV 1990 (Reglement verkeersregels en verkeerstekens)',
    warningBg: 'white',
    signageNotes: 'Sinais série J (perigo fundo branco), série C (proibição) e B7 (STOP) segundo RVV 1990.',
    thresholds: {
      maxMeanReactionMsGroup1: 630,
      maxMeanReactionMsGroup2: 510,
      minPrecisionPct: 81,
      maxErrorsDecision: 2,
    },
    localizedSigns: {
      stop: 'STOP (B7)',
      proib: 'Eenrichtingsweg gesloten (C2)',
      perigo: 'Gevaar (J37)',
      vermelho: 'Rood verkeerslicht',
      passadeira: 'Voetgangersoversteekplaats (L2)',
      direcao: 'Verplichte rijrichting (D4)',
      estacionamento: 'Parkeergelegenheid (E4)',
    },
  },
};

export const COUNTRY_LIST: CountryLegalProfile[] = Object.values(COUNTRY_PROFILES);

export interface SectorHomologySpec {
  id: string;
  sector: string;
  countriesRef: string;
  legalBasis: string;
  requiredDigitalBattery: string[];
  conventionalPaperSiteTests: string[];
  coverageStatus: 'Coberto 100% (Hardware + Suite)' | 'Coberto (Suite + Provas Escritas do Site)';
}

export const EU_SECTOR_MATRIX: SectorHomologySpec[] = [
  {
    id: 'drivers_g1_g2',
    sector: 'Condutores Profissionais (Ligeiros Táxi/TVDE, Pesados C/D, ADR, Instrutores)',
    countriesRef: 'PT · ES · FR · DE · PL · IT · AT · NL',
    legalBasis: 'Diretiva 2006/126/CE · DL 40/2016 (IMT) · RD 818/2009 & RD 170/2010 (DGT) · FeV Anlage 5 (BASt)',
    requiredDigitalBattery: [
      'Coordenação Bimanual Dupla (Módulo 01)',
      'Reações Múltiplas Discriminativas (Módulo 02)',
      'Antecipação Tempo-Movimento por Oclusão (Módulo 11)',
      'Decisão GO/NO-GO & Verificação de Obstáculos (Módulos 03 & 12)',
      'Resistência à Monotonia / Vigilância (Módulo 20)',
    ],
    conventionalPaperSiteTests: [
      'Matrizes Progressivas Não-Verbais & Raciocínio Espacial (Site)',
      'Compreensão de Instruções e Escalas Clínicas Complementares',
    ],
    coverageStatus: 'Coberto 100% (Hardware + Suite)',
  },
  {
    id: 'firearms_police_security',
    sector: 'Portadores de Armas, Vigilantes Privados & Forças Policiais',
    countriesRef: 'PT (PSP) · ES (Guardia Civil) · PL (Ustawa o broni) · DE (WaffG §6)',
    legalBasis: 'Lei 5/2006 & Lei 34/2013 (PT) · RD 2487/1998 (ES) · Ustawa o broni i amunicji (PL)',
    requiredDigitalBattery: [
      'Personalidade Armas/Polícia (5 Fatores): Controlo Impulsividade & Sinceridade (Módulo 15)',
      'Decisão Inibitória sob Pressão (GO/NO-GO & Situação Desempedida)',
      'Coordenação Bimanual Dupla & Estabilidade Motora/Tremor (Módulos 01 & 06)',
      'Atenção Concentrada Seletiva CSC & Reações Múltiplas Visuo-Auditivas (Módulos 02 & 20)',
    ],
    conventionalPaperSiteTests: [
      'Inventário Multifatorial de Personalidade e Despiste Psicopatológico (módulo escrito)',
      'Provas de Inteligência Geral (Fator G) para admissão policial/segurança',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'firefighters_civil_prot',
    sector: 'Bombeiros, Proteção Civil & Socorro / Emergência',
    countriesRef: 'UE (Diretivas Nacionais Proteção Civil · ENPB / ANEPC / Bomberos)',
    legalBasis: 'Regulamentos Nacionais de Recrutamento e Aptidão Física/Psicológica de Bombeiros',
    requiredDigitalBattery: [
      'Personalidade Emergência (5 Fatores): Tolerância ao Pânico & Equipa (Módulo 15)',
      'Reações Múltiplas sob Sobrecarga Visuo-Auditiva (Módulo 02)',
      'Orientação Espacial (Localização de Destinos & Labirinto — Módulos 08 & 16)',
      'Atenção Concentrada CSC & Planeamento Executivo em Torre 3 Hastes (Módulos 19 & 20)',
    ],
    conventionalPaperSiteTests: [
      'Raciocínio Mecânico, Espacial 3D e Entrevista Psicológica Estruturada',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'rail_drivers',
    sector: 'Maquinistas Ferroviários & Operadores de Tração',
    countriesRef: 'Toda a UE (ERA · Agência Ferroviária Europeia)',
    legalBasis: 'Diretiva 2007/59/CE (Certificação de Maquinistas da UE)',
    requiredDigitalBattery: [
      'Perceção Ferroviária, Sinais ETCS & Pedal Homem-Morto SIFA (Módulo 14)',
      'Resistência à Monotonia & Vigilância Prolongada (Módulo 20)',
      'Reações Múltiplas Discriminativas & Multi-Tarefa (Módulos 02 & 09)',
      'Personalidade Conscienciosidade & Estabilidade (5 Fatores — Módulo 15)',
    ],
    conventionalPaperSiteTests: [
      'Memória de Trabalho Auditiva/Verbal & Raciocínio Técnico-Mecânico (Site)',
    ],
    coverageStatus: 'Coberto 100% (Hardware + Suite)',
  },
  {
    id: 'athletes_referees',
    sector: 'Desportistas de Alta Competição, Pilotos & Árbitros',
    countriesRef: 'Clubes, Federações Desportivas & Centros de Alto Rendimento UE',
    legalBasis: 'Avaliação Neurocognitiva, Tempo de Reação Visuo-Motor & Rastreio Múltiplo Dinâmico',
    requiredDigitalBattery: [
      'Muralha 5× Pods Óticos Dome 60mm + Modo Elite Go/No-Go (Módulo 05)',
      'Rastreio Dinâmico Múltiplo MOT & Campo Visual Funcional CVF (Módulo 24)',
      'Antecipação Tempo-Movimento por Oclusão & Multi-Tarefa (Módulos 09 & 11)',
    ],
    conventionalPaperSiteTests: [
      'Inventários de Ansiedade Competitiva e Foco Mental (Site + 5 Fatores Elite)',
    ],
    coverageStatus: 'Coberto 100% (Hardware + Suite)',
  },
  {
    id: 'clinical_addiction',
    sector: 'Psicologia Clínica, Substâncias Lícitas/Ilícitas & Adições Comportamentais/Ecrãs',
    countriesRef: 'Clínicas Psiquiátricas, CAD / CRI, Pedopsiquiatria & Comunidades Terapêuticas',
    legalBasis: 'Metrologia Neuropsicológica (DSM-5 / CID-11 / RDoC) · Seguimento Longitudinal Baseline→Alta',
    requiredDigitalBattery: [
      'Conflito Cor-Palavra 11 Perfis (Álcool, Tabaco, Meds, Canábis, Cocaína/Heroína, Ecrãs, Redes, Jogos, Compras, Jogo, Repetitivas) + SSRT (Módulo 22)',
      'Compulsão Digital, Sequestro por Notificações & Reversão Comportamental (Módulo 25)',
      'Conjuntos Probabilísticos de Risco & Desconto Temporal k (Módulo 21)',
      'Auditoria Metrológica (CV% Intraindividual, Z-Score, SEM) & Tremor Aro/Argola Sem Fios (Módulo 06)',
    ],
    conventionalPaperSiteTests: [
      'Questionários Clínicos Padronizados de Rastreio (consumo alcoólico, nicotina, substâncias ilícitas, ecrãs/internet, jogo patológico e compulsões no Site)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'youth_vocational',
    sector: 'Jovens, Pré-Universitários & Orientação Vocacional Multissetorial',
    countriesRef: 'Ensino Secundário, Centros de Emprego, Recursos Humanos & Coaching',
    legalBasis: 'Avaliação de Potencial Académico, Modelo Vocacional 6 Eixos & Competências Executivas',
    requiredDigitalBattery: [
      'Inventário Vocacional 6 Eixos Ocupacionais (Perfil Top 3 · Módulo 23)',
      'Raciocínio Analítico Jovens: Numérico, Lógico-Verbal & Espacial (Módulo 23)',
      'Perfil 5 Fatores Pré-Universitários & Planeamento em Torre 3 Hastes (Módulos 15 & 19)',
    ],
    conventionalPaperSiteTests: [
      'Provas Escritas de Interesses Escolares Extensos & Raciocínio Verbal/Abstrato Completo (Site)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'civil_servants',
    sector: 'Funcionários Públicos & Recrutamento Técnico / Administrativo',
    countriesRef: 'PT (BEP / DGAEP) · ES (Oposiciones) · UE (EPSO)',
    legalBasis: 'Portarias Nacionais de Métodos de Seleção Psicológica na Administração Pública',
    requiredDigitalBattery: [
      'Competência Cognitiva Operacional por Regras (Módulo 18)',
      'Planeamento Executivo em Torre 3 Hastes & Lógica Sequencial (Módulos 13 & 19)',
      'Comparação / Diferenças & Concentração Geométrica CSC (Módulos 10 & 20)',
      'Inventário Ocupacional dos 5 Fatores (Módulo 15)',
    ],
    conventionalPaperSiteTests: [
      'Provas Escritas Cognitivas do Site: Aptidão Verbal, Numérica, Raciocínio Abstrato (Fator G) & Bateria Clínica',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'senior_drivers_health',
    sector: 'Saúde Sénior & Renovação de Carta (+65 anos)',
    countriesRef: 'PT · ES · IT · NL · UE (Avaliação Médica/Psicológica Periódica)',
    legalBasis: 'Diretiva 2006/126/CE (Renovações Seniores) & Rastreio Funcional de Autonomia',
    requiredDigitalBattery: [
      'Campo Visual Funcional CVF & Rastreio MOT (Módulo 24)',
      'Antecipação Temporal por Oclusão & Verificação de Obstáculos (Módulos 11 & 12)',
      'Estabilidade Motora fina (Aro/Argola) & Coordenação Suave (Módulos 01 & 06)',
      'Normas Metrológicas Ajustadas à Coorte Sénior +65 (Z-Score / PR)',
    ],
    conventionalPaperSiteTests: [
      'Rastreio Cognitivo Breve Escrito (memória, orientação espaço-temporal e entrevista clínica no Site)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'aviation_drones',
    sector: 'Aviação, Pilotos de Drones (EASA UAS) & Controlo Crítico',
    countriesRef: 'Toda a UE (EASA Part-MED · Categorias Específica SORA & Certificada)',
    legalBasis: 'Regulamento (UE) 2019/947 & Part-MED (Avaliação Psicomotora/Cognitiva AME)',
    requiredDigitalBattery: [
      'Multi-Tarefa Sob Carga & Rastreio Múltiplo MOT/CVF (Módulos 09 & 24)',
      'Localização de Destinos / Orientação Espacial & Antecipação Temporal (Módulos 08 & 11)',
      'Planeamento Executivo em Torre 3 Hastes & Lógica Sequencial (Módulos 13 & 19)',
      'Consistência Intra-Individual Rigorosa (Coorte Aviação · CV% ≤ 20%)',
    ],
    conventionalPaperSiteTests: [
      'Entrevista Psicológica Aeromédica & Escalas de Stress Operacional (Site / AME)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'heavy_machinery_industry',
    sector: 'Operadores de Máquinas Pesadas, Gruas Torre & Indústria Crítica',
    countriesRef: 'UE (Diretiva 2009/104/CE Equipamentos de Trabalho · Construção & Portos)',
    legalBasis: 'Medicina do Trabalho & Avaliação Psicológica de Operadores de Manobra',
    requiredDigitalBattery: [
      'Coordenação Bimanual & Equilíbrio Barra-Esfera Sem Fios (Módulos 01 & 07)',
      'Estabilidade/Tremor (Aro e Argola) & Antecipação Temporal de Cargas (Módulos 06 & 11)',
      'Competência Cognitiva Operacional & Vigilância à Monotonia (Módulos 18 & 20)',
    ],
    conventionalPaperSiteTests: [
      'Aptidão Mecânica-Espacial 3D & Questionário de Segurança Laboral (Site)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
  {
    id: 'neuro_rehab_clinical',
    sector: 'Neuropsicologia Clínica (Pós-AVC, Traumatismo & Burnout Laboral)',
    countriesRef: 'Hospitais, Clínicas de Reabilitação & Medicina Ocupacional UE',
    legalBasis: 'Metrologia Neuropsicológica Longitudinal (Baseline → Reabilitação → Alta)',
    requiredDigitalBattery: [
      'Memória Visual (Cores/Objetos) & Comparação de Alta Precisão (Módulos 04 & 10)',
      'Labirinto Espacial, Torre Executiva 3 Hastes & Campo Visual CVF (Módulos 16, 19 & 24)',
      'Cancelamento CSC, Tremor Fino (Aro) & Delta Longitudinal de Recuperação (Resultados)',
    ],
    conventionalPaperSiteTests: [
      'Escalas Clínicas de Ansiedade, Humor, Esgotamento Laboral & Rastreio Cognitivo Breve (Site)',
    ],
    coverageStatus: 'Coberto (Suite + Provas Escritas do Site)',
  },
];

export interface SystemBenchmarkRow {
  dimension: string;
  crcLegacySystems: string;
  modularDesktopPlatforms: string;
  psicoDrive: string;
}

export const COMPETITOR_COMPARISON_MATRIX: SystemBenchmarkRow[] = [
  {
    dimension: 'Custo Tipificado (Hardware + Software)',
    crcLegacySystems: '4.500 € – 8.500 € (consola proprietária fechada)',
    modularDesktopPlatforms: '6.000 € – 14.000 € + taxas por aplicação / licença anual',
    psicoDrive: '480 € – 1.450 € BOM aberto (ESP32-C3 + CoreS3 + Ecrã 10.1")',
  },
  {
    dimension: 'Conectividade dos Periféricos',
    crcLegacySystems: 'Cabos proprietários pesados para pedais, punhos e consolas',
    modularDesktopPlatforms: 'Painel USB proprietário com fios; sem pods desportivos sem fios',
    psicoDrive: '100% Sem Fios Wi-Fi/BLE/ESP-NOW (Aro, Barra, Pedais e 5× Pods Óticos 60mm)',
  },
  {
    dimension: 'Cobertura Normativa UE & Sinalização Local',
    crcLegacySystems: 'Focado essencialmente no mercado ibérico (ES/PT)',
    modularDesktopPlatforms: 'Forte na Europa Central (DE/AT/PL), sem adaptação de sinalética país-a-país',
    psicoDrive: '8 Perfis Legais UE nativos (PT, ES, FR, DE, PL, IT, AT, NL) + sinalética nacional',
  },
  {
    dimension: 'Setores Além de Condutores',
    crcLegacySystems: 'Limitado tipicamente a condutores e licenças locais de armas',
    modularDesktopPlatforms: 'Condutores, ferroviário, RH e clínica — custo extra por cada licença modular',
    psicoDrive: 'Condutores + Ferrovia + Armas/Polícia + Bombeiros + Desporto (Pods 60mm) + Provas Escritas do Site',
  },
  {
    dimension: 'Portabilidade em Consultório / Campo',
    crcLegacySystems: 'Equipamento de secretária volumoso',
    modularDesktopPlatforms: 'Requer PC Windows fixo + chave USB de licença + painel pesado',
    psicoDrive: 'Modo 100% Digital (Consultório Simples), Estação 10.1" Autónoma ou Kit Completo',
  },
];

export interface ClinicalAddictionSupportRow {
  id: string;
  group: 'Substâncias Lícitas' | 'Substâncias Ilícitas' | 'Comportamentais & Ecrãs';
  substancesOrBehaviors: string;
  hardwareSupport: string;
  softwareMetrology: string;
  scopeBoundaryAndSiteComplement: string;
}

export const CLINICAL_ADDICTION_SUPPORT_MATRIX: ClinicalAddictionSupportRow[] = [
  {
    id: 'licit_substances',
    group: 'Substâncias Lícitas',
    substancesOrBehaviors: 'Álcool · Tabaco / Nicotina · Medicamentos (Benzodiazepinas / Analgésicos)',
    hardwareSupport:
      'Aro e Argola Sem Fios (tremor de abstinência/sedação), Barra de Equilíbrio, 5× Pods Óticos 60mm e Botões 22mm físicos.',
    softwareMetrology:
      'Conflito Cor-Palavra (Álcool, Tabaco, Medicamentos), Stop-Signal SSRT, Monotonia/CSC, CV% atencional e evolução Base→Alta.',
    scopeBoundaryAndSiteComplement:
      'Não substitui análise toxicológica (ar expirado/urina). Complementar no Site com escalas padronizadas de consumo etílico, nicotina e dependência.',
  },
  {
    id: 'illicit_substances',
    group: 'Substâncias Ilícitas',
    substancesOrBehaviors: 'Canábis (THC) · Cocaína · Heroína / Opiáceos · Outros Estimulantes',
    hardwareSupport:
      'Aro de Nervos (acatisia/tremor fino), Coordenação Bimanual + Pedais BLE (lentificação psicomotora vs desinibição) e Pods 60mm Elite Go/No-Go.',
    softwareMetrology:
      'Conflito Cromático Canábis & Cocaína/Heroína (viés craving ms), Desconto Temporal k, Reversão Compulsiva (Módulo 25) e Torre Executiva 3 Hastes.',
    scopeBoundaryAndSiteComplement:
      'Apoia decisão clínica objetiva em CRI/Comunidades Terapêuticas; rastreio escrito de substâncias e diagnóstico médico MDR mantêm-se no Site/Psiquiatria.',
  },
  {
    id: 'youth_screens_social',
    group: 'Comportamentais & Ecrãs',
    substancesOrBehaviors: 'Adição Juvenil aos Ecrãs & Dependência de Adultos às Redes Sociais',
    hardwareSupport:
      'Estação tátil dedicada com botões físicos 22mm e Pods Óticos 60mm (retira o jovem do estímulo passivo do smartphone durante a sessão).',
    softwareMetrology:
      'Módulo 25 (Sequestro Atencional por Notificações), Conflito Cromático Ecrãs/Redes Sociais, Resistência à Monotonia (CSC) e Desconto Temporal k.',
    scopeBoundaryAndSiteComplement:
      'Quantifica perda de foco real causada por alertas/FOMO; impacto familiar e escolar avaliado no Site via inventários clínicos de uso problemático de internet/redes.',
  },
  {
    id: 'gaming_internet',
    group: 'Comportamentais & Ecrãs',
    substancesOrBehaviors: 'Videojogos (Smartphone & PC) · Internet Compulsiva & Recompensas Aleatórias',
    hardwareSupport:
      '5× Pods Óticos Dome 60mm Go/No-Go (calibra velocidade vs controlo inibitório) + Botões 22mm em tarefas de frustração e paragem.',
    softwareMetrology:
      'Módulo 25 (Notificações Gaming + Reversão de Hábito), Conflito Cromático Videojogos, Conjuntos de Risco, MOT/CVF (atenção dividida) e SSRT.',
    scopeBoundaryAndSiteComplement:
      'Diferencia talento visuo-motor saudável de perda de controlo executivo; rastreio diagnóstico clínico de perturbação de jogo aplicado no Site.',
  },
  {
    id: 'gambling_shopping',
    group: 'Comportamentais & Ecrãs',
    substancesOrBehaviors: 'Jogo a Dinheiro (Apostas / Casino) · Compras Online Compulsivas (Oniomania)',
    hardwareSupport:
      'Mesa com botões 22mm coloridos (escolha física Conjuntos/Reversão) e Buzzer 2.3 kHz em treino de travagem de impulso.',
    softwareMetrology:
      'Conjuntos Probabilísticos de Risco (Módulo 21), Reversão Pós-Perda (Módulo 25 — perseveração em prejuízo), Conflito Cromático Jogo/Compras e Desconto Temporal k.',
    scopeBoundaryAndSiteComplement:
      'Mede miopia financeira e rigidez pós-perda; dívida e critérios clínicos complementados no Site com escalas de jogo patológico e compra compulsiva.',
  },
  {
    id: 'compulsive_repetitive',
    group: 'Comportamentais & Ecrãs',
    substancesOrBehaviors: 'Comportamentos Sexuais Compulsivos · Outras Condutas Repetitivas / TOC-Aditivo',
    hardwareSupport:
      'Consola física neutra em consultório (22mm + Joysticks) + feedback sonoro imediato para treino de desacoplamento motor do impulso.',
    softwareMetrology:
      'Stop-Signal SSRT adaptativo, Reversão Comportamental (quebra de ciclo repetitivo), Conflito Cromático Discreto (Craving/Alívio) e 5 Fatores Impulsividade.',
    scopeBoundaryAndSiteComplement:
      'Estímulos clinicamente éticos e discretos (sem conteúdo explícito). Escalas de severidade compulsiva e obsessivo-compulsiva aplicadas no Site.',
  },
];


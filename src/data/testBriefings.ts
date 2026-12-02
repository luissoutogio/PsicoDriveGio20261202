import type { TestId } from '../utils/diagnostics';
import type {
  AddictionCueDomain,
  DigitalCompulsionContext,
} from '../utils/clinicalTestsLogic';

export interface TestLaunchConfig {
  mode: string;
  includePedals: boolean;
  useAllTenColors: boolean;
  cueDomain: AddictionCueDomain;
  digitalContext: DigitalCompulsionContext;
}

export interface TestBriefingOption {
  id: string;
  label: string;
  shortTag: string;
  summary: string;
  instructions: string;
  objective: string;
  controls: string;
  durationOrTrials: string;
}

export interface TestBriefingSpec {
  testId: TestId;
  code: string;
  title: string;
  defaultOptionId: string;
  supportsPedalsToggle?: boolean;
  supportsTenColorsToggle?: boolean;
  supportsAddictionCueDomain?: boolean;
  supportsDigitalContext?: boolean;
  options: TestBriefingOption[];
}

export const DEFAULT_TEST_LAUNCH_CONFIG: Record<TestId, TestLaunchConfig> = {
  coordination: {
    mode: 'dual_bimanual',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  attention: {
    mode: 'colors',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  decision: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  memory: {
    mode: 'colors',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  f1_reflex: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  nerves: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  balance: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  destination_loc: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  multitask: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  comparison_diff: {
    mode: 'telemetry',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  zba_anticipation: {
    mode: 'single_vts',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  obstacle_check: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  sequential_logic: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  train_driver: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  b5ps_personality: {
    mode: 'drivers',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  labyrinth: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  poker_dice: {
    mode: 'logical_dice',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  work_cognitive: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  cogbat_planning: {
    mode: 'standard',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  vigilance_monotony: {
    mode: 'monotony',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  addiction_risk_igt: {
    mode: 'igt',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  clinical_stroop_sst: {
    mode: 'stroop',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  vocational_aptitude: {
    mode: 'riasec',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  mot_ufov: {
    mode: 'mot',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
  digital_compulsion: {
    mode: 'notification_hijack',
    includePedals: true,
    useAllTenColors: false,
    cueDomain: 'screens_social',
    digitalContext: 'screens_social',
  },
};

export const TEST_BRIEFINGS: Record<TestId, TestBriefingSpec> = {
  coordination: {
    testId: 'coordination',
    code: '01',
    title: 'Coordenação Visuomotora',
    defaultOptionId: 'dual_bimanual',
    options: [
      {
        id: 'dual_bimanual',
        label: 'Coordenação Dupla Bimanual (2 Pistas)',
        shortTag: 'Bimanual · 2 Mãos',
        summary: 'Controlo simultâneo e independente de dois veículos em faixas sinuosas separadas.',
        instructions:
          'Mantenha ambos os veículos centrados dentro das respetivas vias durante todo o percurso. A mão esquerda guia a via esquerda e a mão direita guia a via direita de forma independente.',
        objective: 'Avaliar coordenação bimanual dissociada, seguimento contínuo e estabilidade motora.',
        controls: 'Esq: Teclas [A] / [D] ou Joystick Esq · Dir: Setas [←] / [→] ou Joystick Dir',
        durationOrTrials: '20 segundos contínuos (60 Hz)',
      },
      {
        id: 'single',
        label: 'Coordenação Simples (1 Pista)',
        shortTag: '1 Pista · Padrão',
        summary: 'Seguimento de precisão de um único veículo ao longo de uma trajetória oscilante.',
        instructions:
          'Conduza o veículo mantendo-o dentro dos limites laterais da faixa enquanto esta oscila lateralmente. Evite pisar as bermas.',
        objective: 'Medir coordenação óculo-manual básica, suavidade de correção e precisão percentual.',
        controls: 'Teclas [A]/[D], Setas [←]/[→], Joystick ou botões táteis no ecrã',
        durationOrTrials: '20 segundos contínuos (60 Hz)',
      },
    ],
  },

  attention: {
    testId: 'attention',
    code: '02',
    title: 'Atenção & Discriminação',
    defaultOptionId: 'colors',
    supportsTenColorsToggle: true,
    options: [
      {
        id: 'colors',
        label: 'Discriminação Cromática (Botões 22mm)',
        shortTag: 'Cores · 10 Ensaios',
        summary: 'Identificação rápida da cor apresentada e resposta imediata no botão correspondente.',
        instructions:
          'Sempre que surgir uma cor no painel central, prima o mais rápido possível o botão correspondente à mesma cor. Responda dentro da janela de 2 segundos.',
        objective: 'Medir tempo de reação de escolha simples, atenção seletiva cromática e taxa de acertos.',
        controls: 'Teclas [1]–[5] (ou [1]–[0] no modo 10 cores) · Mesa ESP32-C3 22mm',
        durationOrTrials: '10 ensaios discriminativos',
      },
      {
        id: 'multiple_dt',
        label: 'Reações Múltiplas Visuo-Auditivas + Pedais',
        shortTag: 'Multi-Estímulo · 14 Ensaios',
        summary: 'Combinação de estímulos visuais cromáticos com sinais sonoros de aceleração e travagem.',
        instructions:
          'Responda aos estímulos visuais nos botões coloridos, mas quando ouvir um som agudo prima o Pedal Acelerador [C] e quando ouvir um som grave prima o Pedal Travão [Z].',
        objective: 'Avaliar tolerância ao stress reativo, processamento multimodal e velocidade de decisão.',
        controls: 'Botões [1]–[5] (ou [1]–[0]) + Pedais [Z] (Travão) / [C] (Acelerador)',
        durationOrTrials: '14 ensaios mistos (visuais + acústicos)',
      },
    ],
  },

  decision: {
    testId: 'decision',
    code: '03',
    title: 'Decisão e Inibição (GO / NO-GO)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Protocolo Sinais Rodoviários (70% GO / 30% NO-GO)',
        shortTag: 'Padrão Europeu',
        summary: 'Resposta de travagem imediata perante sinais de perigo/paragem e inibição perante sinais neutros.',
        instructions:
          'Quando aparecer um sinal de perigo, STOP, proibição ou semáforo vermelho (GO), prima imediatamente o Botão Vermelho [2] ou Espaço. Se surgir um sinal informativo seguro como Passadeira ou Parque (NO-GO), NÃO prima nada.',
        objective: 'Quantificar velocidade de decisão em emergência e controlo inibitório (evitar falsas comissões).',
        controls: 'Tecla [2], [Espaço], Pedal de Travão ou Botão Vermelho 22mm',
        durationOrTrials: '10 sinais (janela máx. 1500 ms por sinal)',
      },
    ],
  },

  memory: {
    testId: 'memory',
    code: '04',
    title: 'Memória Visual & Operacional',
    defaultOptionId: 'colors',
    supportsTenColorsToggle: true,
    options: [
      {
        id: 'colors',
        label: 'Sequência Progressiva de Cores (3 a 7 Passos)',
        shortTag: 'Memória Trabalho',
        summary: 'Memorização e reprodução exata de sequências luminosas de comprimento crescente.',
        instructions:
          'Observe com atenção a ordem pela qual as luzes acendem. Quando surgir a indicação para responder, reproduza exatamente a mesma sequência pela ordem correta.',
        objective: 'Avaliar amplitude da memória de trabalho visuoespacial e retenção sequencial.',
        controls: 'Teclas [1]–[5] (ou [1]–[0] no modo 10 cores) · Clique direto nos botões',
        durationOrTrials: '5 níveis progressivos (3 → 7 passos)',
      },
      {
        id: 'objects',
        label: 'Memória Visual de Objetos em Cena',
        shortTag: 'Reconhecimento · 3 Cenas',
        summary: 'Observação temporizada de uma cena operacional seguida de reconhecimento seletivo.',
        instructions:
          'Durante a fase de estudo, memorize todos os objetos presentes no painel. Quando a cena desaparecer, selecione apenas os objetos que viu, evitando falsos alarmes.',
        objective: 'Medir codificação visual imediata, memória episódica de curto prazo e precisão de evocação.',
        controls: 'Rato / Ecrã tátil para selecionar os objetos recordados e confirmar',
        durationOrTrials: '3 cenas visuais com estudo temporizado',
      },
    ],
  },

  f1_reflex: {
    testId: 'f1_reflex',
    code: '05',
    title: 'Muralha de Reflexos (Pods 60mm)',
    defaultOptionId: 'standard',
    supportsPedalsToggle: true,
    options: [
      {
        id: 'standard',
        label: 'Muralha Padrão (Velocidade Pura)',
        shortTag: '15 Alvos · Ciano',
        summary: 'Extinção rápida dos pods óticos de 60mm ativados aleatoriamente na muralha.',
        instructions:
          'Assim que um pod ótico (ou pedal, se ativo) acender em ciano/âmbar, toque no alvo correspondente o mais rápido possível até completar os 15 alvos.',
        objective: 'Medir velocidade motora explosiva, tempo de resposta periférica e agilidade visuomotora.',
        controls: 'Teclas [Q],[W],[E],[R],[T] (Pods 1–5) + [Z]/[C] (Pedais) ou clique direto',
        durationOrTrials: '15 alvos sequenciais',
      },
      {
        id: 'elite_inhibitory',
        label: 'Muralha Elite com Inibição No-Go',
        shortTag: 'Alta Competição · Engodo',
        summary: 'Alterna alvos rápidos de resposta com engodos vermelhos que exigem travagem motora.',
        instructions:
          'Toque imediatamente nos alvos válidos, mas se o pod acender a VERMELHO (engodo de inibição), NÃO toque e aguarde que apague automaticamente após 1,15 s.',
        objective: 'Avaliar reflexo motor de alta velocidade combinado com inibição de impulso sob pressão.',
        controls: 'Teclas [Q],[W],[E],[R],[T] + [Z]/[C] (se pedais ativos) · Evitar alvos vermelhos',
        durationOrTrials: '15 eventos (inclui engodos No-Go)',
      },
    ],
  },

  nerves: {
    testId: 'nerves',
    code: '06',
    title: 'Pulso Firme & Controlo Motor',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Circuito Metálico de Precisão (30 Segundos)',
        shortTag: 'Fio Elétrico · Stress',
        summary: 'Condução de um anel ao longo de um circuito ondulado sem tocar nas margens.',
        instructions:
          'Desloque o cursor/anel do início até ao fim mantendo-o exatamente sobre a linha central do fio condutor. Cada contacto fora da tolerância regista um erro de tremor.',
        objective: 'Medir firmeza psicomotora, controlo fino da mão e resistência ao tremor sob tensão.',
        controls: 'Rato / Touchpad (movimento contínuo ao longo do percurso)',
        durationOrTrials: '30 segundos máximos por percurso',
      },
    ],
  },

  balance: {
    testId: 'balance',
    code: '07',
    title: 'Equilíbrio Dinâmico (Barra Móvel)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Estabilização Contínua da Esfera (30 Segundos)',
        shortTag: 'Gravidade · 60 Hz',
        summary: 'Compensação contínua da inclinação de uma barra para manter a esfera na zona segura.',
        instructions:
          'Incline a barra para a esquerda ou direita para contrariar o deslize da esfera e mantê-la o máximo de tempo possível dentro da zona verde central.',
        objective: 'Avaliar antecipação cinestésica, microcorreção contínua e estabilidade psicomotora.',
        controls: 'Teclas [A]/[D], Setas [←]/[→] ou Joystick',
        durationOrTrials: '30 segundos contínuos',
      },
    ],
  },

  destination_loc: {
    testId: 'destination_loc',
    code: '08',
    title: 'Localização de Destinos',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Orientação Geográfica em Grelha Urbana',
        shortTag: 'Bússola · 6 Rotas',
        summary: 'Leitura de instruções cardeais (Norte, Sul, Este, Oeste) sobre mapa esquemático.',
        instructions:
          'Leia o ponto de partida e siga mentalmente cada deslocamento indicado pelas direções da bússola (N/S/E/O) até identificar o destino final correto.',
        objective: 'Medir orientação espacial alocêntrica, rotação mental e atenção aos vetores cardeais.',
        controls: 'Clique na opção de destino ou Teclas [1]–[4]',
        durationOrTrials: '6 rotas progressivas',
      },
    ],
  },

  multitask: {
    testId: 'multitask',
    code: '09',
    title: 'Capacidade Multi-Tarefa',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Tripla Tarefa Simultânea (30 Segundos)',
        shortTag: 'Rastreio + Paridade + Travagem',
        summary: 'Execução concorrente de rastreio contínuo, classificação numérica periférica e travagem.',
        instructions:
          'Execute três tarefas em simultâneo: (1) mantenha o marcador centrado com [A]/[D]; (2) classifique os dígitos laterais como Par [1] ou Ímpar [2]; (3) prima [Espaço] de imediato quando surgir o alerta de travagem.',
        objective: 'Avaliar atenção dividida, gestão de carga cognitiva múltipla e resposta a imprevistos.',
        controls: 'Faixa: [A]/[D] · Paridade: [1] Par / [2] Ímpar · Travagem: [Espaço]',
        durationOrTrials: '30 segundos contínuos',
      },
    ],
  },

  comparison_diff: {
    testId: 'comparison_diff',
    code: '10',
    title: 'Comparação / Diferenças',
    defaultOptionId: 'telemetry',
    options: [
      {
        id: 'telemetry',
        label: 'Painéis de Telemetria & Instrumentos',
        shortTag: 'Padrão · 8 Pares',
        summary: 'Inspeção rápida de códigos alfanuméricos, velocímetro, RPM, alertas e matrizes.',
        instructions:
          'Compare minuciosamente o painel da esquerda com o da direita. Indique o mais rápido possível se ambos são exatamente idênticos ou se existe alguma diferença subtil.',
        objective: 'Medir rapidez percetiva, escrutínio de detalhes alfanuméricos e precisão visual.',
        controls: 'Tecla [1] (Exatamente Idênticos) · Tecla [2] (Têm Diferenças)',
        durationOrTrials: '8 pares comparativos',
      },
      {
        id: 'geometric_mosaic',
        label: 'Mosaicos Geométricos (Simetria 8 Eixos)',
        shortTag: 'Sem Viés Linguístico · 8 Pares',
        summary: 'Deteção de assimetrias subtis em padrões radiais de 8 sectores, anel central e vértices.',
        instructions:
          'Inspecione os 8 sectores radiais, a orientação da estrela interior, o núcleo central e os 8 nós periféricos dos dois mosaicos. Decida se são idênticos ou diferentes.',
        objective: 'Avaliar acuidade visual pura e deteção de anomalias espaciais sem interferência linguística.',
        controls: 'Tecla [1] (Exatamente Idênticos) · Tecla [2] (Têm Diferenças)',
        durationOrTrials: '8 pares de simetria radial',
      },
    ],
  },

  zba_anticipation: {
    testId: 'zba_anticipation',
    code: '11',
    title: 'Antecipação Tempo-Movimento (Oclusão)',
    defaultOptionId: 'single_vts',
    options: [
      {
        id: 'single_vts',
        label: 'Oclusão de 1 Objeto em Trajetória',
        shortTag: 'Simples · 8 Ensaios',
        summary: 'Estimativa do instante exato em que um alvo oculto atinge a linha de chegada.',
        instructions:
          'Observe a velocidade do objeto antes de entrar no túnel opaco. Mantendo mentalmente a velocidade constante, prima [Espaço] no momento exato em que prevê que atinja o alvo final.',
        objective: 'Medir perceção de velocidade constante, extrapolação temporal e erro absoluto em ms.',
        controls: 'Tecla [Espaço], [Enter] ou botão no ecrã',
        durationOrTrials: '8 ensaios (velocidades variadas)',
      },
      {
        id: 'dual_dgt',
        label: 'Duplo Cruzamento / Colisão Antecipada',
        shortTag: 'Cruzamento · 4 Ensaios',
        summary: 'Previsão do instante de intersecção simultânea de dois móveis convergentes numa zona cega.',
        instructions:
          'Dois móveis aproximam-se do ponto central por eixos distintos antes de desaparecerem na zona oculta. Prima [Espaço] quando estimar que ambos atingem o ponto de intersecção.',
        objective: 'Avaliar integração velocidade-distância bivetorial e estimativa de ponto de conflito.',
        controls: 'Tecla [Espaço], [Enter] ou botão no ecrã',
        durationOrTrials: '4 cruzamentos (simétricos e assimétricos)',
      },
    ],
  },

  obstacle_check: {
    testId: 'obstacle_check',
    code: '12',
    title: 'Verificação Situação Desempedida',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Inspeção Obrigatória de Origens & Espelhos',
        shortTag: 'Segurança · 8 Cenários',
        summary: 'Controlo procedimental que obriga a verificar todas as direções antes de decidir avançar.',
        instructions:
          'Antes de ordenar «Avançar», inspecione obrigatoriamente todas as zonas solicitadas (esquerda, frente, direita ou espelhos). Só avance se todas estiverem livres; se detetar obstáculo, ordene «Travar».',
        objective: 'Detetar impulsividade operacional e validar o cumprimento rigoroso de rotinas de segurança.',
        controls: 'Clique para inspecionar as zonas e depois selecione [Avançar] ou [Travar]',
        durationOrTrials: '8 cenários de circulação/manobra',
      },
    ],
  },

  sequential_logic: {
    testId: 'sequential_logic',
    code: '13',
    title: 'Encaixe de Figura (Lógica Sequencial)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Matrizes Geométricas Progressivas',
        shortTag: 'Raciocínio · 6 Matrizes',
        summary: 'Dedução da figura em falta por rotação horária, posição do entalhe, preenchimento e paridade.',
        instructions:
          'Analise a evolução das três figuras iniciais (rotação, lados do entalhe, preenchimento e número de pontos) e selecione qual das 4 opções completa logicamente a série.',
        objective: 'Avaliar raciocínio lógico abstrato não-verbal e deteção de regras multiparamétricas.',
        controls: 'Teclas [1]–[4] ou clique direto na figura correta',
        durationOrTrials: '6 matrizes sequenciais',
      },
    ],
  },

  train_driver: {
    testId: 'train_driver',
    code: '14',
    title: 'Perceção para Maquinistas (Ferrovia)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Sinalização Ferroviária + ETCS + Vigilância SIFA',
        shortTag: 'Ferrovia · 8 Cenários',
        summary: 'Interpretação rápida de aspetos ferroviários e ordens de marcha sob vigilância periódica.',
        instructions:
          'Escolha a ação ferroviária correta para cada aspeto de sinal e código ETCS exibido. Sempre que surgir o aviso periódico «SIFA / Homem-Morto», confirme de imediato no botão ou tecla [S].',
        objective: 'Medir reconhecimento de sinalização ferroviária crítica e reação contínua ao pedal SIFA.',
        controls: 'Ações [1]–[4] no painel + confirmação imediata SIFA [S] / botão dedicado',
        durationOrTrials: '8 cenários ferroviários + alertas SIFA',
      },
    ],
  },

  b5ps_personality: {
    testId: 'b5ps_personality',
    code: '15',
    title: 'Inventário Ocupacional 5 Fatores',
    defaultOptionId: 'drivers',
    options: [
      {
        id: 'drivers',
        label: 'Condutores & Transporte Rodoviário',
        shortTag: '15 Situações · Rodoviário',
        summary: 'Perfil comportamental em condução segura, gestão de frustração no trânsito e rigor normativo.',
        instructions:
          'Leia cada situação rodoviária e indique o seu grau de concordância numa escala de 1 (Discordo Totalmente) a 5 (Concordo Totalmente). Responda com sinceridade.',
        objective: 'Traçar o perfil nos 5 Grandes Fatores ocupacionais aplicado à segurança rodoviária.',
        controls: 'Teclas [1]–[5] ou clique direto na escala de Likert',
        durationOrTrials: '15 situações (sem limite de tempo rígido)',
      },
      {
        id: 'weapons_security',
        label: 'Porte de Arma, Forças Policiais & Segurança',
        shortTag: '10 Situações · Crítico',
        summary: 'Avaliação reforçada de autocontrolo emocional, baixa impulsividade e cumprimento de regras.',
        instructions:
          'Avalie cada cenário operacional segundo a sua forma habitual de agir, de 1 a 5. O perfil dá peso superior à estabilidade emocional e ao rigor normativo.',
        objective: 'Rastrear impulsividade, reatividade sob provocação e idoneidade para porte de arma/segurança.',
        controls: 'Teclas [1]–[5] ou clique direto na escala de Likert',
        durationOrTrials: '10 situações específicas de segurança',
      },
      {
        id: 'firefighters_emergency',
        label: 'Bombeiros, Proteção Civil & Emergência',
        shortTag: '10 Situações · Socorro',
        summary: 'Perfil de serenidade sob pressão extrema, trabalho em equipa e adesão a protocolos.',
        instructions:
          'Classifique de 1 a 5 o seu grau de identificação com cada afirmação ligada a missões de socorro, cadeia de comando e pressão temporal.',
        objective: 'Avaliar resiliência emocional em emergência, cooperação e disciplina tática.',
        controls: 'Teclas [1]–[5] ou clique direto na escala de Likert',
        durationOrTrials: '10 situações de emergência',
      },
      {
        id: 'youth_elite',
        label: 'Jovens, Académico & Alta Competição',
        shortTag: '10 Situações · Potencial',
        summary: 'Avaliação de resiliência à derrota, persistência de treino, foco e autocontrolo.',
        instructions:
          'Indique de 1 a 5 em que medida cada afirmação reflete a sua atitude habitual perante desafios académicos, competição desportiva e gestão do erro.',
        objective: 'Identificar maturidade emocional, autorregulação e perfil de desempenho jovem/desportivo.',
        controls: 'Teclas [1]–[5] ou clique direto na escala de Likert',
        durationOrTrials: '10 situações de desempenho',
      },
    ],
  },

  labyrinth: {
    testId: 'labyrinth',
    code: '16',
    title: 'Teste de Labirinto (Entrada / Saída)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: '3 Labirintos Progressivos (Eficiência BFS)',
        shortTag: 'Espacial · 3 Níveis',
        summary: 'Navegação estratégica da entrada até à saída minimizando desvios e colisões com paredes.',
        instructions:
          'Guie o cursor da entrada (E) até à saída (S) pelo caminho mais curto possível sem colidir com os muros. A eficiência é comparada automaticamente com o caminho ótimo matemático.',
        objective: 'Medir planeamento espacial antecipatório, controlo motor fino e capacidade de orientação.',
        controls: 'Setas do teclado [↑] [↓] [←] [→] ou botões direcionais',
        durationOrTrials: '3 labirintos de complexidade crescente',
      },
    ],
  },

  poker_dice: {
    testId: 'poker_dice',
    code: '17',
    title: 'Concentração & Lógica (Dados / Chouma / 3-Bits)',
    defaultOptionId: 'logical_dice',
    options: [
      {
        id: 'logical_dice',
        label: 'Dados Lógicos (Formas ▲●■◆ & Valores 1–6)',
        shortTag: 'Dados Geométricos · 6 Desafios',
        summary: 'Dedução de sequências e filtragem seletiva de atributos sem referências a jogos de azar.',
        instructions:
          'Leia a regra no topo de cada desafio (sequência numérica/geométrica ou regra seletiva de cor e forma) e selecione o bloco correto de 1 a 4.',
        objective: 'Avaliar concentração seletiva, memória operacional e aplicação de regras conjuntivas.',
        controls: 'Teclas [1]–[4] ou clique direto no bloco escolhido',
        durationOrTrials: '6 desafios lógicos',
      },
      {
        id: 'chouma_binary',
        label: 'Contagem Chouma & Lógica Binária 3-Bits',
        shortTag: 'Subitização & Bits · 6 Desafios',
        summary: 'Cálculo instantâneo com hastes de contagem Chouma (base-5) e lógica posicional de 3 bits.',
        instructions:
          'Nos blocos Chouma, a barra âmbar superior vale 5 e cada haste ciano vertical vale 1. Nos blocos binários de 3 bits, a barra contínua vale 1 e a barra partida vale 0. Aplique a regra pedida em cada ronda.',
        objective: 'Medir subitização quantitativa não-árabe, flexibilidade simbólica e lógica binária posicional.',
        controls: 'Teclas [1]–[4] ou clique direto no bloco escolhido',
        durationOrTrials: '6 desafios (Chouma, 3-Bits e conversão cruzada)',
      },
    ],
  },

  work_cognitive: {
    testId: 'work_cognitive',
    code: '18',
    title: 'Competência Cognitiva Operacional',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Classificação Dinâmica com Mudança de Regra',
        shortTag: 'Flexibilidade · 8 Ordens',
        summary: 'Despacho rápido de guias logísticas perante alterações frequentes do critério ativo.',
        instructions:
          'Observe atentamente a REGRA ATIVA destacada no topo (Prioridade de Carga, Protocolo de Segurança ADR ou Turno) porque o critério muda durante a prova. Classifique cada guia conforme a regra em vigor.',
        objective: 'Avaliar flexibilidade cognitiva (task-switching), leitura rápida e prevenção de erro perseverativo.',
        controls: 'Teclas [1]–[3] ou clique nos botões de despacho',
        durationOrTrials: '8 ordens operacionais',
      },
    ],
  },

  cogbat_planning: {
    testId: 'cogbat_planning',
    code: '19',
    title: 'Planeamento Executivo (Torre 3 Hastes)',
    defaultOptionId: 'standard',
    options: [
      {
        id: 'standard',
        label: 'Reorganização de Discos com Capacidade Limitada',
        shortTag: 'Executivo · 5 Níveis',
        summary: 'Planeamento prévio e resolução no menor número de jogadas possível entre 3 hastes.',
        instructions:
          'Antes de efetuar a 1.ª jogada, planeie mentalmente a sequência para igualar a configuração-alvo. Só pode mover um disco de cada vez para hastes com espaço livre.',
        objective: 'Medir latência de planeamento pré-motor (tempo antes do 1.º toque) e excesso de movimentos.',
        controls: 'Clique na haste de origem e depois na haste de destino (ou teclas [1]–[3])',
        durationOrTrials: '5 níveis de dificuldade progressiva',
      },
    ],
  },

  vigilance_monotony: {
    testId: 'vigilance_monotony',
    code: '20',
    title: 'Atenção Concentrada & Monotonia',
    defaultOptionId: 'monotony',
    options: [
      {
        id: 'monotony',
        label: 'Resistência à Monotonia (Sinal Raro)',
        shortTag: 'Vigilância · 24 Pulsos',
        summary: 'Monitorização de um pulso regular repetitivo para detetar saltos âmbar duplos raros.',
        instructions:
          'Mantenha o foco no ritmo contínuo. Prima [Espaço] APENAS quando ocorrer um SALTO ÂMBAR DUPLO. Evite carregar nos pulsos normais para não gerar falsos alarmes.',
        objective: 'Quantificar vigilância sustentada e queda de desempenho por fadiga (1.ª metade vs 2.ª metade).',
        controls: 'Tecla [Espaço] ou botão central de deteção',
        durationOrTrials: '24 pulsos contínuos (~28 segundos)',
      },
      {
        id: 'd2_concentrated',
        label: 'Atenção Concentrada Seletiva (Grelha CSC)',
        shortTag: 'Cancelamento · 40 Segundos',
        summary: 'Pesquisa visual rápida numa matriz de 36 símbolos geométricos para selecionar apenas os alvos.',
        instructions:
          'Marque na grelha APENAS os QUADRADOS que tenham exatamente 2 traços no total (em cima + em baixo: 2+0, 1+1 ou 0+2). Ignore todos os losangos e quadrados com outro número de traços.',
        objective: 'Avaliar velocidade de exploração visual, atenção seletiva concentrada e índice líquido de acertos.',
        controls: 'Clique direto nas células-alvo e prima [Concluir] (ou aguarde o fecho aos 40 s)',
        durationOrTrials: 'Grelha de 36 símbolos · 40 segundos',
      },
    ],
  },

  addiction_risk_igt: {
    testId: 'addiction_risk_igt',
    code: '21',
    title: 'Risco & Impulsividade (Adições)',
    defaultOptionId: 'igt',
    options: [
      {
        id: 'igt',
        label: 'Tomada de Risco Probabilístico (Conjuntos A–D)',
        shortTag: 'Aversão Risco · 20 Escolhas',
        summary: 'Aprendizagem implícita de contingências de ganho imediato elevado vs segurança a longo prazo.',
        instructions:
          'Em cada jogada, selecione um dos 4 conjuntos (A, B, C ou D) para acumular o maior saldo de pontos possível. Alguns conjuntos dão ganhos altos iniciais mas penalizações pesadas ocultas; descubra quais são vantajosos.',
        objective: 'Medir preferência por recompensa imediata arriscada vs tomada de decisão vantajosa a longo prazo.',
        controls: 'Teclas [1]–[4] ou clique direto nos conjuntos A, B, C ou D',
        durationOrTrials: '20 decisões sequenciais',
      },
      {
        id: 'delay_discounting',
        label: 'Desconto Temporal (Imediato vs Diferido)',
        shortTag: 'Autocontrolo · 8 Escolhas',
        summary: 'Trade-off direto entre um benefício menor imediato hoje e uma recompensa superior futura.',
        instructions:
          'Em cada par apresentado, escolha honestamente entre receber um valor menor de imediato ou aguardar pelo prazo indicado para obter um valor superior.',
        objective: 'Estimar o coeficiente de desconto hiperbólico (k) e o índice de autocontrolo intertemporal.',
        controls: 'Tecla [1] (Imediato) · Tecla [2] (Diferido) ou clique nos cartões',
        durationOrTrials: '8 escolhas intertemporais',
      },
    ],
  },

  clinical_stroop_sst: {
    testId: 'clinical_stroop_sst',
    code: '22',
    title: 'Conflito Cromático & Sinal Paragem (SSRT)',
    defaultOptionId: 'stroop',
    supportsAddictionCueDomain: true,
    options: [
      {
        id: 'stroop',
        label: 'Conflito Cor-Palavra & Viés de Craving (11 Perfis)',
        shortTag: 'Interferência & Craving',
        summary: 'Nomeação da cor da tinta ignorando palavras incongruentes e pistas do perfil aditivo escolhido.',
        instructions:
          'Identifique rapidamente a COR DA TINTA com que a palavra está escrita, ignorando o significado lido. O teste mede o custo de interferência e o atraso atencional causado pelas pistas do domínio selecionado.',
        objective: 'Avaliar controlo inibitório cognitivo e viés atencional específico a substâncias ou comportamentos.',
        controls: 'Teclas [1]–[4] ou clique nos botões de cor (Vermelho, Azul, Verde, Âmbar)',
        durationOrTrials: '16 estímulos (neutros, incongruentes e pistas)',
      },
      {
        id: 'ssrt',
        label: 'Stop-Signal Task Adaptativa (SSRT)',
        shortTag: 'Inibição Motora · SSD',
        summary: 'Cancelamento imediato de uma resposta motora já iniciada quando surge o sinal de paragem.',
        instructions:
          'Prima rapidamente a seta correspondente à direção indicada (← ou →). Porém, se surgir um sinal VERMELHO DE PARAGEM após a seta, trave o dedo e NÃO prima nenhuma tecla.',
        objective: 'Medir o Tempo de Reação ao Sinal de Paragem (SSRT) com escada adaptativa de atraso (SSD).',
        controls: 'Setas [←] / [→] · Inibir totalmente quando surgir sinal vermelho',
        durationOrTrials: '16 ensaios adaptativos',
      },
    ],
  },

  vocational_aptitude: {
    testId: 'vocational_aptitude',
    code: '23',
    title: 'Orientação Vocacional & Potencial',
    defaultOptionId: 'riasec',
    options: [
      {
        id: 'riasec',
        label: 'Inventário Vocacional 6 Eixos (Perfil Ocupacional)',
        shortTag: '6 Eixos · 12 Itens',
        summary: 'Levantamento estruturado de interesses em 6 dimensões: Prático, Analítico, Criativo, Social, Empreendedor e Metódico.',
        instructions:
          'Classifique cada atividade de 1 (Nada a ver comigo) a 5 (Forte identificação) para gerar o código vocacional de 3 letras mais ajustado ao seu perfil.',
        objective: 'Apoiar orientação escolar, pré-universitária e reconversão profissional baseada em 6 eixos.',
        controls: 'Teclas [1]–[5] ou clique direto na escala de interesse',
        durationOrTrials: '12 afirmações de perfil',
      },
      {
        id: 'aptitude_reasoning',
        label: 'Aptidão Multidimensional & Potencial Jovens',
        shortTag: 'Numérico/Verbal/Espacial · 8 Itens',
        summary: 'Problemas cronometrados de raciocínio lógico-numérico, analogia verbal e dedução espacial.',
        instructions:
          'Resolva cada questão de raciocínio selecionando a única opção correta entre as 4 alternativas apresentadas. A prova regista precisão e rapidez média de resolução.',
        objective: 'Aferir potencial cognitivo multissetorial para jovens e candidatos técnicos/superiores.',
        controls: 'Teclas [1]–[4] ou clique direto na resposta',
        durationOrTrials: '8 desafios multidimensionais',
      },
    ],
  },

  mot_ufov: {
    testId: 'mot_ufov',
    code: '24',
    title: 'Rastreio Dinâmico MOT & Campo Visual (CVF)',
    defaultOptionId: 'mot',
    options: [
      {
        id: 'mot',
        label: 'Rastreio de Múltiplos Alvos Móveis (MOT)',
        shortTag: 'Atenção Dividida · 4 Rondas',
        summary: 'Seguimento simultâneo de 3 a 4 esferas-alvo entre 8 esferas idênticas em movimento contínuo.',
        instructions:
          'Fixe as esferas que piscam inicialmente em ciano. Quando todas ficarem iguais e começarem a mover-se, acompanhe-as visualmente em paralelo e selecione-as quando pararem.',
        objective: 'Avaliar capacidade máxima de atenção dividida dinâmica (fundamental em desporto, aviação e condução).',
        controls: 'Clique nas esferas-alvo após a paragem do movimento',
        durationOrTrials: '4 rondas progressivas (3 → 4 alvos)',
      },
      {
        id: 'ufov',
        label: 'Campo Visual Funcional (CVF · Dupla Tarefa)',
        shortTag: 'Periferia · 8 Rondas',
        summary: 'Discriminação de veículo central em simultâneo com localização de flash periférico em 8 sectores.',
        instructions:
          'Mantenha o olhar no centro: identifique se aparece um CARRO ou um CAMIÃO no centro E memorize em qual dos 8 sectores periféricos surgiu o sinal luminoso breve.',
        objective: 'Medir amplitude útil do campo visual funcional sob carga atencional central.',
        controls: 'Clique primeiro na categoria central e depois no sector periférico correto',
        durationOrTrials: '8 flashes de duração decrescente',
      },
    ],
  },

  digital_compulsion: {
    testId: 'digital_compulsion',
    code: '25',
    title: 'Compulsão Digital, Ecrãs & Reversão',
    defaultOptionId: 'notification_hijack',
    supportsDigitalContext: true,
    options: [
      {
        id: 'notification_hijack',
        label: 'Sequestro Atencional por Notificações',
        shortTag: 'Ecrãs & Impulso · 16 Ensaios',
        summary: 'Execução de tarefa focal ignorando alertas e iscos visuais do contexto digital escolhido.',
        instructions:
          'Responda rapidamente à forma geométrica solicitada no centro usando [1] Triângulo, [2] Quadrado ou [3] Círculo. IGNORE completamente quaisquer notificações, promoções ou alertas que surjam no ecrã.',
        objective: 'Quantificar captura atencional involuntária (viés em ms) e cliques impulsivos em iscos digitais.',
        controls: 'Teclas [1] (▲), [2] (■), [3] (●) · Nunca clicar nos alertas distratores',
        durationOrTrials: '16 ensaios no contexto selecionado',
      },
      {
        id: 'reversal_learning',
        label: 'Aprendizagem por Reversão (Perseveração)',
        shortTag: 'Flexibilidade · 20 Jogadas',
        summary: 'Adaptação comportamental quando um hábito inicialmente recompensado passa a dar perda.',
        instructions:
          'Descubra qual dos dois canais (A ou B) é mais vantajoso ao longo das jogadas. Atenção: a regra inverte-se a meio da prova; adapte a sua escolha assim que notar perdas repetidas.',
        objective: 'Detetar rigidez comportamental e erros perseverativos típicos de condutas compulsivas repetitivas.',
        controls: 'Tecla [1] (Canal A) · Tecla [2] (Canal B) ou clique direto',
        durationOrTrials: '20 jogadas (reversão oculta à 9.ª jogada)',
      },
    ],
  },
};

export function getBriefingOption(
  testId: TestId,
  selectedMode?: string
): TestBriefingOption {
  const spec = TEST_BRIEFINGS[testId];
  return (
    spec.options.find((opt) => opt.id === selectedMode) ??
    spec.options.find((opt) => opt.id === spec.defaultOptionId) ??
    spec.options[0]
  );
}

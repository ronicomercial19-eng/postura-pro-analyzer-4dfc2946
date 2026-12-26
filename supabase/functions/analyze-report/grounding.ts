// Ancoragem do relatório da IA nos achados medidos.
// Problema que resolve: a IA recebia só {key:"PEP14", direction, severity}, sem o nome do código,
// e inventava o significado (ex.: "PEP14 = Pelvic Drift", quando PEP14 = Projeção Anterior de Cabeça).

export const FLAG_NAMES: Record<string, string> = {
  PEP01: 'Pé Pronado', PEP02: 'Pé Supinado', PEP03: 'Pé Plano', PEP04: 'Joelho Valgo', PEP05: 'Joelho Varo',
  PEP06: 'Hiperextensão de Joelho', PEP07: 'Anteversão Pélvica', PEP08: 'Retroversão Pélvica',
  PEP09: 'Hiperlordose Lombar', PEP10: 'Retificação Lombar', PEP11: 'Hipercifose Torácica',
  PEP12: 'Protração de Ombros', PEP13: 'Elevação de Ombro', PEP14: 'Projeção Anterior de Cabeça',
  PEP15: 'Escoliose Estrutural', PEP16: 'Valgo de Cotovelo', PEP17: 'Drop do Navicular',
  PEP18: 'Umbigo Desviado', PEP19: 'Triângulo de Tales Assimétrico',
  DYN01: 'Valgo Dinâmico', DYN02: 'Rotação Interna do Fêmur', DYN03: 'Compensação Lombar no Agachamento',
  DYN04: 'Trendelenburg Positivo', DYN05: 'Desequilíbrio em Perna Única',
  TES01: 'Adams Positivo', TES02: 'Thomas Positivo', TES03: 'Ober Positivo', TES04: 'Flexão Anterior Limitada',
  TES05: 'Rotação Cervical Limitada', TES06: 'Teste do Calço Positivo', TES07: 'Short Foot Test Positivo',
  TES08: 'Ritmo Escapular Alterado',
  DOR01: 'Dor Lombar Grau 1', DOR02: 'Dor Lombar Grau 2', DOR03: 'Dor Lombar Grau 3', DOR04: 'Dor Joelho Anterior',
  DOR05: 'Dor Joelho Medial', DOR06: 'Dor Cervical', DOR07: 'Dor Ombro',
  NM01: 'Edema', NM02: 'Formigamento', NM03: 'Inflamação Sistêmica', NM04: 'Sensibilidade Nervosa',
  CTX01: 'Calçado Instável', CTX02: 'Idade acima de 70', CTX03: 'Retrolistese', CTX04: 'Osteopenia', CTX05: 'Pé Rodado 10h10',
  LES01: 'Ruptura de LCA', LES02: 'Joanete (Hallux Valgus)', LES03: 'Bursite',
};

// Quais achados sustentam cada marca do GPS biomecânico (usado no modo Express).
const GPS_SUPPORT: Record<string, string[]> = {
  retrope_valgo: ['PEP01', 'PEP03', 'PEP04', 'PEP17'],
  pelvic_drift: ['PEP07', 'PEP08', 'PEP09', 'PEP10', 'PEP19', 'DYN04', 'DYN03'],
  valgo_dinamico: ['DYN01', 'PEP04'],
  hiperlordose: ['PEP09', 'PEP07'],
  hipercifose: ['PEP11'],
  stiffness_pe: ['CTX01', 'PEP01', 'PEP03', 'PEP17', 'TES07'],
};

// Sinais que, pela regra do sistema, exigem modo SHIELD.
const SHIELD_CODES = ['NM01', 'NM02', 'NM03', 'NM04', 'CTX03', 'LES01'];

export const codeOf = (k: unknown): string => {
  const m = String(k ?? '').toUpperCase().match(/\b([A-Z]{2,4}\d{2})\b/);
  return m ? m[1] : '';
};

export const isExpress = (context: any): boolean => String(context?.objective ?? '').trim() === 'Análise rápida';

const unknownish = (v: unknown) => !v || /n[ãa]o[_ ]?informad|desconhecid/i.test(String(v));
export const ctxValue = (v: unknown): string => (unknownish(v) ? 'desconhecido (NÃO é achado nem fator de risco)' : String(v));

export function enrichFindings(findings: any): any[] {
  return (Array.isArray(findings) ? findings : []).map((f: any) => {
    const code = codeOf(f?.key ?? f?.finding_key ?? f?.code);
    const rawKey = String(f?.key ?? f?.finding_key ?? f?.code ?? '');
    return {
      codigo: code || rawKey,
      nome: FLAG_NAMES[code] || f?.name || rawKey || 'achado sem nome',
      severidade_1a4: f?.severity ?? null,
      confianca_0a1: f?.confidence ?? null,
      vista_da_foto: f?.direction ?? null, // vista em que foi detectado; NÃO é a direção clínica do desvio
    };
  });
}

// Coordenadas de pontos do corpo não são métricas clínicas: só atrapalham a IA.
export const sanitizeMetrics = (metrics: any): any[] =>
  (Array.isArray(metrics) ? metrics : []).filter((m: any) => !String(m?.key ?? '').startsWith('keypoint_'));

export function patientBlock(clientData: any, express: boolean): string {
  if (express) {
    return 'Dados demográficos NÃO informados (modo Express). Não cite idade, altura, peso nem esporte.';
  }
  return JSON.stringify(clientData || {}, null, 2);
}

export const COHERENCE_RULES = `
COERÊNCIA OBRIGATÓRIA ENTRE ACHADOS E CONCLUSÃO:
1. O diagnóstico (macro_diagnosis), o resumo clínico, o GPS e os blocos A/B/C devem derivar SOMENTE dos ACHADOS fornecidos, usando exatamente os nomes dos códigos listados. Nunca atribua a um código um significado diferente do nome dado.
2. Não afirme padrões que não tenham achado correspondente. Exemplo: se o achado é "Projeção Anterior de Cabeça" (PEP14), a conclusão trata de cabeça e coluna cervical, NÃO de pelve.
3. Informação "desconhecida" ou "não informada" (calçado, dor, idade, esporte, superfície) NÃO é achado e NÃO é fator de risco. Nunca justifique conclusão com ausência de informação.
4. Nunca cite idade, altura, peso ou esporte se não foram informados.
5. "vista_da_foto" indica em qual foto o achado foi detectado; não é direção anatômica do desvio.
6. A gravidade da conclusão deve acompanhar a severidade dos achados: severidade máxima 1-2 = risco baixo; 3 = risco moderado; 4 = risco alto e encaminhamento. O modo SHIELD só vale com dor acima de 3/10, edema, formigamento ou sinal de alerta.
7. As métricas HUD (IEP, EA, PTS, TNS) não são medidas diretamente por foto: são estimativas conservadoras, coerentes com os achados.
8. Em findings_analysis, inclua apenas os achados fornecidos.`;

export function normalizeReport(report: any, findings: any[], pain: any, express: boolean) {
  const adjustments: string[] = [];
  if (!report || typeof report !== 'object') return { report, adjustments };

  const given = (Array.isArray(findings) ? findings : []).map((f: any) => ({ f, code: codeOf(f?.key ?? f?.finding_key ?? f?.code) }));
  const codes = new Set(given.map(g => g.code).filter(Boolean));
  const sevOf = (f: any) => (typeof f?.severity === 'number' ? f.severity : 0);

  // 1) findings_analysis só com os achados fornecidos (a IA inventava chaves como "PEP14 - Pelvic Drift").
  if (Array.isArray(report.findings_analysis)) {
    const byCode = new Map<string, any>();
    report.findings_analysis.forEach((a: any) => { const c = codeOf(a?.key); if (c && codes.has(c) && !byCode.has(c)) byCode.set(c, a); });
    const rebuilt = given.map(({ f, code }) => {
      const a = byCode.get(code);
      return {
        key: String(f?.key ?? code),
        direction: ['anterior', 'posterior', 'medial', 'lateral'].includes(f?.direction) ? f.direction : (a?.direction ?? 'anterior'),
        severity: sevOf(f) || a?.severity || 1,
        confidence: typeof f?.confidence === 'number' ? f.confidence : (a?.confidence ?? 0.8),
        clinical_note: a?.clinical_note || `${FLAG_NAMES[code] || f?.key}: achado detectado automaticamente na análise por foto.`,
      };
    });
    if (rebuilt.length !== report.findings_analysis.length) adjustments.push('findings_analysis limitado aos achados fornecidos');
    report.findings_analysis = rebuilt;
  }

  // 2) GPS biomecânico: no Express só existem achados de foto, então marca sem achado correspondente é invenção.
  if (express && report.biomech_gps && typeof report.biomech_gps === 'object') {
    Object.entries(GPS_SUPPORT).forEach(([field, supporters]) => {
      const g = report.biomech_gps[field];
      if (g?.detected && !supporters.some(c => codes.has(c))) {
        report.biomech_gps[field] = { ...g, detected: false, severity: 0 };
        adjustments.push(`GPS ${field} removido: sem achado que o sustente`);
      }
    });
  }

  // 3) Risco acompanha a severidade máxima dos achados (4 = alto, 3 = moderado, <=2 = baixo).
  const maxSev = given.reduce((m, { f }) => Math.max(m, sevOf(f)), 0);
  const ra = report.risk_assessment;
  if (ra && typeof ra.overall_score === 'number') {
    const before = ra.overall_score;
    if (maxSev >= 4) ra.overall_score = Math.max(ra.overall_score, 71);
    else if (maxSev === 3) ra.overall_score = Math.min(70, Math.max(ra.overall_score, 41));
    else ra.overall_score = Math.min(ra.overall_score, 40);
    if (ra.overall_score !== before) adjustments.push(`risco geral ${before} -> ${ra.overall_score} (severidade máxima ${maxSev})`);
  }

  // 4) Modo operacional segue os fail-safes do sistema.
  const painLevel = Number(pain?.intensity ?? 0) || 0;
  const mustShield = painLevel > 3 || SHIELD_CODES.some(c => codes.has(c));
  if (mustShield && report.operational_mode !== 'SHIELD') {
    adjustments.push(`modo ${report.operational_mode} -> SHIELD (dor ${painLevel}/10 ou sinal de alerta)`);
    report.operational_mode = 'SHIELD';
  } else if (!mustShield && report.operational_mode === 'SHIELD') {
    adjustments.push('modo SHIELD -> MIXED (sem dor acima de 3, edema, formigamento ou alerta)');
    report.operational_mode = 'MIXED';
  }

  return { report, adjustments };
}

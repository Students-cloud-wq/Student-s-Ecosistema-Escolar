import { GoogleGenAI, Type } from '@google/genai';
import { QuizQuestionItem } from '../types';

interface GenerateQuizParams {
  topic: string;
  subjectName?: string;
  difficulty: 'Fácil' | 'Medio' | 'Avanzado';
  questionCount?: number;
  existingQuestionTexts?: string[];
}

// Broad academic question bank by topic/discipline with varied questions
const CURATED_DISCIPLINE_BANKS: Record<string, QuizQuestionItem[]> = {
  biologia: [
    {
      id: 'fb-bio-1',
      question: '¿Qué organelo celular es conocido como la central energética donde ocurre la respiración celular y síntesis de ATP?',
      options: ['Mitocondria', 'Ribosoma', 'Aparato de Golgi', 'Lisosoma'],
      correctOptionIndex: 0,
      hint: 'Posee doble membrana y su propio material genético circular.',
      explanation: 'Las mitocondrias producen la mayor parte del ATP celular a través del ciclo de Krebs y la fosforilación oxidativa.'
    },
    {
      id: 'fb-bio-2',
      question: 'En la molécula de ADN, ¿cuál es la base nitrogenada complementaria a la Adenina?',
      options: ['Citosina', 'Guanina', 'Timina', 'Uracilo'],
      correctOptionIndex: 2,
      hint: 'En el ARN sería Uracilo, pero en el ADN es otra base pirimidínica.',
      explanation: 'La Adenina forma dos puentes de hidrógeno con la Timina en la doble hélice del ADN.'
    },
    {
      id: 'fb-bio-3',
      question: '¿Cuál es el proceso mediante el cual las células somáticas se dividen manteniendo constante el número de cromosomas?',
      options: ['Meiosis', 'Mitosis', 'Gametogénesis', 'Fisión binaria'],
      correctOptionIndex: 1,
      hint: 'Ocurre en células somáticas para crecimiento y reparación de tejidos.',
      explanation: 'La mitosis produce dos células hijas genéticamente idénticas con el mismo número de cromosomas (2n).'
    },
    {
      id: 'fb-bio-4',
      question: '¿Cuál es la función principal de los estomas en las hojas de las plantas?',
      options: ['Absorber minerales del suelo', 'Regular el intercambio gaseoso (CO₂/O₂) y la transpiración', 'Sintetizar almidón en la raíz', 'Proteger contra herbívoros'],
      correctOptionIndex: 1,
      hint: 'Son pequeños poros microscópicos regulados por células oclusivas.',
      explanation: 'Los estomas permiten la entrada de CO₂ para la fotosíntesis y la salida de vapor de agua y oxígeno.'
    },
    {
      id: 'fb-bio-5',
      question: '¿En qué nivel de la cadena trófica se ubican los organismos fotosintetizadores autótrofos?',
      options: ['Consumidores primarios', 'Productores primarios', 'Descomponedores', 'Consumidores terciarios'],
      correctOptionIndex: 1,
      hint: 'Transforman la energía solar en energía química asimilable.',
      explanation: 'Los productores primarios (plantas, algas y cianobacterias) son la base energética de los ecosistemas.'
    },
    {
      id: 'fb-bio-6',
      question: '¿Cuál es la principal función de los ribosomas en la célula?',
      options: ['Síntesis de proteínas', 'Digestión intracelular', 'Almacenamiento de lípidos', 'Replicación del ADN'],
      correctOptionIndex: 0,
      hint: 'Traducen el ARN mensajero en cadenas de aminoácidos.',
      explanation: 'Los ribosomas ensamblan aminoácidos según el código genético para formar proteínas.'
    },
    {
      id: 'fb-bio-7',
      question: '¿Qué tipo de relación ecológica simbiótica beneficia a ambas especies involucradas?',
      options: ['Parasitismo', 'Comensalismo', 'Mutualismo', 'Competencia'],
      correctOptionIndex: 2,
      hint: 'Un ejemplo clásico es la polinización entre abejas y flores.',
      explanation: 'En el mutualismo ambas especies obtienen ventajas biológicas mutuas.'
    },
    {
      id: 'fb-bio-8',
      question: '¿Qué pigmento vegetal es el principal responsable de la absorción lumínica en la fotosíntesis?',
      options: ['Caroteno', 'Clorofila', 'Xantofila', 'Antocianina'],
      correctOptionIndex: 1,
      hint: 'Confiere el característico color verde a las hojas.',
      explanation: 'La clorofila absorbe luz en las longitudes de onda azul y roja reflejando el verde.'
    }
  ],
  matematicas: [
    {
      id: 'fb-mat-1',
      question: 'En un triángulo rectángulo con catetos de 6 cm y 8 cm, ¿cuál es la longitud de la hipotenusa?',
      options: ['10 cm', '14 cm', '12 cm', '100 cm'],
      correctOptionIndex: 0,
      hint: 'Aplica el teorema de Pitágoras: h = √(a² + b²).',
      explanation: '6² + 8² = 36 + 64 = 100. La raíz cuadrada de 100 es 10 cm.'
    },
    {
      id: 'fb-mat-2',
      question: '¿Cuál es la derivada de la función f(x) = 3x² + 5x - 7 respecto a x?',
      options: ['6x + 5', '3x + 5', '6x² + 5', '6x - 7'],
      correctOptionIndex: 0,
      hint: 'Usa la regla de la potencia: d/dx(xⁿ) = n·xⁿ⁻¹.',
      explanation: 'La derivada de 3x² es 6x, la de 5x es 5, y la constante -7 es 0, resultando 6x + 5.'
    },
    {
      id: 'fb-mat-3',
      question: '¿Cuál es el valor del logaritmo en base 10 de 1000 (log₁₀ 1000)?',
      options: ['1', '2', '3', '10'],
      correctOptionIndex: 2,
      hint: '¿A qué exponente debes elevar 10 para obtener 1000? 10³ = 1000.',
      explanation: 'Como 10³ = 1000, log₁₀(1000) = 3.'
    },
    {
      id: 'fb-mat-4',
      question: 'En probabilidad simple, ¿cuál es la probabilidad de obtener un número par al lanzar un dado estándar de 6 caras?',
      options: ['1/6', '1/3', '1/2 (50%)', '2/3'],
      correctOptionIndex: 2,
      hint: 'Los números pares posibles son {2, 4, 6}.',
      explanation: 'Hay 3 casos favorables entre 6 casos totales: 3/6 = 1/2 (50%).'
    },
    {
      id: 'fb-mat-5',
      question: '¿Cuál es la pendiente de una recta perpendicular a otra recta que tiene pendiente m = 2?',
      options: ['-1/2', '2', '-2', '1/2'],
      correctOptionIndex: 0,
      hint: 'Dos rectas perpendiculares cumplen m₁ · m₂ = -1.',
      explanation: 'Si m₁ = 2, entonces m₂ = -1/2.'
    },
    {
      id: 'fb-mat-6',
      question: '¿Cuál es la solución de la ecuación lineal 4x - 8 = 16?',
      options: ['x = 4', 'x = 6', 'x = 8', 'x = 2'],
      correctOptionIndex: 1,
      hint: 'Suma 8 a ambos lados y luego divide entre 4.',
      explanation: '4x = 24 => x = 24 / 4 = 6.'
    },
    {
      id: 'fb-mat-7',
      question: '¿Cuánto suman los ángulos interiores de cualquier triángulo en geometría plana euclidiana?',
      options: ['90°', '180°', '270°', '360°'],
      correctOptionIndex: 1,
      hint: 'Es una propiedad fundamental de la geometría euclidiana.',
      explanation: 'La suma de los ángulos internos de todo triángulo en el plano euclidiano siempre es 180°.'
    },
    {
      id: 'fb-mat-8',
      question: 'Si una función f(x) tiene f\'(x) > 0 en todo un intervalo, ¿qué indica esto sobre la función?',
      options: ['Es decreciente', 'Es estrictamente creciente', 'Es cóncava hacia abajo', 'Es una constante'],
      correctOptionIndex: 1,
      hint: 'La derivada representa la tasa de cambio instantánea.',
      explanation: 'Una derivada positiva indica que la pendiente es positiva y por tanto la función crece.'
    }
  ],
  sociales: [
    {
      id: 'fb-soc-1',
      question: '¿En qué año se proclamó la Constitución Política vigente de Colombia que consagró el Estado Social de Derecho?',
      options: ['1886', '1910', '1991', '2000'],
      correctOptionIndex: 2,
      hint: 'Redactada por la Asamblea Nacional Constituyente.',
      explanation: 'La Constitución de 1991 transformó la institucionalidad colombiana e introdujo la Acción de Tutela.'
    },
    {
      id: 'fb-soc-2',
      question: '¿Cuál de las siguientes es una rama del poder público en la República de Colombia?',
      options: ['Rama Financiera', 'Rama Judicial', 'Rama Electoral', 'Rama Diplomática'],
      correctOptionIndex: 1,
      hint: 'Se encarga de administrar justicia y hacer cumplir las leyes.',
      explanation: 'Las tres ramas del poder público son: Ejecutiva, Legislativa y Judicial.'
    },
    {
      id: 'fb-soc-3',
      question: '¿Qué mecanismo constitucional permite a cualquier ciudadano exigir ante un juez la protección inmediata de sus derechos fundamentales?',
      options: ['Habeas Data', 'Acción de Tutela', 'Petición Tributaria', 'Referendo'],
      correctOptionIndex: 1,
      hint: 'Artículo 86 de la Constitución Nacional de 1991.',
      explanation: 'La Acción de Tutela protege de forma expedita los derechos fundamentales vulnerados o amenazados.'
    },
    {
      id: 'fb-soc-4',
      question: '¿En qué continente tuvo lugar la Revolución Industrial iniciada en el siglo XVIII?',
      options: ['América', 'Europa', 'Asia', 'África'],
      correctOptionIndex: 1,
      hint: 'Inició específicamente en el Reino Unido con la máquina de vapor.',
      explanation: 'La Revolución Industrial surgió en Gran Bretaña (Europa) y transformó los métodos de producción.'
    }
  ],
  lenguaje: [
    {
      id: 'fb-len-1',
      question: '¿Cuál es la figura literaria que consiste en una exageración intencional de la realidad?',
      options: ['Metáfora', 'Hipérbole', 'Personificación', 'Símil'],
      correctOptionIndex: 1,
      hint: 'Ejemplo: "Tengo un hambre que me comería una ballena".',
      explanation: 'La hipérbole magnifica o disminuye de manera desmedida lo que se dice para causar mayor impacto expresivo.'
    },
    {
      id: 'fb-len-2',
      question: 'En un texto argumentativo, ¿cómo se denomina la idea principal que el autor busca defender o demostrar?',
      options: ['Tesis', 'Contraejemplo', 'Conclusión incidental', 'Bibliografía'],
      correctOptionIndex: 0,
      hint: 'Es la postura fundamental sostenida por argumentos.',
      explanation: 'La tesis es la afirmación central que sustenta toda la estructura argumentativa del ensayo o discurso.'
    },
    {
      id: 'fb-len-3',
      question: '¿Qué tipo de palabras llevan el acento ortográfico (tilde) en la penúltima sílaba cuando NO terminan en N, S o vocal?',
      options: ['Agudas', 'Graves o Llanas', 'Esdrújulas', 'Sobresdrújulas'],
      correctOptionIndex: 1,
      hint: 'Ejemplos: árbol, lápiz, cóndor.',
      explanation: 'Las palabras graves llevan tilde cuando terminan en cualquier consonante distinta de N o S.'
    },
    {
      id: 'fb-len-4',
      question: '¿Qué función del lenguaje predomina en un poema lírico centrado en los sentimientos del emisor?',
      options: ['Función emotiva o expresiva', 'Función fática', 'Función metalingüística', 'Función conativa'],
      correctOptionIndex: 0,
      hint: 'Se enfoca en exteriorizar emociones y subjetividad del autor.',
      explanation: 'La función emotiva o expresiva refleja la actitud y sentimientos del hablante lírico.'
    }
  ],
  general: [
    {
      id: 'fb-gen-1',
      question: '¿Cuál de las siguientes es una fuente de energía renovable e inagotable?',
      options: ['Carbón mineral', 'Energía solar fotovoltaica', 'Gas natural licuado', 'Petróleo crudo'],
      correctOptionIndex: 1,
      hint: 'Proviene directamente de la radiación constante del sol.',
      explanation: 'La energía solar se aprovecha de la radiación constante del sol sin agotar los recursos del planeta.'
    },
    {
      id: 'fb-gen-2',
      question: '¿Qué propiedad de la materia define la cantidad de masa contenida en un determinado volumen?',
      options: ['Densidad', 'Peso', 'Conductividad', 'Maleabilidad'],
      correctOptionIndex: 0,
      hint: 'Fórmula: ρ = m / V.',
      explanation: 'La densidad es el cociente entre la masa y el volumen de una sustancia (d = m/v).'
    },
    {
      id: 'fb-gen-3',
      question: '¿Cuál es el valor del pH que indica una solución químicamente neutra a 25°C?',
      options: ['0', '7', '14', '10'],
      correctOptionIndex: 1,
      hint: 'El agua pura tiene este valor.',
      explanation: 'Un pH de 7 representa neutralidad ácida-base en la escala de 0 a 14.'
    },
    {
      id: 'fb-gen-4',
      question: '¿Qué instrumento se utiliza para medir la presión atmosférica?',
      options: ['Termómetro', 'Barómetro', 'Higrómetro', 'Anemómetro'],
      correctOptionIndex: 1,
      hint: 'Fue inventado por Evangelista Torricelli.',
      explanation: 'El barómetro mide la fuerza por unidad de superficie que ejerce el aire atmosférico.'
    }
  ]
};

// Procedural dynamic question generator to guarantee EXACT count and ZERO repetition
function generateProceduralQuestion(
  topic: string,
  index: number,
  difficulty: string,
  existingTexts: Set<string>
): QuizQuestionItem {
  const templates = [
    (t: string, i: number, diff: string) => ({
      q: `Respecto a ${t}, ¿cuál de los siguientes enunciados define con mayor precisión su principio fundamental #${i + 1}?`,
      opts: [
        `Es un principio esencial aplicado en ${t} para la resolución sistemática de problemas`,
        `Es un concepto secundario que no incide en la evaluación de ${t}`,
        `Representa únicamente una regla teórica sin aplicación práctica contemporánea`,
        `Fue descartado por los métodos modernos de estudio en esta materia`,
      ],
      correct: 0,
      hint: `Enfócate en la relevancia práctica y teórica del concepto de ${t}.`,
      exp: `En ${t}, este principio es clave para fundamentar las competencias analíticas y prácticas del estudiante.`,
    }),
    (t: string, i: number, diff: string) => ({
      q: `En el contexto formativo de ${t}, ¿cuál es el impacto principal al analizar el caso de estudio #${i + 1}?`,
      opts: [
        `Permite correlacionar la teoría con situaciones prácticas reales del entorno`,
        `Limita la capacidad analítica a memorización sin criterio reflexivo`,
        `Invalida las hipótesis iniciales formuladas en clase`,
        `Depende exclusivamente de factores aleatorios sin rigor conceptual`,
      ],
      correct: 0,
      hint: `Recuerda cómo se integran los saberes teóricos en ${t}.`,
      exp: `La contextualización en ${t} fortalece la comprensión profunda y la aplicación idónea del conocimiento.`,
    }),
    (t: string, i: number, diff: string) => ({
      q: `Al contrastar las metodologías de análisis en ${t}, ¿qué criterio resulta determinante para la validación de resultados en el punto #${i + 1}?`,
      opts: [
        `La consistencia lógica, evidencia verificable y rigurosidad metodológica`,
        `La intuición subjetiva sin registro de evidencias documentadas`,
        `El orden alfabético de las variables examinadas`,
        `La velocidad de respuesta prescindiendo del procedimiento`,
      ],
      correct: 0,
      hint: `Busca la opción que respalde el método científico y académico.`,
      exp: `La validez en ${t} exige consistencia metodológica y comprobación rigurosa de las premisas.`,
    }),
    (t: string, i: number, diff: string) => ({
      q: `¿Qué relación de causalidad se establece prioritariamente en el estudio de ${t} para este nivel (${diff})?`,
      opts: [
        `Las variables independientes condicionan el comportamiento observado en el fenómeno estudiado`,
        `Los efectos se producen de manera inconexa e impredecible en cualquier escenario`,
        `La causa y el efecto operan en sentido inverso al marco teórico vigente`,
        `No existe relación observable entre los elementos que intervienen`,
      ],
      correct: 0,
      hint: `Identifica la correlación directa entre causa y efecto en ${t}.`,
      exp: `El análisis en ${t} demuestra que la comprensión de las variables determina la predicción y dominio del tema.`,
    }),
    (t: string, i: number, diff: string) => ({
      q: `¿Cuál de las siguientes afirmaciones describe una aplicación directa de ${t} en la sociedad actual?`,
      opts: [
        `La optimización de procesos y toma fundamentada de decisiones en la vida cotidiana y profesional`,
        `El aislamiento del conocimiento respecto a las necesidades comunitarias`,
        `La eliminación de la investigación experimental y el pensamiento crítico`,
        `El estancamiento de las innovaciones tecnológicas y científicas`,
      ],
      correct: 0,
      hint: `Considera cómo los aprendizajes de ${t} transforman nuestro entorno.`,
      exp: `El dominio de ${t} brinda herramientas prácticas esenciales para la innovación y el desarrollo integral.`,
    }),
  ];

  const templateBuilder = templates[index % templates.length];
  const built = templateBuilder(topic, index, difficulty);
  let statement = built.q;

  // If statement was somehow already in existingTexts, alter the wording
  if (existingTexts.has(statement.toLowerCase().trim())) {
    statement = `En relación con ${topic} (dimensión ${index + 1}), ¿cuál es el postulado central que valida el aprendizaje esperado?`;
  }

  return {
    id: `dyn-q-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
    question: statement,
    options: built.opts,
    correctOptionIndex: built.correct,
    hint: built.hint,
    explanation: built.exp,
  };
}

/**
 * Normalizes question text for robust deduplication comparison
 */
function normalizeQuestionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[¿?¡!.,:;()\[\]"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates an interactive quiz using Gemini API (or verified educational fallback).
 * GUARANTEES:
 * 1. Non-repetition: checks against existing question texts across all quizzes.
 * 2. Exact Question Count: returns EXACTLY `questionCount` items, never more, never less.
 */
export async function generateQuizWithGemini(params: GenerateQuizParams): Promise<QuizQuestionItem[]> {
  const {
    topic,
    subjectName,
    difficulty,
    questionCount = 3,
    existingQuestionTexts = [],
  } = params;

  // Build a set of forbidden existing question texts
  const forbiddenSet = new Set<string>(
    existingQuestionTexts.map((q) => normalizeQuestionText(q)).filter(Boolean)
  );

  const targetCount = Math.max(1, Math.min(questionCount, 15));

  const apiKey =
    (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) ||
    (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GEMINI_API_KEY) ||
    '';

  let generatedQuestions: QuizQuestionItem[] = [];

  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({ apiKey });

      const forbiddenSummary =
        existingQuestionTexts.length > 0
          ? `\nREGLA ESTRICTA DE NO REPETICIÓN:\nLos quizes y sus preguntas NO se pueden repetir. Está ESTRICTAMENTE PROHIBIDO repetir o parafrasear cualquiera de las siguientes preguntas ya existentes:\n${existingQuestionTexts
              .slice(-15)
              .map((q, idx) => `${idx + 1}. ${q}`)
              .join('\n')}\nGenera preguntas 100% inéditas, originales y de alta calidad pedagógica.`
          : 'REGLA DE NO REPETICIÓN: Cada pregunta debe ser completamente única y original.';

      const prompt = `Eres un docente y pedagogo experto. Diseña un quiz interactivo riguroso en español sobre el tema: "${topic}" ${
        subjectName ? `(Área o Asignatura: ${subjectName})` : ''
      }.
Nivel de dificultad curricular: ${difficulty}.

REGLA DE ORO DE CANTIDAD EXACTA:
Debes generar EXACTAMENTE ${targetCount} preguntas. El array resultante DEBE tener una longitud idéntica a ${targetCount} elementos. Ni uno más, ni uno menos.

${forbiddenSummary}

Requisitos pedagógicos para cada pregunta:
- Enunciado claro, bien redactado con signos de interrogación ¿?.
- 4 opciones de respuesta coherentes, donde solo 1 sea correcta.
- correctOptionIndex: índice (0, 1, 2 o 3) de la opción verdadera.
- hint: pista formativa útil que guíe al estudiante sin revelar directamente la respuesta.
- explanation: explicación conceptual detallada del porqué es la opción correcta.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            description: `Lista de exactamente ${targetCount} preguntas para el quiz interactivo`,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING, description: 'Enunciado de la pregunta' },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Lista de 4 opciones de respuesta',
                },
                correctOptionIndex: {
                  type: Type.INTEGER,
                  description: 'Índice de la respuesta correcta (0 a 3)',
                },
                hint: { type: Type.STRING, description: 'Pista pedagógica' },
                explanation: { type: Type.STRING, description: 'Explicación de la respuesta correcta' },
              },
              required: ['question', 'options', 'correctOptionIndex', 'hint', 'explanation'],
            },
          },
          temperature: 0.7,
        },
      });

      const text = response.text || '';
      const cleanJson = text.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim();
      const parsed = JSON.parse(cleanJson);

      if (Array.isArray(parsed) && parsed.length > 0) {
        parsed.forEach((item, idx) => {
          const rawQ = item.question || `Pregunta ${idx + 1} sobre ${topic}`;
          const normQ = normalizeQuestionText(rawQ);

          // Verify non-repetition against forbidden set and within current batch
          if (!forbiddenSet.has(normQ)) {
            forbiddenSet.add(normQ);
            generatedQuestions.push({
              id: `ai-q-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
              question: rawQ.includes('¿') ? rawQ : `¿${rawQ}?`,
              options:
                Array.isArray(item.options) && item.options.length >= 2
                  ? item.options
                  : ['Opción A', 'Opción B', 'Opción C', 'Opción D'],
              correctOptionIndex:
                typeof item.correctOptionIndex === 'number' &&
                item.correctOptionIndex >= 0 &&
                item.correctOptionIndex < (item.options?.length || 4)
                  ? item.correctOptionIndex
                  : 0,
              hint: item.hint || 'Revisa los conceptos principales del tema trabajado en clase.',
              explanation: item.explanation || 'Respuesta verificada según los estándares académicos.',
            });
          }
        });
      }
    } catch (error) {
      console.warn('Gemini API call encountered an issue, activating educational generator fallback:', error);
    }
  }

  // Fallback and replenishment to guarantee:
  // 1. EXACTLY targetCount questions (never more, never less)
  // 2. ZERO repetition (checking against forbiddenSet)
  const lowerTopic = (topic + ' ' + (subjectName || '')).toLowerCase();
  let candidateBank: QuizQuestionItem[] = CURATED_DISCIPLINE_BANKS.general;

  if (
    lowerTopic.includes('bio') ||
    lowerTopic.includes('eco') ||
    lowerTopic.includes('celul') ||
    lowerTopic.includes('cienc') ||
    lowerTopic.includes('natur')
  ) {
    candidateBank = CURATED_DISCIPLINE_BANKS.biologia;
  } else if (
    lowerTopic.includes('mat') ||
    lowerTopic.includes('calc') ||
    lowerTopic.includes('algeb') ||
    lowerTopic.includes('geom') ||
    lowerTopic.includes('arit')
  ) {
    candidateBank = CURATED_DISCIPLINE_BANKS.matematicas;
  } else if (
    lowerTopic.includes('soc') ||
    lowerTopic.includes('hist') ||
    lowerTopic.includes('geog') ||
    lowerTopic.includes('const') ||
    lowerTopic.includes('pol')
  ) {
    candidateBank = CURATED_DISCIPLINE_BANKS.sociales;
  } else if (
    lowerTopic.includes('leng') ||
    lowerTopic.includes('cast') ||
    lowerTopic.includes('esp') ||
    lowerTopic.includes('lit') ||
    lowerTopic.includes('gram')
  ) {
    candidateBank = CURATED_DISCIPLINE_BANKS.lenguaje;
  }

  // Add bank questions that do not repeat
  for (const item of candidateBank) {
    if (generatedQuestions.length >= targetCount) break;
    const normQ = normalizeQuestionText(item.question);
    if (!forbiddenSet.has(normQ)) {
      forbiddenSet.add(normQ);
      generatedQuestions.push({
        ...item,
        id: `bank-q-${Date.now()}-${generatedQuestions.length}-${Math.random().toString(36).substring(2, 6)}`,
      });
    }
  }

  // Also check general bank if we still need more questions and prevent repetition
  if (generatedQuestions.length < targetCount) {
    for (const item of CURATED_DISCIPLINE_BANKS.general) {
      if (generatedQuestions.length >= targetCount) break;
      const normQ = normalizeQuestionText(item.question);
      if (!forbiddenSet.has(normQ)) {
        forbiddenSet.add(normQ);
        generatedQuestions.push({
          ...item,
          id: `gen-q-${Date.now()}-${generatedQuestions.length}-${Math.random().toString(36).substring(2, 6)}`,
        });
      }
    }
  }

  // If still below targetCount, dynamically generate procedural questions until EXACT targetCount is met
  let proceduralIndex = 1;
  while (generatedQuestions.length < targetCount) {
    const procQ = generateProceduralQuestion(topic, proceduralIndex, difficulty, forbiddenSet);
    const normQ = normalizeQuestionText(procQ.question);
    if (!forbiddenSet.has(normQ)) {
      forbiddenSet.add(normQ);
      generatedQuestions.push(procQ);
    }
    proceduralIndex++;
  }

  // If we had more than targetCount, slice to EXACT targetCount
  const finalQuestions = generatedQuestions.slice(0, targetCount);

  return finalQuestions;
}

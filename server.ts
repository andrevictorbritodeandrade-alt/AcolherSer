import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY environment variable is missing or placeholder. Please provide a valid key in the Settings > Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// 1. Analyze single thought route
app.post("/api/analyze-thought", async (req, res) => {
  const { situacao, pensamentoAutomatico, emocoes } = req.body;

  if (!situacao || !pensamentoAutomatico) {
    return res.status(400).json({ error: "Situação e pensamento automático são obrigatórios." });
  }

  try {
    const ai = getGeminiClient();
    
    const systemPrompt = `Você é um assistente analítico e empático especializado em Terapia Cognitivo-Comportamental (TCC).
Sua missão é ajudar o usuário (André Brito, que utiliza este diário para sessões de psicoterapia com a Dra. Janaina Valente) a analisar seus Pensamentos Automáticos Disfuncionais de maneira lógica, estruturada e acolhedora.

Você deve responder estritamente no formato JSON que siga o esquema solicitado.`;

    const userPrompt = `Situação relatada: "${situacao}"
Pensamentos automáticos associados: "${pensamentoAutomatico}"
Emoções e sensações descritas: "${emocoes || "Não especificadas"}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            distorcoes: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description: 'Lista de distorções identificadas (ex: "Catastrofização", "Pensamento Tudo-ou-Nada", "Leitura de Mente", "Raciocínio Emocional", "Filtro Mental Negativo", "Personalização").',
            },
            explicacao: {
              type: Type.STRING,
              description: "Uma explicação lógica de até 3 frases sobre por que esse pensamento representa essas distorções, validando a emoção do usuário com empatia.",
            },
            sugestaoAlternativa: {
              type: Type.STRING,
              description: "Uma proposta clara de 'Resposta Alternativa' realista e baseada em fatos objetivos em primeira pessoa (Ex: 'Embora eu sinta ansiedade, sei que posso...').",
            },
          },
          required: ["distorcoes", "explicacao", "sugestaoAlternativa"],
        },
      },
    });

    const runText = response.text;
    if (!runText) {
      throw new Error("Resposta vazia retornada pela inteligência artificial.");
    }

    const parsedData = JSON.parse(runText.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Erro na análise com o Gemini:", error);
    return res.status(500).json({ 
      error: error.message || "Erro de comunicação interna com o assistente inteligente." 
    });
  }
});

// 2. Generate Consolidated Weekly Report Route
app.post("/api/weekly-report", async (req, res) => {
  const { registros } = req.body;

  if (!registros || !Array.isArray(registros) || registros.length === 0) {
    return res.status(400).json({ error: "Nenhum registro encontrado para consolidação." });
  }

  try {
    const ai = getGeminiClient();

    const systemPrompt = `Você é um supervisor de psicologia em TCC altamente qualificado, acolhedor e focado em neurodiversidade (comunicação clara, sem metáforas ambíguas, altamente organizada).
Seu objetivo é analisar o diário emocional de pensamentos automáticos de um paciente (André Brito). Forneça uma análise estruturada contendo:
1. Padrões Encontrados: Quais gatilhos ou situações se repetiram mais?
2. Distribuição das Distorções Cognitivas observadas nos pensamentos automáticos.
3. Mensagem de Acolhimento Lógica e Prática: Recomendações terapêuticas claras para serem discutidas na próxima consulta com a psicóloga Dra. Janaina Valente (AcolherSer).
Use um tom de voz calmo, neutro, empático e de incentivo ao crescimento emocional saudável. Evite clichês vazios e foque em evidências reais listadas nos registros.`;

    const recordsText = registros.map((r: any, idx: number) => `
Registro #${idx + 1} [Data: ${r.data} às ${r.hora}]:
- Situação: ${r.situacao}
- Pensamento Automático: ${r.pensamentoAutomatico}
- Emoções/Sensações: ${r.emocoes || "Não descritas"}
- Resposta Alternativa: ${r.respostaAlternativa || "Não preenchida"}
- Distorções identificadas: ${Array.isArray(r.distorcoesDetectadas) ? r.distorcoesDetectadas.join(", ") : "Nenhuma"}`).join("\n\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Aqui estão os meus registros de pensamentos automáticos acumulados:\n\n${recordsText}`,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    const runText = response.text;
    if (!runText) {
      throw new Error("Falha ao gerar o relatório consolidado.");
    }

    return res.json({ report: runText.trim() });
  } catch (error: any) {
    console.error("Erro na consolidação semanal com o Gemini:", error);
    return res.status(500).json({ 
      error: error.message || "Não foi possível gerar a consolidação no momento." 
    });
  }
});

// Serving web application
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
});

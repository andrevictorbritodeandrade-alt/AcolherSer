/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Brain, 
  Calendar, 
  Clock, 
  Trash2, 
  Edit3, 
  Plus, 
  Check, 
  Copy, 
  FileText, 
  Lightbulb, 
  Heart, 
  Info, 
  Sparkles, 
  Loader2, 
  Share2, 
  AlertCircle, 
  ThumbsUp,
  X,
  History,
  BookOpen,
  LogOut,
  User as UserIcon,
  Home,
  ArrowRight,
  Lock
} from "lucide-react";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, setDoc, deleteDoc, getDocFromServer } from "firebase/firestore";
import { auth, db, loginWithGoogle, logout, handleFirestoreError, OperationType } from "./lib/firebase";
import { Registro, FormDataInput } from "./types";
import DistorcoesBiblioteca from "./components/DistorcoesBiblioteca";

export default function App() {
  // --- ESTADOS DO APLICATIVO ---
  const [activeTab, setActiveTab] = useState<"inicio" | "novo" | "historico" | "insights" | "educativo">("inicio");
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    return localStorage.getItem("acolherser_guest_active") === "true";
  });
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [checkedMood, setCheckedMood] = useState<string>("");

  // Dados do formulário atual
  const [formData, setFormData] = useState<FormDataInput>({
    id: "",
    data: new Date().toISOString().split("T")[0],
    hora: new Date().toTimeString().slice(0, 5),
    situacao: "",
    pensamentoAutomatico: "",
    emocoes: "",
    respostaAlternativa: "",
    distorcoesDetectadas: [],
    analiseIA: ""
  });

  // Estados de controle da IA e UI
  const [loadingIA, setLoadingIA] = useState(false);
  const [iaError, setIaError] = useState("");
  const [weeklyAnalysis, setWeeklyAnalysis] = useState(() => {
    return localStorage.getItem("acolherser_weekly_analysis") || "";
  });
  const [loadingWeekly, setLoadingWeekly] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Validate connection to Firestore initially
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("offline")) {
          console.error("Please check your Firebase configuration or internet connection.");
        }
      }
    }
    testConnection();
  }, []);

  // Monitor auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Synchronize with database in real time or load local data
  useEffect(() => {
    if (!user) {
      try {
        const saved = localStorage.getItem("acolherser_registros");
        setRegistros(saved ? JSON.parse(saved) : []);
      } catch {
        setRegistros([]);
      }
      return;
    }

    setLoadingData(true);
    const q = query(collection(db, "registros"), where("ownerId", "==", user.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Registro[] = [];
      snapshot.forEach((doc) => {
        fetched.push(doc.data() as Registro);
      });
      // Sort by date and hour descending
      fetched.sort((a, b) => {
        const dateTimeA = `${a.data}T${a.hora}`;
        const dateTimeB = `${b.data}T${b.hora}`;
        return dateTimeB.localeCompare(dateTimeA);
      });
      setRegistros(fetched);
      setLoadingData(false);

      // Migrar automaticamente do localStorage na primeira sincronização
      const savedOfflineString = localStorage.getItem("acolherser_registros");
      if (savedOfflineString) {
        try {
          const offlineArray: Registro[] = JSON.parse(savedOfflineString);
          if (offlineArray && offlineArray.length > 0) {
            offlineArray.forEach(async (offlineReg) => {
              const docId = offlineReg.id || crypto.randomUUID();
              const alreadyExists = fetched.some(x => x.id === docId);
              if (!alreadyExists) {
                const complete = {
                  ...offlineReg,
                  id: docId,
                  ownerId: user.uid
                };
                await setDoc(doc(db, "registros", docId), complete);
              }
            });
            localStorage.removeItem("acolherser_registros");
            showToast("Migração de dados locais concluída com sucesso!");
          }
        } catch (e) {
          console.error("Local migration error", e);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "registros");
      setLoadingData(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Sincronizar análise semanal
  useEffect(() => {
    localStorage.setItem("acolherser_weekly_analysis", weeklyAnalysis);
  }, [weeklyAnalysis]);

  // --- ARRASTAR PARA DESLIZAR (CLICK E DRAG PARA SCROLL NO DESKTOP) ---
  useEffect(() => {
    let isDown = false;
    let startY = 0;
    let scrollTop = 0;
    let startX = 0;
    let scrollLeft = 0;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      //ignorar se clicar em campos de texto, botões, links, etc.
      if (
        target.closest('button') ||
        target.closest('input') ||
        target.closest('textarea') ||
        target.closest('select') ||
        target.closest('a') ||
        target.closest('[role="button"]') ||
        target.contentEditable === 'true'
      ) {
        return;
      }

      isDown = true;
      startY = e.pageY - document.documentElement.offsetTop;
      scrollTop = window.scrollY || document.documentElement.scrollTop;
      startX = e.pageX - document.documentElement.offsetLeft;
      scrollLeft = window.scrollX || document.documentElement.scrollLeft;
    };

    const handleMouseLeave = () => {
      if (!isDown) return;
      isDown = false;
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    const handleMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      
      const y = e.pageY - document.documentElement.offsetTop;
      const x = e.pageX - document.documentElement.offsetLeft;
      
      const walkY = (y - startY) * 1.5;
      const walkX = (x - startX) * 1.5;

      if (Math.abs(y - startY) > 5 || Math.abs(x - startX) > 5) {
        e.preventDefault();
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";
        
        window.scrollTo({
          top: scrollTop - walkY,
          left: scrollLeft - walkX,
          behavior: "auto"
        });
      }
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };
  }, []);

  // Mostrar mensagem de aviso temporária (Toast)
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  // --- FUNÇÕES DE INTERAÇÃO COM A IA (SERVER-SIDE) ---

  // 1. Analisar pensamento individual (Apoio no preenchimento do RPD)
  const analisarComIA = async () => {
    if (!formData.situacao || !formData.pensamentoAutomatico) {
      setIaError("Por favor, descreva a 'Situação' e o 'Pensamento Automático' primeiro para que a IA possa analisar.");
      return;
    }

    setLoadingIA(true);
    setIaError("");

    try {
      const response = await fetch("/api/analyze-thought", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          situacao: formData.situacao,
          pensamentoAutomatico: formData.pensamentoAutomatico,
          emocoes: formData.emocoes
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erro ao analisar o pensamento no servidor.");
      }

      const parsed = await response.json();
      
      setFormData(prev => ({
        ...prev,
        distorcoesDetectadas: parsed.distorcoes || [],
        analiseIA: parsed.explicacao || "",
        respostaAlternativa: prev.respostaAlternativa || parsed.sugestaoAlternativa || ""
      }));
      showToast("Análise da IA carregada com sucesso!");
    } catch (err: any) {
      console.error(err);
      setIaError(err.message || "Falha ao se conectar com o assistente inteligente.");
    } finally {
      setLoadingIA(false);
    }
  };

  // 2. Gerar Insights Semanais (Análise consolidada de todos os registros)
  const gerarRelatorioSemanal = async () => {
    if (registros.length === 0) {
      showToast("Adicione pelo menos um registro para consolidar os insights.");
      return;
    }

    setLoadingWeekly(true);

    try {
      const response = await fetch("/api/weekly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registros })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erro ao compilar o relatório da semana.");
      }

      const data = await response.json();
      setWeeklyAnalysis(data.report || "");
      showToast("Evolução consolidada com sucesso!");
    } catch (err: any) {
      console.error(err);
      setWeeklyAnalysis("Desculpe, ocorreu uma falha ao compilar os dados da semana no servidor. Verifique a configuração da chave API e tente novamente.");
    } finally {
      setLoadingWeekly(false);
    }
  };

  // --- GERENCIAMENTO DE REGISTROS ---

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
      showToast("Bem-vindo de volta, André!");
    } catch (error) {
      console.error(error);
      showToast("Falha na autenticação rápida.");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      localStorage.removeItem("acolherser_guest_active");
      setGuestMode(false);
      showToast("Sessão encerrada de forma segura.");
    } catch (error) {
      console.error(error);
      showToast("Falha ao encerrar a sessão.");
    }
  };

  const salvarRegistro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.situacao || !formData.pensamentoAutomatico) {
      showToast("Os campos 'Situação' e 'Pensamento Automático' são obrigatórios.");
      return;
    }

    const docId = formData.id || crypto.randomUUID();
    const completeData: Registro = {
      ...(formData as Omit<Registro, "id">),
      id: docId,
      ownerId: user ? user.uid : "guest"
    };

    if (user) {
      try {
        await setDoc(doc(db, "registros", docId), completeData);
        showToast(formData.id ? "Registro atualizado com sucesso!" : "Pensamento registrado! Preparado para a consulta com Dra. Janaina.");
        limparFormulario();
        setActiveTab("historico");
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `registros/${docId}`);
        showToast("Falha ao salvar o registro no banco de dados.");
      }
    } else {
      // Modo Convidado local
      let updated: Registro[] = [];
      setRegistros(prev => {
        if (formData.id) {
          updated = prev.map(r => r.id === formData.id ? completeData : r);
        } else {
          updated = [completeData, ...prev];
        }
        localStorage.setItem("acolherser_registros", JSON.stringify(updated));
        return updated;
      });
      showToast(formData.id ? "Registro atualizado localmente!" : "Pensamento registrado localmente! Preparado para a consulta com Dra. Janaina.");
      limparFormulario();
      setActiveTab("historico");
    }
  };

  const iniciarEdicao = (registro: Registro) => {
    setFormData(registro);
    setActiveTab("novo");
  };

  const excluirRegistro = async (id: string) => {
    if (window.confirm("Deseja realmente remover este registro do seu diário de pensamentos?")) {
      if (user) {
        try {
          await deleteDoc(doc(db, "registros", id));
          showToast("Registro removido.");
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `registros/${id}`);
          showToast("Falha ao remover o registro.");
        }
      } else {
        let updated: Registro[] = [];
        setRegistros(prev => {
          updated = prev.filter(r => r.id !== id);
          localStorage.setItem("acolherser_registros", JSON.stringify(updated));
          return updated;
        });
        showToast("Registro removido localmente.");
      }
    }
  };

  const limparFormulario = () => {
    setFormData({
      id: "",
      data: new Date().toISOString().split("T")[0],
      hora: new Date().toTimeString().slice(0, 5),
      situacao: "",
      pensamentoAutomatico: "",
      emocoes: "",
      respostaAlternativa: "",
      distorcoesDetectadas: [],
      analiseIA: ""
    });
    setIaError("");
  };

  // Copiar todos os registros para levar formatado para a terapia
  const copiarParaSessao = () => {
    if (registros.length === 0) {
      showToast("Nenhum registro encontrado no diário para enviar.");
      return;
    }

    let textoFormatado = `REGISTRO DE PENSAMENTOS E EMOÇÕES\nPaciente: André Brito\nPsicóloga Clínica: Janaina Valente (AcolherSer - CRP 05/81504)\nGerado em: ${new Date().toLocaleDateString("pt-BR")}\n\n`;
    
    registros.forEach((r, idx) => {
      textoFormatado += `--- REGISTRO #${idx + 1} [${r.data} às ${r.hora}] ---\n`;
      textoFormatado += `SITUAÇÃO GATILHO: ${r.situacao}\n`;
      textoFormatado += `PENSAMENTO AUTOMÁTICO: ${r.pensamentoAutomatico}\n`;
      textoFormatado += `EMOÇÕES/SENSAÇÕES: ${r.emocoes || "Não descritas"}\n`;
      textoFormatado += `RESPOSTA ALTERNATIVA RACIONAL: ${r.respostaAlternativa || "Não preenchida"}\n`;
      if (r.distorcoesDetectadas && r.distorcoesDetectadas.length > 0) {
        textoFormatado += `DISTORÇÕES COGNITIVAS: ${r.distorcoesDetectadas.join(", ")}\n`;
      }
      textoFormatado += `ANÁLISE DE APOIO DA IA: ${r.analiseIA || "Sem análise extra"}\n\n`;
    });

    if (weeklyAnalysis) {
      textoFormatado += `=== ANÁLISE DE EVOLUÇÃO SEMANAL (IA AcolherSer) ===\n${weeklyAnalysis}\n`;
    }

    const textarea = document.createElement("textarea");
    textarea.value = textoFormatado;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      showToast("📋 Relatório copiado! Pronto para enviar para Dra. Janaina.");
    } catch {
      showToast("Não foi possível copiar automaticamente. Selecione e copie manualmente.");
    }
    document.body.removeChild(textarea);
  };

  const ativarModoConvidado = () => {
    localStorage.setItem("acolherser_guest_active", "true");
    setGuestMode(true);
    showToast("Acessando no Modo Local Rápido (Sem Login)!");
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-teal-600 animate-spin" />
        <p className="text-xs text-slate-500 font-bold mt-4 uppercase tracking-wider">AcolherSer Carregando...</p>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased">
        <header className="bg-gradient-to-r from-teal-800 via-teal-900 to-slate-900 text-white shadow-xs">
          <div className="max-w-7xl mx-auto px-4 py-4 md:py-5 flex items-center gap-3">
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/10">
              <Brain className="w-6 h-6 text-teal-300" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">AcolherSer</h1>
              <p className="text-[11px] text-teal-200/90 font-medium mt-0.5">
                Dra. Janaina Valente • CRP 05/81504 | Diário Clínico Estruturado (RPD)
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 md:p-8">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-6 md:p-8 space-y-6 text-center">
              <div className="inline-flex bg-teal-50 p-4 rounded-xl border border-teal-100 text-teal-600">
                <Brain className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">Diário de Emoções e TCC</h2>
                <p className="text-xs text-slate-500 leading-relaxed text-slate-500/90">
                  Para proteger sua privacidade clínica e garantir que André Brito e Dra. Janaina Valente acessem com segurança os registros, todos os dados são salvos em nuvem de forma persistentemente confiável. No entanto, se preferir sem cadastro, utilize o uso local instantâneo.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-2.5">
                <h3 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-teal-600" /> Benefícios do Armazenamento de Dados
                </h3>
                <ul className="text-[11px] text-slate-600 space-y-1 ml-1 list-disc list-inside col-slate-500 font-medium">
                  <li>Sincronização persistente do seu diário</li>
                  <li>Migração automática de registros anteriores</li>
                  <li>Pronto para levar dados estruturados para a terapia</li>
                </ul>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleLogin}
                  id="btn-login-google"
                  className="w-full bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs py-3.5 px-4 rounded-xl transition duration-150 shadow-xs flex items-center justify-center gap-2 cursor-pointer border border-slate-900"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.57 14.97 1 12 1 7.24 1 3.2 3.73 1.24 7.72l3.88 3.01C6.07 7.71 8.8 5.04 12 5.04z" />
                    <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.45h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.65 2.83c2.14-1.97 3.36-4.88 3.36-8.54z" />
                    <path fill="#FBBC05" d="M5.12 10.73c-.22-.66-.35-1.37-.35-2.09s.13-1.43.35-2.09V3.54H1.24C.45 5.12 0 6.9 0 8.8s.45 3.68 1.24 5.26l3.88-3.09v-.24z" />
                    <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.65-2.83c-1.01.68-2.31 1.09-3.95 1.09-3.2 0-5.93-2.67-6.88-5.69l-3.88 3.01C3.2 19.27 7.24 23 12 23z" />
                  </svg>
                  <span>Entrar com o Google</span>
                </button>

                <div className="flex items-center my-2 text-slate-400">
                  <div className="flex-1 border-t border-slate-200"></div>
                  <span className="px-2 text-[10px] font-bold uppercase tracking-wider">Ou</span>
                  <div className="flex-1 border-t border-slate-200"></div>
                </div>

                <button
                  onClick={ativarModoConvidado}
                  id="btn-guest-access"
                  className="w-full bg-white hover:bg-slate-50 active:scale-95 text-slate-800 font-bold text-xs py-3 px-4 rounded-xl transition duration-150 flex items-center justify-center gap-2 cursor-pointer border border-slate-300 shadow-xs"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Acessar Offline (Uso Local Rápido)</span>
                </button>
              </div>
            </div>
          </motion.div>
        </main>

        <footer className="bg-white border-t border-slate-200 py-4 text-center text-[11px] text-slate-400 mt-auto">
          <p className="font-bold text-slate-600">AcolherSer – Janaina Valente (Psicóloga Clínica)</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased selection:bg-teal-500/20 selection:text-teal-900">
      
      {/* --- CABEÇALHO PRINCIPAL DO APLICATIVO --- */}
      <header className="bg-gradient-to-r from-teal-800 via-teal-900 to-slate-900 text-white shadow-xs sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 md:py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/10">
              <Brain className="w-6 h-6 text-teal-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">AcolherSer</h1>
                <span className="text-[10px] bg-teal-50/20 text-teal-300 font-bold px-2 py-0.5 rounded-md border border-teal-500/30">PWA</span>
              </div>
              <p className="text-[11px] text-teal-200/90 font-medium mt-0.5">
                Dra. Janaina Valente • CRP 05/81504 | Registro Estruturado (RPD) personalizado para André Brito
              </p>
            </div>
          </div>
          <div className="flex items-center flex-wrap sm:flex-nowrap gap-2.5 self-end sm:self-auto">
            {user && (
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || "User"} className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon className="w-4 h-4 text-teal-300" />
                )}
                <span className="text-[11px] font-semibold text-teal-100 hidden md:inline max-w-28 truncate">{user.displayName || user.email}</span>
              </div>
            )}
            <button
              onClick={copiarParaSessao}
              id="btn-copiar-tudo"
              className="w-full sm:w-auto bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm border border-teal-500"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar para a Sessão</span>
            </button>
            <button
              onClick={handleLogout}
              id="btn-logout"
              title="Sair com segurança"
              className="bg-slate-800 hover:bg-slate-700 hover:text-rose-400 text-slate-300 text-xs font-bold p-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-1.5 border border-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="text-[11px] whitespace-nowrap">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* --- TOAST NOTIFICATION --- */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-800 max-w-sm"
          >
            <div className="bg-teal-500/20 text-teal-400 p-1 rounded-md">
              <Check className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- ORIENTAÇÃO COMPORTAMENTAL DE SUPORTE --- */}
      <div className="bg-teal-50/70 border-b border-teal-100/50 py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-start gap-3">
          <Info className="w-4.5 h-4.5 text-teal-700 shrink-0 mt-0.5" />
          <p className="text-xs text-teal-900 leading-relaxed max-w-5xl">
            <strong>Olá, André!</strong> Este diário de TCC ajuda você a desacelerar seu hiperfoco ou a ansiedade integrando lógica e autoconhecimento. Preencher a <strong>Situação Gatilho</strong>, separar o <strong>Pensamento Automático</strong> e as <strong>Emoções</strong> físicas ajuda você e a Dra. Janaina Valente a reestruturar respostas mais calmas, focadas na realidade real e lógica.
          </p>
        </div>
      </div>

      {/* --- BARRA DE NAVEGAÇÃO SUPERIOR --- */}
      <div className="bg-white border-b border-slate-200 sticky top-[73px] z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto scrollbar-none gap-2">
          <button
            onClick={() => setActiveTab("inicio")}
            id="tab-inicio"
            className={`py-3.5 px-4 font-bold text-xs border-b-2 transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
              activeTab === "inicio" 
                ? "border-teal-600 text-teal-700 bg-teal-50/30" 
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Início</span>
          </button>

          <button
            onClick={() => setActiveTab("novo")}
            id="tab-novo"
            className={`py-3.5 px-4 font-bold text-xs border-b-2 transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
              activeTab === "novo" 
                ? "border-teal-600 text-teal-700 bg-teal-50/30" 
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{formData.id ? "Editar Registro" : "Novo Registro"}</span>
          </button>
          
          <button
            onClick={() => setActiveTab("historico")}
            id="tab-historico"
            className={`py-3.5 px-4 font-bold text-xs border-b-2 transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
              activeTab === "historico" 
                ? "border-teal-600 text-teal-700 bg-teal-50/30" 
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico de Registros ({registros.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("insights")}
            id="tab-insights"
            className={`py-3.5 px-4 font-bold text-xs border-b-2 transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
              activeTab === "insights" 
                ? "border-teal-600 text-teal-700 bg-teal-50/30" 
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Evolução Semanal</span>
          </button>

          <button
            onClick={() => setActiveTab("educativo")}
            id="tab-educativo"
            className={`py-3.5 px-4 font-bold text-xs border-b-2 transition-all duration-150 whitespace-nowrap flex items-center gap-2 ${
              activeTab === "educativo" 
                ? "border-teal-600 text-teal-700 bg-teal-50/30" 
                : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Biblioteca de Distorções</span>
          </button>
        </div>
      </div>

      {/* --- ÁREA PRINCIPAL COM TRANSIÇÕES DE VISÃO --- */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        <AnimatePresence mode="wait">

          {/* TAB 0: MENU INICIAL / DASHBOARD */}
          {activeTab === "inicio" && (
            <motion.div
              key="inicio-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              {/* Opções de Sincronização Inline se estiver offline */}
              {!user && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-start gap-4">
                    <div className="bg-amber-100 text-amber-800 p-2 rounded-xl mt-0.5 shrink-0">
                      <Lock className="w-5 h-5 text-amber-700" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-amber-900">Você está utilizando o Diário Clínico Local (Sem Cadastro)</h3>
                      <p className="text-[11px] text-amber-700/95 mt-0.5 max-w-xl leading-relaxed">
                        Seus dados estão sendo salvos apenas localmente neste navegador. Deseja ativar a sincronização em nuvem segura para recuperar seus registros de qualquer dispositivo mais tarde?
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogin}
                    id="btn-sync-cloud-dashboard"
                    className="w-full sm:w-auto bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer border border-slate-950 shrink-0"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.57 14.97 1 12 1 7.24 1 3.2 3.73 1.24 7.72l3.88 3.01C6.07 7.71 8.8 5.04 12 5.04z" />
                      <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.45h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.65 2.83c2.14-1.97 3.36-4.88 3.36-8.54z" />
                      <path fill="#FBBC05" d="M5.12 10.73c-.22-.66-.35-1.37-.35-2.09s.13-1.43.35-2.09V3.54H1.24C.45 5.12 0 6.9 0 8.8s.45 3.68 1.24 5.26l3.88-3.09v-.24z" />
                      <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.65-2.83c-1.01.68-2.31 1.09-3.95 1.09-3.2 0-5.93-2.67-6.88-5.69l-3.88 3.01C3.2 19.27 7.24 23 12 23z" />
                    </svg>
                    <span>Sincronizar com Nuvem</span>
                  </button>
                </div>
              )}

              {/* CARD DE BOAS-VINDAS E HUMOR */}
              <div className="bg-gradient-to-br from-teal-900 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-md relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-12 translate-y-6">
                  <Brain className="w-80 h-80" />
                </div>
                
                <div className="space-y-4 max-w-2xl relative z-10">
                  <span className="text-[10px] bg-teal-400/20 text-teal-300 font-bold px-3 py-1 rounded-full border border-teal-400/30 uppercase tracking-widest">
                    {user ? "Sincronização em Nuvem Ativa" : "Modo de Diário Local e PWA"}
                  </span>
                  
                  <div className="space-y-1.5">
                    <h2 className="text-xl md:text-3xl font-extrabold tracking-tight">
                      Olá, André Brito
                    </h2>
                    <p className="text-xs md:text-sm text-teal-100/90 leading-relaxed font-medium">
                      Como está a sua mente e nível de foco hoje? Escolha um estado rápido para receber orientações auxiliares:
                    </p>
                  </div>

                  {/* MINI TRACKER DE HUMOR INTERATIVO */}
                  <div className="flex flex-wrap gap-2.5 pt-1.5">
                    {[
                      { l: "😊 Calmo", m: "calmo" },
                      { l: "😐 Focado", m: "focado" },
                      { l: "⚡ Hiperfocado", m: "hiperfocado" },
                      { l: "😰 Ansioso", m: "ansioso" },
                      { l: "😔 Sobrecarregado", m: "sobrecarregado" }
                    ].map((moodItem) => (
                      <button
                        key={moodItem.m}
                        type="button"
                        onClick={() => setCheckedMood(moodItem.m)}
                        id={`mood-btn-${moodItem.m}`}
                        className={`text-[11px] font-bold px-3 py-2 rounded-xl border transition cursor-pointer select-none ${
                          checkedMood === moodItem.m
                            ? "bg-white text-teal-900 border-white"
                            : "bg-white/5 text-teal-100 hover:bg-white/10 border-white/10"
                        }`}
                      >
                        {moodItem.l}
                      </button>
                    ))}
                  </div>

                  {checkedMood && (
                    <motion.div 
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/10 border border-white/10 p-3.5 rounded-xl text-teal-50 text-xs font-semibold leading-relaxed"
                    >
                      💡 {[
                        { m: "calmo", d: "Que excelente momento para planejar com clareza." },
                        { m: "focado", d: "Aproveite esta energia para direcionar aos seus objetivos." },
                        { m: "hiperfocado", d: "Cuidado para não se desgastar fisicamente! Lembre-se de beber água e pausar a cada 1 hora dadas as especificidades da mente." },
                        { m: "ansioso", d: "Respire fundo. Registrar gatilhos no diário estruturado ajudará você a desacelerar." },
                        { m: "sobrecarregado", d: "Pausar é produtivo. Anote as demandas disfuncionais para limpar o hiperfoco." }
                      ].find(x => x.m === checkedMood)?.d}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* GRID DE ATIVIDADES PRINCIPAIS (BENTO GRAPHICS) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* CARD 1: NOVO REGISTRO RPD */}
                <div 
                  onClick={() => setActiveTab("novo")}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-teal-500/70 shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="bg-teal-50 text-teal-800 p-2.5 rounded-xl border border-teal-100 shrink-0 w-max group-hover:bg-teal-600 group-hover:text-white transition-all duration-150">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Registrar Pensamento (RPD)</h3>
                      <p className="text-slate-500 text-xs leading-relaxed mt-1">
                        Registre um novo acontecimento, detecte as distorções cognitivas automaticamente e monte sua resposta racional pautada no ambiente real.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-teal-700 hover:text-teal-900 font-bold text-xs mt-4 group shadow-none">
                    <span>Novo registro diário</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* CARD 2: EVOLUÇÃO SEMANAL COM IA */}
                <div 
                  onClick={() => setActiveTab("insights")}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-teal-500/70 shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="bg-indigo-50 text-indigo-800 p-2.5 rounded-xl border border-indigo-100 shrink-0 w-max group-hover:bg-indigo-600 group-hover:text-white transition-all duration-150">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Previsão e Insights Clínicos</h3>
                      <p className="text-slate-500 text-xs leading-relaxed mt-1">
                        Consolide todos os pensamentos da sua semana. A IA criará uma análise completa de comportamentos corporais para levar à Dra. Janaina Valente.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-indigo-700 hover:text-indigo-900 font-bold text-xs mt-4 group shadow-none">
                    <span>Compilar relatório de evolução</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {/* CARD 3: BIBLIOTECA EDUCACIONAL */}
                <div 
                  onClick={() => setActiveTab("educativo")}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-teal-500/70 shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer flex flex-col justify-between group md:col-span-2 lg:col-span-1"
                >
                  <div className="space-y-3">
                    <div className="bg-amber-50 text-amber-800 p-2.5 rounded-xl border border-amber-100 shrink-0 w-max group-hover:bg-amber-500 group-hover:text-white transition-all duration-150">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Biblioteca de Distorções</h3>
                      <p className="text-slate-500 text-xs leading-relaxed mt-1">
                        Estude e neutralize as 15 distorções cognitivas mapeadas na TCC, como catastrofização, imediatismo e desqualificação do positivo.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-amber-700 hover:text-amber-900 font-bold text-xs mt-4 group shadow-none">
                    <span>Acessar acervo teórico</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

              </div>

              {/* SEÇÃO PRINCIPAL DE PREVIEW: ÚLTIMAS RESPOSTAS ARMAZENADAS NO HISTÓRICO */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <History className="w-4 h-4 text-teal-600" />
                      Visualizar Respostas Armazenadas no Histórico ({registros.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab("historico")}
                    id="btn-ver-todos-dashboard"
                    className="text-teal-700 hover:text-teal-900 font-bold text-xs hover:underline flex items-center gap-1"
                  >
                    <span>Ver Todo o Histórico</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-5">
                  {registros.length === 0 ? (
                    <div className="py-8 text-center max-w-sm mx-auto space-y-2.5">
                      <p className="text-slate-500 text-xs">Seu diário eletrônico ainda está em branco.</p>
                      <button
                        onClick={() => setActiveTab("novo")}
                        id="btn-ir-novo-primeiro-dashboard"
                        className="bg-teal-700 hover:bg-teal-800 text-white font-bold text-[11px] px-4 py-2 rounded-xl transition shadow-xs"
                      >
                        Começar no Diário
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {registros.slice(0, 3).map((reg) => (
                        <div key={reg.id} className="bg-slate-50/50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
                          <div className="space-y-2.5 flex-1 p-1">
                            <div className="flex items-center gap-2">
                              <span className="bg-teal-100 text-teal-800 text-[10px] px-2 py-0.5 rounded font-bold">
                                {new Date(reg.data + "T00:00:00").toLocaleDateString("pt-BR")} às {reg.hora}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div>
                                <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">Gatilho & Pensamento</span>
                                <p className="text-xs text-slate-700 font-medium line-clamp-2 mt-0.5 italic">
                                  "{reg.pensamentoAutomatico}"
                                </p>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">Resposta Alternativa Balanceada</span>
                                <p className="text-xs text-slate-700 font-semibold line-clamp-2 mt-0.5">
                                  {reg.respostaAlternativa || "Ainda sem resposta alternativa formulada."}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-end self-end sm:self-center">
                            <button
                              onClick={() => iniciarEdicao(reg)}
                              id={`edit-shortcut-${reg.id}`}
                              className="bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-300 shadow-3xs flex items-center gap-1.5 transition whitespace-nowrap"
                            >
                              <Edit3 className="w-3 h-3 text-slate-500" />
                              <span>Abrir / Editar</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 1: FORMULÁRIO DE CRIAR / EDITAR REGISTRO */}
          {activeTab === "novo" && (
            <motion.div
              key="novo-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              
              {/* Formulário Principal */}
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex justify-between items-center">
                  <h2 className="font-bold text-slate-800 flex items-center gap-2 text-sm uppercase tracking-wide">
                    {formData.id ? <Edit3 className="w-4 h-4 text-teal-600" /> : <Plus className="w-4 h-4 text-teal-600" />}
                    {formData.id ? "Alterar Registro de Pensamento" : "Registrar Nova Situação ou Emoção"}
                  </h2>
                  {formData.id && (
                    <button 
                      onClick={limparFormulario}
                      id="btn-cancelar-edicao"
                      className="text-xs text-rose-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Cancelar Edição
                    </button>
                  )}
                </div>

                <form onSubmit={salvarRegistro} className="p-5 space-y-5">
                  {/* Tempo: Data e Hora */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> Data
                      </label>
                      <input 
                        type="date"
                        name="data"
                        value={formData.data}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" /> Hora
                      </label>
                      <input 
                        type="time"
                        name="hora"
                        value={formData.hora}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  {/* 1. Situação ou Gatilho */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                        1. Situação ou Gatilho Real
                      </label>
                      <span className="text-[10px] text-slate-400 font-semibold">O que houve? Quem estava presente?</span>
                    </div>
                    <textarea 
                      name="situacao"
                      value={formData.situacao}
                      onChange={handleInputChange}
                      placeholder="Ex: Eu estava montando o planejamento das próximas aulas e senti que tinha muita demanda acumulada..."
                      rows={3}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all placeholder:text-slate-400"
                      required
                    ></textarea>
                  </div>

                  {/* 2. Pensamento Automático */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1">
                        2. Pensamento Automático Disfuncional
                      </label>
                      <span className="text-[10px] text-rose-500 font-bold">O que passou pela sua cabeça imediatamente?</span>
                    </div>
                    <textarea 
                      name="pensamentoAutomatico"
                      value={formData.pensamentoAutomatico}
                      onChange={handleInputChange}
                      placeholder="Ex: 'Não vou dar conta', 'Serei julgado se procrastinar', 'Dra. Janaina vai ver que falhei.'"
                      rows={3}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all placeholder:text-slate-400 text-slate-900 bg-rose-50/20"
                      required
                    ></textarea>
                  </div>

                  {/* 3. Emoções e Sensações */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                        3. Emoções e Reações Físicas
                      </label>
                      <span className="text-[10px] text-slate-400">Ex: Medo, nó na garganta, batimento acelerado.</span>
                    </div>
                    <input 
                      type="text"
                      name="emocoes"
                      value={formData.emocoes}
                      onChange={handleInputChange}
                      placeholder="Ex: Ansiedade nível 7/10, cansaço nos ombros, aperto no peito, irritabilidade."
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* API / IA SECURE CARD */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="bg-teal-500/10 text-teal-700 p-2 rounded-lg border border-teal-500/20 shrink-0">
                        <Sparkles className="w-4 h-4 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">Mapear Distorções de Forma Inteligente</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                          A IA ajudará a rotular as distorções em seus pensamentos automáticos e proporá uma lógica alternativa de enfrentamento.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={analisarComIA}
                      disabled={loadingIA}
                      id="btn-analisar-ia"
                      className="w-full md:w-auto bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-[11px] px-4 py-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                    >
                      {loadingIA ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Analisando...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-teal-300" />
                          <span>Analisar Pensamento</span>
                        </>
                      )}
                    </button>
                  </div>

                  {iaError && (
                    <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 p-3.5 rounded-xl text-rose-800 text-xs font-semibold">
                      <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
                      <p>{iaError}</p>
                    </div>
                  )}

                  {/* Resultados da IA no Formulário atual */}
                  {((formData.distorcoesDetectadas && formData.distorcoesDetectadas.length > 0) || formData.analiseIA) && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-teal-50/40 p-4 rounded-xl border border-teal-100 space-y-3"
                    >
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block w-full mb-1">
                          Distorções Cognitivas Rotuladas:
                        </span>
                        {formData.distorcoesDetectadas.map((d, index) => (
                          <span key={index} className="bg-teal-100/80 text-teal-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                            {d}
                          </span>
                        ))}
                      </div>
                      
                      {formData.analiseIA && (
                        <div className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-100">
                          <strong className="text-teal-900">Análise da IA:</strong> {formData.analiseIA}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* 4. Resposta Alternativa */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[10px] font-bold text-teal-800 uppercase tracking-wider">
                        4. Resposta Alternativa Racional (Pautada em Fatos)
                      </label>
                      <span className="text-[10px] text-slate-400">Qual pensamento seria mais racional e construtivo?</span>
                    </div>
                    <textarea 
                      name="respostaAlternativa"
                      value={formData.respostaAlternativa}
                      onChange={handleInputChange}
                      placeholder="Ex: 'É apenas a ansiedade e o cansaço do dia. Eu fiz meu planejamento de forma estruturada. Consigo executar com calma, focando em uma tarefa por vez.'"
                      rows={3}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all placeholder:text-slate-400 text-slate-900 bg-teal-50/10"
                    ></textarea>
                  </div>

                  {/* Botões do Formulário de Registro */}
                  <div className="flex justify-end items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={limparFormulario}
                      id="btn-limpar-form"
                      className="text-xs text-slate-500 hover:text-slate-800 font-bold px-4 py-2"
                    >
                      Limpar Tudo
                    </button>
                    <button
                      type="submit"
                      id="btn-salvar-registro"
                      className="bg-teal-800 hover:bg-teal-900 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-xs hover:shadow-sm"
                    >
                      {formData.id ? "Atualizar no Diário" : "Salvar no Diário"}
                    </button>
                  </div>

                </form>
              </div>

              {/* Coluna Lateral de Orientação TCC */}
              <div className="space-y-4">
                <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    Orientação de Escrita TCC
                  </h3>
                  
                  <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
                    <p>
                      Mapear pensamentos não significa esconder os sentimentos ou forçar um otimismo irrealista. Significa olhar os fatos como um cientista.
                    </p>
                    <div className="border-l-2 border-slate-300 pl-3">
                      <h4 className="font-bold text-slate-800 text-[10px] uppercase">Fatos vs Opiniões</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">Pensamentos automáticos mentem para tentar te proteger de um perigo fictício.</p>
                    </div>
                    <div className="border-l-2 border-rose-400 pl-3">
                      <h4 className="font-bold text-rose-800 text-[10px] uppercase">O Poder do Desconforto</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">Nomear o aperto no peito acalma a reatividade biológica espontânea em poucos minutos.</p>
                    </div>
                    <div className="border-l-2 border-teal-500 pl-3">
                      <h4 className="font-bold text-teal-800 text-[10px] uppercase">Reestruturação Clássica</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">O que você diria para um grande amigo que estivesse passando por esse mesmo cenário?</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-xs space-y-2.5">
                  <h4 className="font-bold text-teal-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Heart className="w-4 h-4" /> Autocuidado Clínico
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    André, o hiperfoco intelectual de sua mente exige pausas de descanso reais. Use esta ferramenta como apoio para clarear os pensamentos disfuncionais e debater seu impacto nas sessões clínicas semanais.
                  </p>
                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 2: HISTÓRICO DE DIÁRIO COGNITIVO */}
          {activeTab === "historico" && (
            <motion.div
              key="historico-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="space-y-4"
            >
              <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
                    <History className="text-teal-600 w-5 h-5" />
                    Histórico Clínico de Pensamentos
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Sua trilha semanal individualizada. Exporte tudo formatado para sua consulta com Dra. Janaina Valente sempre que desejar.
                  </p>
                </div>
                {registros.length > 0 && (
                  <button
                    onClick={copiarParaSessao}
                    id="btn-exportar-historico"
                    className="bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold px-4 py-2 rounded-xl transition duration-150 border border-teal-200 flex items-center gap-2 self-start md:self-center"
                  >
                    <Copy className="w-3.5 h-3.5 text-teal-700" />
                    <span>Copiar Todos os Registros</span>
                  </button>
                )}
              </div>

              {registros.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-4 mt-6">
                  <div className="bg-teal-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto border border-teal-100 text-2xl">
                    📝
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm">Nenhum registro no momento</h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                    Não há pensamentos catastróficos ou desconfortos físicos no seu log local. Sempre que sentir sobrecarga intelectual ou ansiedade, crie um registro.
                  </p>
                  <button
                    onClick={() => setActiveTab("novo")}
                    id="btn-ir-novo"
                    className="bg-teal-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-teal-800 transition shadow-xs"
                  >
                    Criar meu Primeiro Registro
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {registros.map((reg) => (
                    <div 
                      key={reg.id} 
                      className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden flex flex-col md:flex-row hover:border-slate-300 transition-all"
                    >
                      
                      {/* Meta lateral */}
                      <div className="bg-slate-50/70 p-4 border-b md:border-b-0 md:border-r border-slate-200 md:w-52 shrink-0 flex flex-row md:flex-col justify-between md:justify-start gap-4">
                        <div>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Data e Hora</span>
                          <span className="text-xs font-bold text-slate-800 block mt-0.5">
                            {new Date(reg.data + "T00:00:00").toLocaleDateString("pt-BR")}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium block mt-0.5">{reg.hora}</span>
                        </div>
                        
                        <div className="text-right md:text-left">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Ações Clínicas</span>
                          <div className="flex gap-2 mt-1.5 justify-end md:justify-start">
                            <button
                              onClick={() => iniciarEdicao(reg)}
                              title="Editar este registro"
                              className="bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3 text-slate-500" />
                              <span>Editar</span>
                            </button>
                            <button
                              onClick={() => excluirRegistro(reg.id)}
                              title="Remover do histórico"
                              className="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3 text-rose-500" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Conteúdos e colunas das etapas do RPD */}
                      <div className="p-5 flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5">
                        
                        <div className="space-y-3.5">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">1. Situação de Gatilho</span>
                            <p className="text-xs text-slate-700 leading-relaxed font-semibold mt-1">{reg.situacao}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">2. Pensamento Automático</span>
                            <blockquote className="text-xs text-rose-950 font-bold leading-relaxed bg-rose-50/50 p-2.5 rounded-lg border border-rose-100/50 mt-1">
                              "{reg.pensamentoAutomatico}"
                            </blockquote>
                          </div>
                          {reg.emocoes && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sensações Corporais</span>
                              <span className="inline-block bg-slate-100 text-slate-600 text-[10px] mt-1 px-2 py-0.5 rounded-md font-semibold font-mono">
                                {reg.emocoes}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                          <div>
                            <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider block">3. Resposta Alternativa</span>
                            <p className="text-xs text-teal-950 font-bold leading-relaxed mt-1 bg-white p-2.5 rounded-lg border border-teal-100">
                              {reg.respostaAlternativa || "Nenhuma resposta alternativa cadastrada ainda."}
                            </p>
                          </div>

                          {reg.distorcoesDetectadas && reg.distorcoesDetectadas.length > 0 && (
                            <div className="pt-2 border-t border-slate-100">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Distorções Clínicas:</span>
                              <div className="flex flex-wrap gap-1">
                                {reg.distorcoesDetectadas.map((dist, idx) => (
                                  <span key={idx} className="text-[9px] bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded font-bold border border-slate-300">
                                    {dist}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                      </div>

                    </div>
                  ))}
                </div>
              )}

            </motion.div>
          )}

          {/* TAB 3: INSIGHTS DA EVOLUÇÃO SEMANAL COM IA */}
          {activeTab === "insights" && (
            <motion.div
              key="insights-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
                  <Sparkles className="text-teal-600 w-5 h-5" />
                  Evolução Semanal e Tendências Clínicas
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Consolide e analise todos os seus registros acumulados de forma integrada. A IA ajudará você e a Dra. Janaina Valente a identificarem gatilhos recorrentes no TDAH e no autismo.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Painel Estatístico e de Controle */}
                <div className="space-y-4">
                  <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 space-y-4">
                    <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Estatísticas Operacionais</h3>
                    
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="bg-teal-50 p-3 rounded-xl border border-teal-100">
                        <span className="text-xl font-extrabold text-teal-800 block">{registros.length}</span>
                        <span className="text-[9px] text-teal-700 font-bold uppercase block tracking-wider mt-0.5">Registros</span>
                      </div>
                      <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                        <span className="text-xl font-extrabold text-indigo-800 block">
                          {registros.filter(r => r.respostaAlternativa).length}
                        </span>
                        <span className="text-[9px] text-indigo-700 font-bold uppercase block tracking-wider mt-0.5">Com Resposta</span>
                      </div>
                    </div>

                    <button
                      onClick={gerarRelatorioSemanal}
                      disabled={loadingWeekly || registros.length === 0}
                      id="btn-consolidar-semana"
                      className="w-full bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs py-3 px-4 rounded-xl transition duration-150 shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      {loadingWeekly ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Gerando Diagnóstico...</span>
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 text-teal-400" />
                          <span>Compilar Evolução Semanal</span>
                        </>
                      )}
                    </button>

                    {registros.length === 0 && (
                      <p className="text-[10px] text-rose-500 font-semibold text-center">
                        ⚠️ Mapeie ao menos 1 pensamento disfuncional no log para habilitar o relatório.
                      </p>
                    )}
                  </div>

                  <div className="bg-linear-to-b from-teal-900 to-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-xs space-y-2.5">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-teal-300">Alinhamento Psicoterapêutico</h4>
                    <p className="text-[11px] text-teal-50 ml-0.5 leading-relaxed">
                      Este relatório semanal condensa dados relevantes para mapear a ansiedade intelectual e sobrecarga de demandas escolar. Use-o para focar seu tempo de reflexão com Dra. Janaina nas dinâmicas que de fato importam para o seu conforto.
                    </p>
                  </div>
                </div>

                {/* Exibição da Análise em Markdown */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden flex flex-col min-h-[350px]">
                  <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-teal-700" />
                      Diagnóstico Semanal Consolidado
                    </h3>
                    {weeklyAnalysis && (
                      <button
                        onClick={copiarParaSessao}
                        id="btn-copiar-relatorio-semanal"
                        className="text-xs text-teal-700 font-bold hover:underline flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Análise</span>
                      </button>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    {weeklyAnalysis ? (
                      <div className="prose prose-sm prose-slate max-w-none text-xs text-slate-700 leading-relaxed space-y-4 whitespace-pre-wrap font-sans">
                        {weeklyAnalysis}
                      </div>
                    ) : (
                      <div className="my-auto text-center py-12 space-y-3 max-w-sm mx-auto">
                        <Sparkles className="w-8 h-8 text-teal-500/80 mx-auto" />
                        <h4 className="font-bold text-slate-800 text-sm">Visualização de Insights</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Clique em <strong>"Compilar Evolução Semanal"</strong> para consolidar logicamente os dados do diário em tópicos úteis para a sua terapia clínica.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: ABAS EDUCATIVAS */}
          {activeTab === "educativo" && (
            <motion.div
              key="educativo-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.15 }}
            >
              <DistorcoesBiblioteca />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* --- RODAPÉ --- */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-[11px] text-slate-400 mt-auto">
        <p className="font-bold text-slate-600">AcolherSer – Janaina Valente (Psicóloga Clínica • CRP 05/81504)</p>
        <p className="mt-1">Interface Científica e Diário RPD desenvolvido para o autocuidado e rotina de André Brito • 2026</p>
      </footer>

    </div>
  );
}


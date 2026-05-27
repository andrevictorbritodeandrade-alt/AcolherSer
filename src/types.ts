export interface Registro {
  id: string;
  ownerId?: string;
  data: string;
  hora: string;
  situacao: string;
  pensamentoAutomatico: string;
  emocoes: string;
  respostaAlternativa: string;
  distorcoesDetectadas: string[];
  analiseIA: string;
}

export interface FormDataInput {
  id: string;
  ownerId?: string;
  data: string;
  hora: string;
  situacao: string;
  pensamentoAutomatico: string;
  emocoes: string;
  respostaAlternativa: string;
  distorcoesDetectadas: string[];
  analiseIA: string;
}

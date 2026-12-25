export const SUPPORT_WHATSAPP_NUMBER = "5519995919638";
export const SUPPORT_WHATSAPP_DISPLAY = "(19) 99591-9638";

export const whatsappLink = (message: string): string =>
  `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const NEW_ACCOUNT_MESSAGE = [
  "Olá! Quero criar uma conta no MetronLog.",
  "",
  "Nome completo / Empresa:",
  "Telefone para contato:",
  "E-mail:",
  "Cidade / UF:",
  "CNPJ ou CPF:",
  "",
  "Aguardo o retorno com meu login e senha de acesso.",
].join("\n");

export const passwordResetMessage = (login: string): string =>
  [
    "Olá! Esqueci a senha de acesso ao MetronLog.",
    login.trim() ? `Login: ${login.trim()}` : "Login:",
    "",
    "Pode gerar uma nova senha para mim?",
  ].join("\n");

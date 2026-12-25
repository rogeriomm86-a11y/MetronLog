/** Utilitários de telefone/WhatsApp (formato brasileiro). */

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

/** Máscara enquanto digita: (19) 99999-9999 ou (19) 3333-4444. Aceita +55 na frente. */
export const formatPhoneInput = (value: string): string => {
  let digits = onlyDigits(value);
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
  digits = digits.slice(0, 11);

  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const split = rest.length === 9 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
};

/** DDD + 8 ou 9 dígitos (com ou sem o 55 na frente). */
export const isValidPhone = (value: string): boolean => {
  const digits = onlyDigits(value);
  const national = digits.length > 11 && digits.startsWith("55") ? digits.slice(2) : digits;
  return national.length === 10 || national.length === 11;
};

/** Número brasileiro sem DDI ganha o 55 na frente. */
export const toInternational = (value: string): string => {
  const digits = onlyDigits(value);
  return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
};

/** Formata o id do WhatsApp (5519999999999@c.us) como +55 (19) 99999-9999. */
export const formatWhatsappId = (id: string): string => {
  const digits = onlyDigits(id.split("@")[0] ?? "");
  const match = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digits);
  return match ? `+55 (${match[1]}) ${match[2]}-${match[3]}` : `+${digits}`;
};

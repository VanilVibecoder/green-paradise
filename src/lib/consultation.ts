export interface ConsultationInput {
  name: string;
  contact: string;
  description: string;
}

export function validateConsultation(input: ConsultationInput) {
  const values: ConsultationInput = {
    name: input.name.trim(),
    contact: input.contact.trim(),
    description: input.description.trim(),
  };
  const errors: Partial<Record<keyof ConsultationInput, string>> = {};
  if (!values.name) errors.name = 'Напишите, как к вам обращаться.';
  else if (values.name.length > 80) errors.name = 'Сократите имя до 80 символов.';
  if (!values.contact) errors.contact = 'Укажите телефон, почту или Telegram.';
  else if (values.contact.length > 160) errors.contact = 'Сократите контакт до 160 символов.';
  if (values.description.length > 1200) errors.description = 'Сократите описание до 1200 символов.';
  return { values, errors, valid: Object.keys(errors).length === 0 };
}

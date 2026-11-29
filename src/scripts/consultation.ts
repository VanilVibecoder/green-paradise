import { validateConsultation, type ConsultationInput } from '../lib/consultation';

export function initConsultation() {
  const form = document.querySelector<HTMLFormElement>('#consultation-form');
  const button = document.querySelector<HTMLButtonElement>('#assemble-card');
  const status = document.querySelector<HTMLElement>('#form-status');
  const card = document.querySelector<HTMLElement>('.project-card');
  const cardStatus = card?.querySelector<HTMLElement>('.card-status');
  if (!form || !button || !status || !card || !cardStatus) return;

  const fields = {
    name: form.querySelector<HTMLInputElement>('#client-name')!,
    contact: form.querySelector<HTMLInputElement>('#client-contact')!,
    description: form.querySelector<HTMLTextAreaElement>('#client-description')!,
  };
  const defaults = {
    name: 'Здесь появится ваше имя',
    contact: 'Удобный вам способ связи',
    description: 'Терраса для долгих завтраков? Лужайка для игр? Место, где можно просто выдохнуть?',
  };
  let attempted = false;
  const readValues = (): ConsultationInput => ({
    name: fields.name.value,
    contact: fields.contact.value,
    description: fields.description.value,
  });
  const showErrors = (errors: Partial<Record<keyof ConsultationInput, string>>) => {
    for (const key of Object.keys(fields) as (keyof ConsultationInput)[]) {
      const error = form.querySelector<HTMLElement>(`#${key}-error`)!;
      error.textContent = errors[key] || '';
      error.hidden = !errors[key];
      if (errors[key]) fields[key].setAttribute('aria-invalid', 'true');
      else fields[key].removeAttribute('aria-invalid');
    }
  };
  const updateCard = () => {
    const result = validateConsultation(readValues());
    for (const key of Object.keys(fields) as (keyof ConsultationInput)[]) {
      document.querySelector<HTMLElement>(`#card-${key}`)!.textContent = result.values[key] || defaults[key];
    }
    card.classList.remove('is-complete');
    cardStatus.textContent = 'Всё начинается с идеи';
    status.textContent = '';
    if (attempted) showErrors(result.errors);
  };
  const assemble = () => {
    attempted = true;
    const result = validateConsultation(readValues());
    showErrors(result.errors);
    if (!result.valid) {
      const first = (Object.keys(fields) as (keyof ConsultationInput)[]).find(key => result.errors[key]);
      if (first) fields[first].focus();
      status.textContent = 'Заполните имя и способ связи — они нужны для карточки.';
      return;
    }
    card.classList.add('is-complete');
    cardStatus.textContent = 'Карточка собрана';
    status.textContent = 'Карточка готова. Это демонстрация: заявка не отправлена.';
  };

  // No form control has a name; no network or persistent storage is used.
  form.addEventListener('submit', event => { event.preventDefault(); assemble(); });
  form.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      assemble();
    }
  });
  form.addEventListener('input', updateCard);
  button.addEventListener('click', assemble);
  updateCard();
  button.disabled = false;
}

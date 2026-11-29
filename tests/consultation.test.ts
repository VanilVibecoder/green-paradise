import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateConsultation } from '../src/lib/consultation.ts';

// Break caught: accepting whitespace as the two required values.
test('requires a name and a contact after trimming whitespace', () => {
  const result = validateConsultation({ name: '  ', contact: '\n ', description: '' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.contact);
});

// Break caught: phone-only validation rejecting the other offered contact methods.
for (const contact of ['@anna', 'anna@example.ru', '+7 999 123-45-67']) {
  test(`accepts the offered contact method ${contact}`, () => {
    const result = validateConsultation({ name: ' Анна ', contact: ` ${contact} `, description: '' });
    assert.equal(result.valid, true);
    assert.equal(result.values.name, 'Анна');
    assert.equal(result.values.contact, contact);
    assert.equal(result.values.description, '');
  });
}

// Break caught: unbounded input or an accidental mandatory task description.
test('rejects oversized values while leaving description optional', () => {
  for (const [field, length] of [['name', 81], ['contact', 161], ['description', 1201]] as const) {
    const input = { name: 'Анна', contact: '@anna', description: '' };
    input[field] = 'а'.repeat(length);
    const result = validateConsultation(input);
    assert.equal(result.valid, false);
    assert.ok(result.errors[field]);
  }
});

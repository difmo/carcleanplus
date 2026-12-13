/**
 * Detect bot / junk Contact Us submissions.
 * Patterns match the gibberish rows seen in the admin inquiries list.
 */
const consonantRatio = (text) => {
  const letters = String(text).replace(/[^a-z]/gi, '');
  if (letters.length < 8) return 0;
  const vowels = (letters.match(/[aeiou]/gi) || []).length;
  return 1 - vowels / letters.length;
};

const looksLikeSpam = ({
  name = '',
  email = '',
  phone = '',
  subject = '',
  message = '',
  website = '',
  company = '',
  honeypot = '',
} = {}) => {
  const reasons = [];
  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanPhone = String(phone).replace(/\D/g, '');
  const cleanSubject = String(subject).trim();
  const cleanMessage = String(message).trim();

  // Hidden fields filled by bots.
  if (String(website || company || honeypot).trim()) {
    reasons.push('honeypot filled');
  }

  if (consonantRatio(cleanName) > 0.78) {
    reasons.push('name looks random');
  }
  if (!/[aeiou]/i.test(cleanName) && cleanName.length >= 10) {
    reasons.push('name has no vowels');
  }
  if ((cleanName.match(/[A-Z]/g) || []).length >= 8) {
    reasons.push('name is jammed capitals');
  }
  if (/([a-z0-9]\.){3,}[a-z0-9]+@/i.test(cleanEmail)) {
    reasons.push('dotted spam email');
  }
  if (/\d\.\d@/.test(cleanEmail) || /[a-z]\.\d+@/.test(cleanEmail)) {
    reasons.push('numeric spam email');
  }
  if (cleanPhone.length >= 10 && !/^[6-9]\d{9}$/.test(cleanPhone.slice(-10))) {
    reasons.push('invalid Indian mobile');
  }
  if (cleanMessage.length > 0 && cleanMessage.length < 48 && !/\s/.test(cleanMessage)) {
    reasons.push('message is one jammed token');
  }
  if (/^[A-Za-z0-9]{10,}$/.test(cleanMessage)) {
    reasons.push('message is random alphanumerics');
  }
  if (consonantRatio(cleanMessage) > 0.8 && cleanMessage.length >= 10) {
    reasons.push('message looks random');
  }
  if (/^inquiry$/i.test(cleanSubject) || /^general inquiry$/i.test(cleanSubject)) {
    if (reasons.length > 0) reasons.push('generic inquiry with junk fields');
  }

  // One hard signal is enough when the honeypot trips.
  const spam = reasons.includes('honeypot filled') || reasons.length >= 2;
  return { spam, reasons };
};

module.exports = { looksLikeSpam };

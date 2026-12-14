const EMAIL_PATTERN = /^(?!\.)(?!.*\.\.)[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function isValidEmail(value) {
  if (typeof value !== "string" || value.length > 254 || /\s/.test(value)) return false;
  const [localPart] = value.split("@");
  return localPart.length <= 64 && EMAIL_PATTERN.test(value);
}
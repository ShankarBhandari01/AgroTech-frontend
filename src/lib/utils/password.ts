const PASSWORD_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";

/**
 * Generates a password for a FARMER account. Staff no longer come through here at all — they are
 * sent a single-use activation link and choose their own, so nobody but them ever knows it.
 *
 * Uses crypto.getRandomValues, not Math.random. V8 implements Math.random with xorshift128+, which
 * is not a CSPRNG: its internal state can be recovered from a handful of observed outputs, and from
 * there every past and future value it produces. That is an odd property for something that guards
 * an account.
 *
 * The modulo is rejection-sampled rather than taken directly. With a 66-character charset, plain
 * `byte % 66` maps the first 58 characters to four byte values each and the rest to three, so those
 * would appear ~33% more often — a measurable bias in a password's search space, for the cost of
 * discarding a few bytes.
 */
export function generateRandomPassword(length = 12): string {
  const limit = Math.floor(256 / PASSWORD_CHARSET.length) * PASSWORD_CHARSET.length;
  let password = "";
  while (password.length < length) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= limit) continue; // biased tail — draw again
      password += PASSWORD_CHARSET.charAt(byte % PASSWORD_CHARSET.length);
      if (password.length === length) break;
    }
  }
  return password;
}

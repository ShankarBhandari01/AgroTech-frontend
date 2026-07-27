const PASSWORD_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";

/**
 * Was duplicated (as generateRandomPassword/generateRandomPass) across the add-farmer and user
 * modals with the same charset and length — kept identical here so generated passwords keep the
 * same shape/strength.
 */
export function generateRandomPassword(length = 12): string {
  let password = "";
  for (let i = 0; i < length; i++) {
    password += PASSWORD_CHARSET.charAt(
      Math.floor(Math.random() * PASSWORD_CHARSET.length),
    );
  }
  return password;
}

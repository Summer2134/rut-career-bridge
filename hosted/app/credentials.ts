const enc = new TextEncoder();
const hex = (input: ArrayBuffer) =>
  Array.from(new Uint8Array(input), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
export const random = () =>
  hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
export const digest = async (s: string) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
export async function derive(password: string, salt: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: enc.encode(salt),
        hash: "SHA-256",
        iterations: 100000,
      },
      key,
      256,
    ),
  );
}
export function matches(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

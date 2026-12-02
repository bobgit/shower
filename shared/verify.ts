import { ENCRYPTION_SCHEMES, HIGHLIGHT_LANG_REGEX, MAX_PASSWD_LEN, MIN_PASSWD_LEN, NAME_REGEX } from "./constants.js"
import { parseExpiration, parseExpirationReadable } from "./parsers.js"

export type VerifyResult = [ok: true, message: string] | [ok: false, error: string]

export function isLegalUrl(url: string): boolean {
  return URL.canParse(url)
}

// Both end up in response headers, which cannot hold arbitrary strings
export function verifyEncryptionScheme(scheme: string): VerifyResult {
  return ENCRYPTION_SCHEMES.includes(scheme)
    ? [true, ""]
    : [false, `未知加密方案「${scheme}」，可选：${ENCRYPTION_SCHEMES.join(", ")}`]
}

export function verifyHighlightLanguage(lang: string): VerifyResult {
  return lang === "" || HIGHLIGHT_LANG_REGEX.test(lang)
    ? [true, ""]
    : [false, `Invalid highlight language ‘${lang}’: letters, digits, "+", "#", ".", "-" and "_" only, up to 64`]
}

export function verifyPassword(password: string): VerifyResult {
  if (password === "") {
    return [true, ""]
  } else if (password.length < MIN_PASSWD_LEN) {
    return [false, `密码太短（${password.length} < ${MIN_PASSWD_LEN}）`]
  } else if (password.length > MAX_PASSWD_LEN) {
    return [false, `密码太长（${password.length} > ${MAX_PASSWD_LEN}）`]
  } else if (password.includes("\n")) {
    return [false, "密码不能包含换行"]
  }
  return [true, ""]
}

export function verifyName(name: string): VerifyResult {
  if (name.length < 3) {
    return [false, "名称至少需要 3 个字符"]
  } else if (!NAME_REGEX.test(name)) {
    return [false, `名称 ${name} 不符合规则 ${NAME_REGEX}`]
  }
  return [true, ""]
}

export function verifyExpiration(expiration: string, maxExpirationSeconds: number): VerifyResult {
  const parsed = parseExpiration(expiration)
  if (parsed === null) {
    return [false, `“${expiration}”不是有效的有效期格式`]
  }
  if (parsed > maxExpirationSeconds) {
    return [false, `超过最长有效期（${parseExpirationReadable(`${maxExpirationSeconds}s`)!}）`]
  }
  return [true, `将于 ${parseExpirationReadable(expiration)!}后过期`]
}

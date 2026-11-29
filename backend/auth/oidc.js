import * as oidc from 'openid-client'
import { readFile } from 'node:fs/promises'

export const redirectUri = process.env.OIDC_REDIRECT_URI

let configuration

export async function getOidcConfig() {
  if (!configuration) {
    const secret = (
      await readFile(
        process.env.OIDC_CLIENT_SECRET_FILE,
        'utf8'
      )
    ).trim()

    configuration = await oidc.discovery(
      new URL(process.env.OIDC_ISSUER),
      'recipiz',
      secret,
      oidc.ClientSecretBasic(secret)
    )
  }

  return configuration
}

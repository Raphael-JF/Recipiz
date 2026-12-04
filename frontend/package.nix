{
  lib,
  buildNpmPackage,
  importNpmLock,
  nodejs_24,

  authLoginUrl,
  authLogoutUrl,
  authMeUrl,
}:

buildNpmPackage {
  pname = "recipiz-frontend";
  version = (lib.importJSON ./package.json).version;

  src = lib.cleanSource ./.;

  nodejs = nodejs_24;

  npmDeps = importNpmLock {
    npmRoot = ./.;
  };

  npmConfigHook = importNpmLock.npmConfigHook;

  VITE_AUTH_LOGIN_URL = authLoginUrl;
  VITE_AUTH_LOGOUT_URL = authLogoutUrl;
  VITE_AUTH_ME_URL = authMeUrl;

  npmBuildScript = "build";

  installPhase = ''
    runHook preInstall

    mkdir -p $out
    cp -r dist/. $out/

    runHook postInstall
  '';
}

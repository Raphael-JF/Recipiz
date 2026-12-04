{
  lib,
  buildNpmPackage,
  importNpmLock,
  nodejs_24,
  makeWrapper,
}:

buildNpmPackage {
  pname = "recipiz-backend";
  version = (lib.importJSON ./package.json).version;

  src = lib.cleanSource ./.;

  nodejs = nodejs_24;

  npmDeps = importNpmLock {
    npmRoot = ./.;
  };

  npmConfigHook = importNpmLock.npmConfigHook;

  dontNpmBuild = true;

  nativeBuildInputs = [ makeWrapper ];

  installPhase = ''
    runHook preInstall

    mkdir -p $out/lib/recipiz-backend
    mkdir -p $out/bin

    cp -r index.js auth.js utils.js db routes \
      node_modules package.json \
      $out/lib/recipiz-backend/

    makeWrapper ${nodejs_24}/bin/node \
      $out/bin/recipiz-backend \
      --add-flags "$out/lib/recipiz-backend/index.js"

    runHook postInstall
  '';

  meta.mainProgram = "recipiz-backend";
}

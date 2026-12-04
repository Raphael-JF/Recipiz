{
  description = "Recipiz";

  inputs.nixpkgs.url =
    "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };
    in
    {
      packages.${system} = {
        recipiz-backend =
          pkgs.callPackage ./backend/package.nix {};

        recipiz-frontend =
          pkgs.callPackage ./frontend/package.nix {
            authLoginUrl = "/_auth/login";
            authLogoutUrl = "/_auth/logout";
            authMeUrl = "/_auth/me";
          };

        default = self.packages.${system}.recipiz-backend;
      };

      devShells.${system}.default = pkgs.mkShell {
        packages = with pkgs; [
          nodejs_24
          postgresql_18
          tmux
          openssl
        ];

        shellHook = builtins.readFile ./devShell.sh;
      };

      nixosModules.Recipiz = { pkgs, lib, config, ... }:
        let
          cfg = config.services.recipiz;
        in {
          imports = [
            ./nixos/options.nix
            ./nixos/backend.nix
            ./nixos/frontend.nix
            ./nixos/postgresql.nix
            ./nixos/users.nix
          ];

          services.recipiz = {
            backendPackage = lib.mkDefault (
              pkgs.callPackage ./backend/package.nix {}
            );

            frontendPackage = lib.mkDefault (
              pkgs.callPackage ./frontend/package.nix {
                authLoginUrl = cfg.auth.loginUrl;
                authLogoutUrl = cfg.auth.logoutUrl;
                authMeUrl = cfg.auth.meUrl;
              }
            );
          };
        };

      nixosModules.default = self.nixosModules.Recipiz;
    };
}

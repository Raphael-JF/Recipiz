{ lib, pkgs, config, ... }:

let
  cfg = config.services.recipiz;

  package = pkgs.callPackage ../frontend/package.nix {
    authLoginUrl = cfg.auth.loginUrl;
    authLogoutUrl = cfg.auth.logoutUrl;
    authMeUrl = cfg.auth.meUrl;
  };
in
{
  config = lib.mkIf cfg.enable {
    services.nginx.virtualHosts."recipiz-internal" = {
      listen = [
        {
          addr = "127.0.0.1";
          port = cfg.frontendPort;
        }
      ];

      root = "${package}";

      locations."/" = {
        tryFiles = "$uri $uri/ /index.html";
      };

      locations."/api/" = {
        proxyPass =
          "http://127.0.0.1:${toString cfg.backendPort}/";
      };
    };
  };
}

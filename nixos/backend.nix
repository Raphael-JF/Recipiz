{ config, lib, pkgs, ... }:

let
  cfg = config.services.recipiz;

  package = pkgs.callPackage ../backend/package.nix {};
in
{
  systemd.services.recipiz-backend = lib.mkIf cfg.enable {
    description = "Recipiz backend";

    after = [
      "postgresql.service"
      "recipiz-init-database.service"
    ];

    requires = [
      "postgresql.service"
      "recipiz-init-database.service"
    ];

    wantedBy = [ "multi-user.target" ];

    environment = {
      RECIPIZ_FRONTEND_URL = "https://${cfg.frontendUrl}";
      RECIPIZ_BACKEND_PORT = toString cfg.backendPort;

      PGUSER = "recipiz";
      PGDATABASE = "recipiz";
      PGHOST = "/run/postgresql";
      PGPORT = "5432";
    };

    serviceConfig = {
      User = "recipiz";
      Group = "recipiz";

      ExecStart = "${package}/bin/recipiz-backend";

      Restart = "on-failure";
      RestartSec = 2;
    };
  };
}

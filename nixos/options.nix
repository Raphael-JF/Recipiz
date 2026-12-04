{ lib, ... }:

{
  options.services.recipiz = {
    enable = lib.mkEnableOption "Recipiz";

    frontendPort = lib.mkOption {
      type = lib.types.port;
      description = "Internal frontend port";
    };

    backendPort = lib.mkOption {
      type = lib.types.port;
      description = "Port used by the Recipiz backend.";
    };

    frontendUrl = lib.mkOption {
      type = lib.types.str;
      description = "CORS origin allowed by the backend.";
    };
    auth = {
      loginUrl = lib.mkOption {
        type = lib.types.str;
      };

      logoutUrl = lib.mkOption {
        type = lib.types.str;
      };

      meUrl = lib.mkOption {
        type = lib.types.str;
      };
    };
  };
}

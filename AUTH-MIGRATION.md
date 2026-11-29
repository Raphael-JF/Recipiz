# Authelia reverse proxy authentication

The backend only trusts identity headers from the local nginx proxy. Bind it to loopback, overwrite Remote-User/Remote-Groups at every proxied location, and require Authelia for /auth/me, /auth/login and mutations except registration. Public reads never use identity. The account broker socket must be accessible only to the Recipiz service and its isolated broker; its LLDAP administrator credentials must not be readable by Recipiz. Set RECIPIZ_AUTH_PORTAL and RECIPIZ_REGISTRATION_SOCKET in the service environment.

Existing users are deliberately NOT auto-linked by username. Back up PostgreSQL, manually verify ownership and look up the user's UUID in LLDAP (GraphQL user { uuid }), then as the database administrator execute a parameterized equivalent of:

    UPDATE users SET ldap_uuid = '<verified LLDAP UUID>' WHERE user_id = <verified existing id> AND ldap_uuid IS NULL;

The unique UUID index prevents duplicate bindings. Keep legacy hashes until the migration is verified; they are not accepted by any login endpoint. New accounts get a PostgreSQL row on first authenticated request. Do not publish the backend port. The old dev-only seed still uses Argon2; local development now requires a trusted proxy and broker or a separately configured dev harness.

Deployment requires the corresponding nixconfig changes. Test guest reads, unauthenticated writes (401), a wrong group (403), forged headers, cross-origin writes, a legacy username collision, login and logout, and registration using only username and password. No production data is modified by this commit itself.

Public signup has no email field or email verification. The broker generates a unique non-deliverable address under recipiz.invalid for the directory only. Password recovery is manual; no mail-based reset or second-factor enrollment is available to these accounts. Keep public accounts out of email-based identity linking and privileged groups.
